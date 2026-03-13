# PowerPlay — Patch Notes v0.4.0

**Date**: March 12, 2026
**Automated Playtest Runs**: 54 full 100-turn lifecycles across 14 AI strategies (14 Phase 1 + 40 Phase 2 seeded runs)
**Total Simulated Game-Turns**: 5,454 (54 runs × 101 turns)
**Test Suite**: 18 tests, all passing
**Event Coherence Issues**: 0 (across all 54 runs)

---

## Summary

This patch closes two critical economic exploits (Infinite Money, Monopoly), fixes three
bugs, and introduces systemic balance mechanics that make the 100-year simulation
significantly more challenging and realistic. All changes were validated with an automated
AI playtester running diverse strategic profiles.

---

## Bug Fixes

### 1. Maintenance Cost Display (60x Overstatement)

**File**: `src/components/PurchasePanel.tsx` (line 64)

The Grid Maintenance detail tooltip displayed a cost estimate 60x higher than the
actual engine value, misleading players into massively overspending on maintenance.

| | Display Value | Engine Value |
|---|---|---|
| **Before** | `gridCapacity * 0.0003` | `gridCapacity * 0.000005` |
| **After** | `gridCapacity * 0.000005` | `gridCapacity * 0.000005` |

At 80 GW capacity, the UI previously showed ~$24B maintenance cost when the real cost
was $0.4B. Players following the UI guidance would waste ~96% of their maintenance spend.

### 2. Turn History Events Always Empty

**File**: `src/store/gameStore.ts` (advanceTurn)

`TurnRecord.events` was populated from `state.pendingEvents`, which had already been
cleared to `[]` by `acknowledgeEvents()` earlier in the turn. Turn history never recorded
which events fired.

**Fix**: Added `currentTurnEvents: GameEvent[]` to the state. Events are captured in
`endPurchasePhase()` and referenced in `advanceTurn()` for the history record, then
cleared at turn end.

### 3. R&D Discount Uncapped (50%+ Possible)

**File**: `src/lib/gameEngine.ts` (computeRDDiscount)

The R&D discount formula `1 - 1/(1 + cumulativeRD * 0.01)` had no ceiling. At $100B
cumulative R&D, the discount reached 50%, making all late-game tech cost half price.
Combined with low LCOE multipliers (0.20–0.30 for renewables in 2050), tech costs
approached zero.

```
// Before
return 1 - (1 / (1 + cumulativeRD * FACTOR));

// After
const raw = 1 - (1 / (1 + cumulativeRD * FACTOR));
return Math.min(0.30, raw);  // Hard cap at 30%
```

| Cumulative R&D | Before | After |
|---|---|---|
| $20B | 16.7% | 16.7% |
| $40B | 28.6% | 28.6% |
| $60B | 37.5% | **30.0%** (capped) |
| $100B | 50.0% | **30.0%** (capped) |

---

## Exploit Patches

### 4. "Infinite Money" Exploit — Budget Compound Accumulation

**Files**: `src/store/gameStore.ts`, `src/lib/gameEngine.ts`

**Problem**: Unspent budget carried over indefinitely with no friction. Since tech tree
costs totaled ~$300B against ~$4,400B lifetime income, and operating costs were
negligible, players accumulated $2,000B+ by 2050 — making all decisions trivial.

**Three-pronged fix**:

#### A. Inflation Erosion on Savings

Unspent budget now loses value at the historical inflation rate each year,
sourced from `inflation_rates.csv`. Savings in high-inflation periods (1970s–1980s:
5–13.5%) erode significantly.

```
erodedUnspent = unspent * (1 - inflationRate)
```

#### B. Congressional Reversion (Carryover Hard Cap)

Mirroring real government appropriations that lapse after fiscal years, savings
are hard-capped at **2× the current year's annual allocation**. Excess funds are
returned to the general treasury.

```
maxSavings = annualAllocation * 2
cappedUnspent = min(erodedUnspent, maxSavings)
```

| Year | Annual Allocation | Max Savings |
|---|---|---|
| 1950 | $5.0B | $10.0B |
| 1980 | $19.0B | $38.0B |
| 2000 | $40.0B | $80.0B |
| 2030 | $72.0B | $144.0B |
| 2050 | $90.0B | $180.0B |

#### C. Mandatory Operating Costs

New annual grid operating costs (fuel, labor, equipment wear) are automatically
deducted. Formula: `gridCapacity * $0.00002/MW`.

```typescript
// src/lib/gameEngine.ts — new function
export function computeOperatingCosts(gridCapacity: number): number {
  const COST_PER_MW = 0.00002;  // $20K/MW/year
  return Math.round(gridCapacity * COST_PER_MW * 10) / 10;
}
```

| Grid Capacity | Annual Operating Cost |
|---|---|
| 80 GW | $1.6B |
| 200 GW | $4.0B |
| 400 GW | $8.0B |
| 600 GW | $12.0B |

**Result**: Peak budget dropped from **$2,178B → $260B** (88% reduction).

### 5. "Monopoly" Exploit — Single-Branch Tech Tree Domination

**Files**: `src/lib/techTree.ts`, `src/store/gameStore.ts`, `src/components/GameOverScreen.tsx`

**Problem**: A player could achieve high scores by investing exclusively in one tech
branch with no systemic penalty. Renewable-Only achieved A-rank (361 pts) despite having
zero grid diversity and ignoring baseload power entirely.

**Three-pronged fix**:

#### A. Grid Diversity Factor

New function `getGridDiversityFactor()` reduces effective grid capacity based on the
number of tech categories purchased. Monoculture grids suffer from intermittency,
fuel-supply concentration, and regulatory single-point-of-failure risks.

```typescript
// src/lib/techTree.ts — new export
export function getGridDiversityFactor(purchasedTechIds: string[]): number {
  // counts unique categories among purchased tech
  if (categories.size >= 3) return 1.00;  // Full reliability
  if (categories.size === 2) return 0.85;  // -15% effective capacity
  if (categories.size === 1) return 0.65;  // -35% effective capacity
  return 1.0;
}
```

Applied in:
- `advanceTurn()` — shortfall penalty uses `effectiveCapacity = gridCapacity * factor`
- `GameOverScreen` — final score uses effective capacity for grid ratio calculation

#### B. Diversity Score Bonus

Final score awards bonus points for maintaining a diverse energy portfolio:
- 3 categories: **+25 points**
- 2 categories: **+10 points**
- 1 category: **+0 points**

#### C. Scaling Shortfall Penalty (with 10% Reserve Margin)

Grid shortfall now applies escalating public opinion damage, but only after a 10%
reserve margin to reflect real-world grid tolerance. Coverage above 90% is
considered adequate (no penalty).

| Coverage Ratio | Opinion Penalty/Turn |
|---|---|
| ≥90% | 0 (grid is adequate) |
| 70–90% | −2 |
| 40–70% | −5 |
| Below 40% | −12 |

**Result (10 strategies)**:

| Strategy | v0.1 | v0.3 | Grade |
|---|---|---|---|
| BigSpender | — | **578** | **S** |
| GridPanic | — | **546** | **S** |
| Optimal | 480 | **452** | **S** |
| Balanced | 486 | **438** | **S** |
| RDMaximizer | — | **418** | **S** |
| GreenPivot | — | **357** | **A** |
| Renewable-Only | 361 | **260** | **B** |
| Nuclear-Only | 293 | **256** | **B** |
| Fossil-Only | 216 | **165** | **C** |
| Hoarder | — | **158** | **C** |

### 6. Environmental Degradation Budget Sanctions

**File**: `src/store/gameStore.ts` (advanceTurn)

If the environment is in critical condition, government-mandated cleanup costs are
automatically imposed:

| Env Score | Annual Sanction |
|---|---|
| Below 20 | $5.0B |
| Below 10 | $10.0B |

This prevents the "ignore the environment entirely" strategy from being cost-free.

---

## Balance Adjustments

### 7. Late-Game Tech Tree Cost Increases

**File**: `src/lib/techTree.ts`

End-game technologies had costs that, after LCOE multipliers and R&D discounts,
approached near-zero. Base costs increased to maintain meaningful late-game investment
decisions:

| Tech Node | Category | Old Cost | New Cost | Increase |
|---|---|---|---|---|
| Synthetic Fuels | Fossil | $10.0B | $15.0B | +50% |
| Direct Air Capture | Fossil | $12.0B | $18.0B | +50% |
| Solid-State Batteries | Renewable | $7.0B | $11.0B | +57% |
| Green Hydrogen | Renewable | $8.0B | $13.0B | +63% |
| MHD Generator | Nuclear | $12.0B | $17.0B | +42% |
| Tokamak Research | Nuclear | $15.0B | $22.0B | +47% |
| Stellarator | Nuclear | $18.0B | $26.0B | +44% |
| Commercial Fusion | Nuclear | $50.0B | $75.0B | +50% |

### 8. Grid Expansion Diminishing Returns

**File**: `src/lib/gameEngine.ts` (computeGridExpansionMW)

Raw grid expansion (transmission/distribution buildout) no longer yields a flat
600 MW/$B. Efficiency decreases as the grid grows, reflecting the reality that
marginal expansion into harder terrain and denser infrastructure is costlier.

```
effectiveRate = 600 / (1 + max(0, gridCapacity - 100,000) / 250,000)
```

| Grid Capacity | MW per $1B |
|---|---|
| ≤100 GW | 600 (unchanged) |
| 200 GW | 462 |
| 400 GW | 300 |
| 600 GW | 231 |

---

### 9. Premature Game-Over Bug (v0.3.0)

**File**: `src/store/gameStore.ts` (acknowledgeEvents, advanceTurn)

**Problem**: External modifications added game-ending conditions to `acknowledgeEvents`
and `advanceTurn` that terminated the game when `envScore ≤ 0` or `publicOpinion ≤ 0`.
This contradicted the original design where games always run to 2050. Under the new
economic pressure mechanics, opinion frequently hit 0 in the early-to-mid game, causing
runs to terminate after only 10–13 turns (1960–1963).

**Symptoms** (caught by automated playtest):
- Balanced strategy completed only 10 of 101 turns
- Nuclear-Only hit gameover at year 1963
- All budgets peaked at $7–20B instead of $260B
- Strategies purchased 0–4 techs instead of 12–40

**Fix**: Removed the premature game-over conditions from both `acknowledgeEvents` and
`advanceTurn`. Only the natural end condition (`year > 2050`) triggers game-over.

### 10. Public Opinion Death Spiral (v0.3.0)

**File**: `src/store/gameStore.ts` (advanceTurn)

**Problem**: The shortfall penalty system penalized at ≥1.0 coverage ratio (any shortfall
at all triggers −3/turn). Combined with early-game demand outpacing capacity and event-driven
opinion losses, opinion crashed to 0 by 1970 for nearly every strategy and never recovered.
This made the opinion mechanic meaningless for 80% of the game.

**Evidence** (Balanced strategy before fix):
```
Opinion: 1950:60  1960:28  1970:0  1980:0  1990:0  2000:28  2010:44
```

**Fix (3 changes)**:

1. **10% reserve margin**: Shortfall penalty only triggers below 90% coverage (was 100%)
2. **Natural opinion recovery**: +3/turn when coverage ≥90%, +1/turn at 70–90%
3. **Stronger env recovery**: +2/turn when envScore <50 (was +1 only below 70)

**Evidence (Balanced after fix)**:
```
Opinion: 1950:60  1960:27  1970:0  1980:4  1990:10  2000:56  2010:46
```

---

## v0.4.0 — Event Logic Audit & 40-Run Balance Tuning

### 11. Event Logic Coherence — 11 Illogical Triggers Fixed (v0.4.0)

**File**: `src/lib/eventEngine.ts`

**Problem**: Multiple events could fire in situations that made no narrative sense.
For example, "Fusion Hype Cycle" could trigger before any nuclear tech was researched,
"Oil Price Shock" could hit a player with no fossil infrastructure, and "Battery Shortage"
could affect a grid with no renewable storage.

**Methodology**: Automated event coherence checker validated every event trigger against
the player's actual tech portfolio across 54 full playthroughs.

**11 events fixed**:

| Event | Issue | Fix |
|---|---|---|
| `oil_crisis` | Fired with 0 fossil tech | Added `fossil >= 1` |
| `tech_breakthrough` | Nuclear breakthrough with no nuclear program | Added `nuclear >= 1 && cumulativeRD > 10` |
| `university_funding_slashed` | Nuclear dept defunded with no nuclear | Added `nuclear >= 1` |
| `cold_war_dividend` | "Your nuclear engineers" with no nuclear | Added `nuclear >= 1` |
| `foreign_competition` | Domestic nuclear rivalry with no program | Added `nuclear >= 1` |
| `talent_drain` | "Your nuclear engineers headhunted" — none hired | Added `nuclear >= 1` |
| `fusion_hype_cycle` | Fusion hype before any nuclear research | Added `nuclear >= 2` |
| `battery_shortage` | Grid storage halted with no renewables | Added `renewable >= 1` |
| `volcanic_winter` | Solar dimming with no solar installations | Added `renewable >= 1` |
| `water_scarcity_crisis` | Thermal plant drought with no thermal plants | Added `fossil >= 1 \|\| nuclear >= 1` |

### 12. Zero-Tech Diversity Bonus Exploit (v0.4.0)

**File**: `src/lib/techTree.ts`

**Problem**: `getGridDiversityFactor()` returned 1.0 for an empty tech set (0 purchases),
which the scoring system interpreted as "3-category diversity" and awarded +25 bonus points.
This allowed the Hoarder strategy (zero investment) to reach B-rank (221 points) despite
doing literally nothing.

**Fix**: Changed the return value for `categories.size === 0` from 1.0 to 0.5, which:
- Halves effective grid capacity for zero-tech players (grid decays over time anyway)
- Eliminates the +25 diversity bonus (0.5 < 1.0 threshold)

Hoarder score dropped from **221 (B)** to **147 (C)**.

### 13. Blackout Event Frequency (v0.4.0)

**File**: `src/lib/eventEngine.ts`

**Problem**: The Regional Blackout Crisis event fired 11.43 times per run (avg), making it
by far the most frequent event — nearly 3x more than any other. At 15% probability with a
`gridCapacity < gridDemand` condition that was true for most of the game, blackouts were
oppressively frequent and the dominant source of opinion damage.

**Fix**:
- Probability: 15% → 10%
- Trigger threshold: `gridCapacity < gridDemand` → `gridCapacity < gridDemand * 0.9` (10% margin)
- Opinion penalty: -15 → -12
- Budget penalty: -$5B → -$4B

**Result**: Blackout frequency dropped from **11.43/run → 5.25/run** (-54%).

### 14. Oil Price Shock Over-Frequency (v0.4.0)

**File**: `src/lib/eventEngine.ts`

**Problem**: Oil Price Shock fired 8.22 times per run (avg), disproportionately punishing
any strategy that included fossil tech. At 12% probability over 80+ eligible years, fossil
players faced an oil crisis roughly every 10 years.

**Fix**:
- Probability: 12% → 8%
- Cost penalty multiplier: 1.4× → 1.3×
- Opinion penalty: -5 → -4

**Result**: Oil crisis frequency dropped from **8.22/run → 4.78/run** (-42%).

### 15. AI Data Center Boom Demand Spike (v0.4.0)

**File**: `src/lib/eventEngine.ts`

**Problem**: The 2024 AI Data Center Boom applied a 1.35× demand multiplier that created
an irreversible demand spike. Combined with stacking demand events, final demand routinely
exceeded 1000 GW while max achievable capacity was ~600 GW. The best strategy covered only
56.6% of demand at endgame, making the last 25 years of every run a guaranteed opinion death
spiral.

**Fix**: Demand multiplier reduced from 1.35× to 1.20×.

**Result**: Best-case capacity coverage improved from **56.6% → 66.1%**. Average opinion
health (Balanced strategy) improved from **71.0% → 86.8%**.

---

## Aggregate Balance Results (v0.4.0, 40-run data)

| Strategy | Avg Score | Grade | Avg Env | Avg Opinion | Coverage |
|---|---|---|---|---|---|
| BigSpender | 610 | S | 98 | 99 | 66.1% |
| Balanced | 482 | S | 91 | 27 | 57.1% |
| GridPanic | 477 | S | 85 | 29 | 64.9% |
| PRFocused | 461 | S | 85 | 22 | 54.1% |
| Optimal | 450 | S | 88 | 13 | 48.6% |
| ReserveHeavy | 443 | S | 83 | 16 | 47.0% |
| GreenPivot | 438 | S | 92 | 15 | 50.7% |
| EarlyFossilLateClean | 436 | S | 87 | 3 | 54.3% |
| RDMaximizer | 429 | S | 77 | 11 | 54.0% |
| NuclearRenaissance | 426 | A-S | 80 | 11 | 40.8% |
| Nuclear-Only | 272 | B | 90 | 2 | 47.1% |
| Renewable-Only | 237 | B | 76 | 0 | 36.2% |
| Fossil-Only | 202 | B-C | 62 | 2 | 36.4% |
| Hoarder | 123 | C | 61 | 0 | 1.9% |

---

## Files Changed

| File | Changes |
|---|---|
| `src/lib/gameEngine.ts` | R&D discount cap, grid expansion scaling, new `computeOperatingCosts()` |
| `src/lib/techTree.ts` | 8 late-game cost increases, `getGridDiversityFactor()` (0-tech fix) |
| `src/lib/eventEngine.ts` | **11 event condition fixes**, blackout/oil frequency tuning, datacenter boom reduction |
| `src/store/gameStore.ts` | Inflation erosion, carryover cap, operating costs, env sanctions, diversity shortfall, shortfall penalty with 10% margin, opinion recovery, premature gameover removal |
| `src/components/PurchasePanel.tsx` | Maintenance cost display fix, grid expansion display fix |
| `src/components/GameOverScreen.tsx` | Diversity factor in scoring, diversity bonus |
| `src/__tests__/playtest.test.ts` | 18-test suite with 14 strategies, event coherence validation, 40-run seeded data collection |

---

## Automated Playtest Infrastructure

The Vitest playtest suite (`src/__tests__/playtest.test.ts`) runs two phases:

### Phase 1: 14-Strategy Validation (14 runs)

**Core Strategies:**
1. **Balanced** — Equal weight across all categories
2. **Fossil-Only** — Monopoly stress test (fossil fuels exclusively)
3. **Renewable-Only** — Monopoly stress test (renewables exclusively)
4. **Nuclear-Only** — Monopoly stress test (nuclear exclusively)
5. **Optimal** — Weighted toward renewables + nuclear with modest fossil

**Edge-Case Strategies:**
6. **Hoarder** — Zero spending, tests carryover cap mechanics
7. **BigSpender** — Aggressively allocates every dollar each turn
8. **GreenPivot** — Fossil-first until 1990, then switches to renewables/nuclear
9. **GridPanic** — Dumps 50% of budget into grid expansion every turn
10. **RDMaximizer** — 3x R&D priority, tests discount cap at extreme investment

**Best-Practice Strategies:**
11. **EarlyFossilLateClean** — Cheap fossil early, pivots to clean energy at 1980
12. **PRFocused** — Extra PR spending to maintain opinion above 60
13. **NuclearRenaissance** — Fossil bootstrap, then heavy nuclear from 1970+
14. **ReserveHeavy** — Higher emergency reserves (cap 18 vs 12) for event protection

### Phase 2: 40-Run Seeded Data Collection

Uses `mulberry32` seeded PRNG for reproducibility. Cycles 14 strategies across 40 different
seeds, collecting per-strategy aggregate statistics, event frequency analysis, opinion health
metrics, and capacity coverage data.

### Test Assertions (18 tests):
- All 14 runs complete 101 turns with zero errors
- No NaN/negative budgets; env/opinion always in [0, 100]
- Peak budget < $350B (infinite money exploit)
- No monopoly achieves S-rank; Hoarder below A-rank
- Zero illogical event triggers (coherence check)
- Diverse strategies outperform monopolies (average score)
- R&D discount never exceeds 30%
- At least 2 grade tiers present
- All 40 seeded runs complete without errors
- Budget, demand, demandMultiplier all within sane bounds
- Score variance > 50 (game isn't deterministic)
