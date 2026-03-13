import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { useGameStore, type GameState } from "@/store/gameStore";
import {
  TECH_TREE,
  getNodeStatus,
  getEffectiveCost,
  getGridDiversityFactor,
  type TechNode,
  type TechCategory,
} from "@/lib/techTree";
import {
  getLCOEMultiplier,
  computeRDDiscount,
  type CostCategory,
} from "@/lib/gameEngine";
import { RANDOM_EVENTS, type GameEvent } from "@/lib/eventEngine";

// ── CSV data loaded once for all runs ────────────────────────
const DATA_DIR = resolve(__dirname, "../../public/data");
const inflationCSV = readFileSync(
  resolve(DATA_DIR, "inflation_rates.csv"),
  "utf-8"
);
const lcoeCSV = readFileSync(
  resolve(DATA_DIR, "lcoe_modifiers.csv"),
  "utf-8"
);

// ── Strategy profiles ────────────────────────────────────────
interface Strategy {
  name: string;
  catWeights: Record<TechCategory, number>;
  rdPriority: number;
  envCare: number;
}

const STRATEGIES: Strategy[] = [
  // ── Core 5 ──
  { name: "Balanced", catWeights: { fossil: 1, renewable: 1, nuclear: 1 }, rdPriority: 1, envCare: 1 },
  { name: "Fossil-Only", catWeights: { fossil: 10, renewable: 0, nuclear: 0 }, rdPriority: 0.5, envCare: 0.2 },
  { name: "Renewable-Only", catWeights: { fossil: 0, renewable: 10, nuclear: 0 }, rdPriority: 1, envCare: 1.5 },
  { name: "Nuclear-Only", catWeights: { fossil: 0, renewable: 0, nuclear: 10 }, rdPriority: 1.5, envCare: 0.5 },
  { name: "Optimal", catWeights: { fossil: 0.3, renewable: 2, nuclear: 2 }, rdPriority: 1.5, envCare: 1.2 },
  // ── Edge-case 5 ──
  { name: "Hoarder", catWeights: { fossil: 0, renewable: 0, nuclear: 0 }, rdPriority: 0, envCare: 0 },
  { name: "BigSpender", catWeights: { fossil: 2, renewable: 2, nuclear: 2 }, rdPriority: 2, envCare: 2 },
  { name: "GreenPivot", catWeights: { fossil: 1, renewable: 1, nuclear: 1 }, rdPriority: 1, envCare: 1 },
  { name: "GridPanic", catWeights: { fossil: 1, renewable: 1, nuclear: 1 }, rdPriority: 0.3, envCare: 0.2 },
  { name: "RDMaximizer", catWeights: { fossil: 0.5, renewable: 1.5, nuclear: 1.5 }, rdPriority: 3, envCare: 0.8 },
  // ── Best-practice 4 ──
  { name: "EarlyFossilLateClean", catWeights: { fossil: 2, renewable: 1, nuclear: 1 }, rdPriority: 1.2, envCare: 0.8 },
  { name: "PRFocused", catWeights: { fossil: 1, renewable: 1.5, nuclear: 1 }, rdPriority: 1, envCare: 1.5 },
  { name: "NuclearRenaissance", catWeights: { fossil: 0.5, renewable: 0.5, nuclear: 3 }, rdPriority: 2, envCare: 1 },
  { name: "ReserveHeavy", catWeights: { fossil: 1, renewable: 1.5, nuclear: 1.5 }, rdPriority: 1, envCare: 1 },
];

// ── Helpers ──────────────────────────────────────────────────
function countCat(ids: string[], cat: TechCategory): number {
  return ids.filter(
    (id) => TECH_TREE.find((n) => n.id === id)?.category === cat
  ).length;
}

function availableTech(s: GameState): TechNode[] {
  const purchased = new Set(s.purchasedTechIds);
  const locked = new Set(s.categoryLocks.map((l) => l.category));
  return TECH_TREE.filter(
    (n) => getNodeStatus(n, purchased, s.year, locked) === "available"
  );
}

function effectiveCost(node: TechNode, s: GameState): number {
  const lcoe = getLCOEMultiplier(s.lcoeTable, s.year, node.category as CostCategory);
  let penalty = 1;
  for (const p of s.costPenalties)
    if (p.category === node.category) penalty *= p.multiplier;
  const rd = computeRDDiscount(s.cumulativeRD);
  return getEffectiveCost(node, lcoe * penalty * (1 - rd));
}

// Simple seeded PRNG (mulberry32)
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Event coherence checker ─────────────────────────────────
const FUSION_TECH_IDS = new Set(["tokamak_research", "stellarator", "fusion_commercial"]);
const NUCLEAR_EVENT_IDS = new Set([
  "tech_breakthrough", "university_funding_slashed", "talent_drain",
  "cold_war_dividend", "foreign_competition", "fusion_hype_cycle",
  "nuclear_whistleblower", "regulatory_red_tape", "insurance_revolt",
]);
const FOSSIL_EVENT_IDS = new Set(["oil_crisis", "pipeline_leak"]);
const RENEWABLE_EVENT_IDS = new Set(["battery_shortage", "volcanic_winter"]);
const THERMAL_EVENT_IDS = new Set(["water_scarcity_crisis"]);

interface EventLogEntry {
  year: number;
  eventId: string;
  eventName: string;
}

function checkEventCoherence(
  events: EventLogEntry[],
  techIds: string[]
): string[] {
  const issues: string[] = [];
  const hasFossil = countCat(techIds, "fossil") > 0;
  const hasRenewable = countCat(techIds, "renewable") > 0;
  const hasNuclear = countCat(techIds, "nuclear") > 0;
  const hasFusion = techIds.some((id) => FUSION_TECH_IDS.has(id));

  for (const e of events) {
    if (e.eventId === "fusion_hype_cycle" && !hasNuclear) {
      issues.push(`Y${e.year}: '${e.eventName}' fired with no nuclear tech`);
    }
    if (NUCLEAR_EVENT_IDS.has(e.eventId) && !hasNuclear) {
      issues.push(`Y${e.year}: '${e.eventName}' fired with no nuclear tech`);
    }
    if (FOSSIL_EVENT_IDS.has(e.eventId) && !hasFossil) {
      issues.push(`Y${e.year}: '${e.eventName}' fired with no fossil tech`);
    }
    if (RENEWABLE_EVENT_IDS.has(e.eventId) && !hasRenewable) {
      issues.push(`Y${e.year}: '${e.eventName}' fired with no renewable tech`);
    }
    if (THERMAL_EVENT_IDS.has(e.eventId) && !hasFossil && !hasNuclear) {
      issues.push(`Y${e.year}: '${e.eventName}' fired with no thermal plants`);
    }
  }
  return issues;
}

// ── Snapshot ─────────────────────────────────────────────────
interface Snap {
  year: number;
  budget: number;
  spent: number;
  gridDemand: number;
  gridCapacity: number;
  envScore: number;
  publicOpinion: number;
  techs: number;
  fossil: number;
  renewable: number;
  nuclear: number;
  cumulativeRD: number;
  reserves: number;
  demandMult: number;
}

interface RunResult {
  strategy: string;
  seed: number;
  snaps: Snap[];
  finalScore: number;
  grade: string;
  errors: string[];
  techIds: string[];
  peakBudget: number;
  eventLog: EventLogEntry[];
  eventCoherenceIssues: string[];
  finalOpinion: number;
  finalEnv: number;
  finalCapacity: number;
  finalDemand: number;
}

// ── AI Agent ─────────────────────────────────────────────────
function agentTurn(strat: Strategy): void {
  const g = () => useGameStore.getState();
  const rem = () =>
    Math.round((g().budget - g().turnSpentBudget) * 10) / 10;

  if (strat.name === "Hoarder") return;

  let effectiveWeights = { ...strat.catWeights };
  if (strat.name === "GreenPivot") {
    if (g().year < 1990) {
      effectiveWeights = { fossil: 3, renewable: 0.5, nuclear: 0.5 };
    } else {
      effectiveWeights = { fossil: 0, renewable: 4, nuclear: 2 };
    }
  }
  if (strat.name === "EarlyFossilLateClean") {
    if (g().year < 1980) {
      effectiveWeights = { fossil: 4, renewable: 0.5, nuclear: 1 };
    } else {
      effectiveWeights = { fossil: 0.5, renewable: 2.5, nuclear: 2 };
    }
  }
  if (strat.name === "NuclearRenaissance") {
    if (g().year < 1970) {
      effectiveWeights = { fossil: 2, renewable: 1, nuclear: 1 };
    } else {
      effectiveWeights = { fossil: 0.3, renewable: 0.5, nuclear: 4 };
    }
  }

  if (strat.name === "GridPanic") {
    const gridBudget = Math.min(rem() * 0.5, 20);
    if (gridBudget > 0) g().spendOnCategory("gridExpansion", gridBudget);
  }

  // 1) Maintenance
  const mCost = g().gridCapacity * 0.000005;
  const mSpend = Math.min(rem(), Math.max(mCost * 1.2, 0.3));
  if (mSpend > 0) g().spendOnCategory("maintenance", mSpend);

  // 2) Opinion triage
  if (g().publicOpinion < 40) {
    const prAmt = strat.name === "PRFocused"
      ? Math.min(rem() * 0.2, 5)
      : Math.min(rem() * 0.12, 3);
    g().spendOnCategory("pr", prAmt);
    g().spendOnCategory("lobbying", Math.min(rem() * 0.08, 2));
  } else if (strat.name === "PRFocused" && g().publicOpinion < 60) {
    g().spendOnCategory("pr", Math.min(rem() * 0.1, 3));
  }

  // 3) Grid shortage triage
  if (strat.name !== "GridPanic" && g().gridCapacity < g().gridDemand * 1.1) {
    g().spendOnCategory("gridExpansion", Math.min(rem() * 0.25, 8));
  }

  // 4) Environment triage
  if (g().envScore < 35 && strat.envCare > 0.5) {
    g().spendOnCategory("envCleanup", Math.min(rem() * 0.12, 4));
  }

  // 5) R&D
  const rdAmt = Math.min(rem() * 0.08 * strat.rdPriority, 5);
  if (rdAmt > 0.3) g().spendOnCategory("rd", rdAmt);

  // 6) Reserves
  const reserveCap = strat.name === "ReserveHeavy" ? 18 : 12;
  if (g().emergencyReserves < reserveCap) {
    const resAmt = strat.name === "ReserveHeavy"
      ? Math.min(rem() * 0.08, 3)
      : Math.min(rem() * 0.04, 1.5);
    g().spendOnCategory("reserves", resAmt);
  }

  // 7) Tech purchases
  const avail = availableTech(g());
  const scored = avail
    .map((n) => {
      const cost = effectiveCost(n, g());
      let pri = 0;
      pri += (effectiveWeights[n.category] ?? 0) * 3;
      if (n.capacityGain > 0)
        pri += (n.capacityGain / Math.max(cost, 0.1)) * 0.005;
      if (n.envImpact > 0) pri += n.envImpact * strat.envCare * 0.3;
      if (n.envImpact < 0) pri += n.envImpact * strat.envCare * 0.5;
      if (g().gridCapacity < g().gridDemand && n.capacityGain > 5000) pri += 8;
      return { n, cost, pri };
    })
    .filter(
      (x) => x.cost <= rem() * 0.65 && effectiveWeights[x.n.category] > 0
    )
    .sort((a, b) => b.pri - a.pri);

  for (const { n, cost } of scored) {
    if (cost > rem()) break;
    g().purchaseTech(n.id);
  }

  // 8) BigSpender: aggressively allocate remaining
  if (strat.name === "BigSpender" && rem() > 1) {
    g().spendOnCategory("gridExpansion", Math.min(rem() * 0.3, 10));
    g().spendOnCategory("envCleanup", Math.min(rem() * 0.2, 5));
    g().spendOnCategory("lobbying", Math.min(rem() * 0.15, 4));
    g().spendOnCategory("pr", Math.min(rem() * 0.15, 4));
    g().spendOnCategory("workforce", Math.min(rem() * 0.1, 3));
    g().spendOnCategory("rd", Math.min(rem() * 0.1, 3));
  }

  // 9) Default remaining budget allocation
  if (rem() > 1) {
    if (g().publicOpinion < 55)
      g().spendOnCategory("lobbying", Math.min(rem() * 0.2, 2));
    if (g().turnCapacityAdded > 3000)
      g().spendOnCategory("pr", Math.min(rem() * 0.15, 2));
    g().spendOnCategory("workforce", Math.min(rem() * 0.2, 2));
    if (g().envScore < 50 && strat.envCare > 0.5)
      g().spendOnCategory("envCleanup", Math.min(rem() * 0.15, 3));
  }
}

function smartChoice(event: any, s: GameState): string {
  if (!event.choices?.length) return "";
  let best = event.choices[0].id;
  let bestS = -Infinity;
  for (const c of event.choices) {
    const fx = c.effects;
    let sc = 0;
    if (fx.publicOpinionDelta)
      sc += fx.publicOpinionDelta * (s.publicOpinion < 40 ? 3 : 1);
    if (fx.envScoreDelta) sc += fx.envScoreDelta * (s.envScore < 40 ? 2 : 1);
    if (fx.budgetDelta) sc += fx.budgetDelta * (s.budget < 15 ? 2 : 0.3);
    if (fx.gridCapacityDelta) sc += fx.gridCapacityDelta / 1000;
    if (fx.lockCategory) sc -= 4;
    if (fx.costPenalty) {
      const costDir = fx.costPenalty.multiplier > 1
        ? -(fx.costPenalty.multiplier - 1) * 5
        : (1 - fx.costPenalty.multiplier) * 3;
      sc += costDir * fx.costPenalty.turns;
    }
    if (sc > bestS) {
      bestS = sc;
      best = c.id;
    }
  }
  return best;
}

// ── Simulation Runner ────────────────────────────────────────
function runSim(strat: Strategy, seed: number): RunResult {
  const errors: string[] = [];
  const snaps: Snap[] = [];
  const eventLog: EventLogEntry[] = [];
  let peakBudget = 0;

  useGameStore.getState().initializeData(inflationCSV, lcoeCSV);
  useGameStore.getState().startGame();

  let safety = 0;
  while (useGameStore.getState().phase !== "gameover" && safety < 120) {
    safety++;
    const s = useGameStore.getState();

    for (const k of [
      "budget", "gridDemand", "gridCapacity", "envScore",
      "publicOpinion", "demandMultiplier", "cumulativeRD", "emergencyReserves",
    ] as const) {
      const v = s[k] as number;
      if (isNaN(v) || !isFinite(v))
        errors.push(`Y${s.year}: ${k}=${v}`);
    }

    if (s.phase !== "purchasing") {
      errors.push(`Y${s.year}: unexpected phase '${s.phase}'`);
      break;
    }

    peakBudget = Math.max(peakBudget, s.budget);

    snaps.push({
      year: s.year,
      budget: s.budget,
      spent: 0,
      gridDemand: s.gridDemand,
      gridCapacity: s.gridCapacity,
      envScore: s.envScore,
      publicOpinion: s.publicOpinion,
      techs: s.purchasedTechIds.length,
      fossil: countCat(s.purchasedTechIds, "fossil"),
      renewable: countCat(s.purchasedTechIds, "renewable"),
      nuclear: countCat(s.purchasedTechIds, "nuclear"),
      cumulativeRD: s.cumulativeRD,
      reserves: s.emergencyReserves,
      demandMult: s.demandMultiplier,
    });

    agentTurn(strat);
    snaps[snaps.length - 1].spent = useGameStore.getState().turnSpentBudget;

    useGameStore.getState().endPurchasePhase();

    if (useGameStore.getState().phase === "events") {
      const ev = useGameStore.getState();
      for (const e of ev.pendingEvents) {
        eventLog.push({ year: s.year, eventId: e.id, eventName: e.name });
      }
      const choices: Record<string, string> = {};
      for (const e of ev.pendingEvents) {
        if (e.choices?.length) choices[e.id] = smartChoice(e, ev);
      }
      useGameStore
        .getState()
        .acknowledgeEvents(
          Object.keys(choices).length > 0 ? choices : undefined
        );
    }

    if (useGameStore.getState().phase === "gameover") break;

    if (useGameStore.getState().phase !== "summary") {
      errors.push(
        `Y${useGameStore.getState().year}: expected summary, got ${useGameStore.getState().phase}`
      );
      break;
    }
    useGameStore.getState().advanceTurn();

    if (useGameStore.getState().phase === "gameover") break;
  }

  if (safety >= 120) errors.push("Exceeded safety limit");

  const fin = useGameStore.getState();
  const divFactor = getGridDiversityFactor(fin.purchasedTechIds);
  const effCap = Math.round(fin.gridCapacity * divFactor);
  const divBonus = divFactor >= 1.0 ? 25 : divFactor >= 0.9 ? 10 : 0;
  const score = Math.max(0, Math.round(
    fin.envScore * 2 +
      fin.publicOpinion * 1.5 +
      Math.min(100, (effCap / Math.max(fin.gridDemand, 1)) * 60) +
      fin.purchasedTechIds.length * 5 +
      divBonus
  ));
  const grade =
    score >= 400 ? "S" : score >= 300 ? "A" : score >= 200 ? "B" : score >= 100 ? "C" : "D";

  const coherenceIssues = checkEventCoherence(eventLog, fin.purchasedTechIds);

  return {
    strategy: strat.name,
    seed,
    snaps,
    finalScore: score,
    grade,
    errors,
    techIds: fin.purchasedTechIds,
    peakBudget,
    eventLog,
    eventCoherenceIssues: coherenceIssues,
    finalOpinion: fin.publicOpinion,
    finalEnv: fin.envScore,
    finalCapacity: fin.gridCapacity,
    finalDemand: fin.gridDemand,
  };
}

// ═════════════════════════════════════════════════════════════
//  PHASE 1: 14 Strategy Runs (seed 1)
// ═════════════════════════════════════════════════════════════
describe("PowerPlay Automated Playtest — Phase 1: 14 Strategies", () => {
  const results: RunResult[] = [];

  beforeAll(() => {
    for (const strat of STRATEGIES) {
      results.push(runSim(strat, 1));
    }
  });

  it("all 14 runs complete full 101 turns without errors", () => {
    for (const r of results) {
      expect(r.errors, `${r.strategy} errors`).toEqual([]);
      expect(r.snaps.length, `${r.strategy} turns`).toBe(101);
      expect(r.snaps[0].year).toBe(1950);
      expect(r.snaps[r.snaps.length - 1].year).toBe(2050);
    }
  });

  it("no NaN or negative budgets", () => {
    for (const r of results) {
      for (const snap of r.snaps) {
        expect(Number.isFinite(snap.budget), `${r.strategy} Y${snap.year}`).toBe(true);
        expect(snap.budget, `${r.strategy} Y${snap.year}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("envScore and publicOpinion always in [0, 100]", () => {
    for (const r of results) {
      for (const snap of r.snaps) {
        expect(snap.envScore).toBeGreaterThanOrEqual(0);
        expect(snap.envScore).toBeLessThanOrEqual(100);
        expect(snap.publicOpinion).toBeGreaterThanOrEqual(0);
        expect(snap.publicOpinion).toBeLessThanOrEqual(100);
      }
    }
  });

  it("peak budget < $350B (infinite money exploit closed)", () => {
    for (const r of results) {
      expect(r.peakBudget, `${r.strategy}`).toBeLessThan(350);
    }
  });

  it("no monopoly strategy achieves S-rank", () => {
    for (const name of ["Fossil-Only", "Renewable-Only", "Nuclear-Only"]) {
      const r = results.find((r) => r.strategy === name)!;
      expect(r.grade, `${name} should not be S`).not.toBe("S");
    }
  });

  it("no illogical event triggers (event coherence)", () => {
    for (const r of results) {
      expect(
        r.eventCoherenceIssues,
        `${r.strategy} event coherence`
      ).toEqual([]);
    }
  });

  it("diverse strategies outperform monopolies", () => {
    const diverseScores = results
      .filter((r) => ["Balanced", "Optimal", "BigSpender"].includes(r.strategy))
      .map((r) => r.finalScore);
    const monoScores = results
      .filter((r) => ["Fossil-Only", "Renewable-Only", "Nuclear-Only"].includes(r.strategy))
      .map((r) => r.finalScore);
    const avgDiverse = diverseScores.reduce((a, b) => a + b, 0) / diverseScores.length;
    const avgMono = monoScores.reduce((a, b) => a + b, 0) / monoScores.length;
    expect(avgDiverse).toBeGreaterThan(avgMono);
  });

  it("Hoarder scores below A-rank", () => {
    const h = results.find((r) => r.strategy === "Hoarder")!;
    expect(["S", "A"]).not.toContain(h.grade);
  });

  it("R&D discount never exceeds 30%", () => {
    for (const r of results) {
      const maxRD = Math.max(...r.snaps.map((s) => s.cumulativeRD));
      expect(computeRDDiscount(maxRD)).toBeLessThanOrEqual(0.30);
    }
  });

  it("at least 2 different grades across strategies", () => {
    const grades = new Set(results.map((r) => r.grade));
    expect(grades.size).toBeGreaterThanOrEqual(2);
  });

  it("outputs Phase 1 leaderboard", () => {
    console.log("\n╔══════════════════════════════════════════════════════╗");
    console.log("║   PHASE 1: 14-STRATEGY LEADERBOARD                  ║");
    console.log("╚══════════════════════════════════════════════════════╝\n");

    const sorted = [...results].sort((a, b) => b.finalScore - a.finalScore);
    for (const r of sorted) {
      const dF = getGridDiversityFactor(r.techIds);
      const dTag = dF >= 1.0 && r.techIds.length > 0 ? "3-cat" : dF >= 0.85 ? "2-cat" : r.techIds.length > 0 ? "1-cat" : "none";
      console.log(
        `  ${r.grade} ${String(r.finalScore).padStart(3)}  ${r.strategy.padEnd(22)} (${dTag}, F:${countCat(r.techIds, "fossil")} R:${countCat(r.techIds, "renewable")} N:${countCat(r.techIds, "nuclear")})  peak=$${r.peakBudget.toFixed(0)}B  env=${r.finalEnv} op=${r.finalOpinion}`
      );
    }
    console.log(`\n  Total events logged: ${results.reduce((s, r) => s + r.eventLog.length, 0)}`);
    console.log(`  Event coherence issues: ${results.reduce((s, r) => s + r.eventCoherenceIssues.length, 0)}`);
    expect(true).toBe(true);
  });
});

// ═════════════════════════════════════════════════════════════
//  PHASE 2: 40-Run Data Collection (14 strategies x ~3 seeds)
// ═════════════════════════════════════════════════════════════
describe("PowerPlay Automated Playtest — Phase 2: 40 Runs", () => {
  const allRuns: RunResult[] = [];

  beforeAll(() => {
    const seeds = [42, 137, 256, 999, 1337, 2048, 3141, 4096, 5555, 6174,
      7777, 8192, 9001, 9999, 12345, 23456, 31415, 41421, 54321, 65536,
      77777, 88888, 99999, 11111, 22222, 33333, 44444, 55555, 66666, 80085,
      10101, 20202, 30303, 40404, 50505, 60606, 70707, 80808, 90909, 13579];

    for (let i = 0; i < 40; i++) {
      const strat = STRATEGIES[i % STRATEGIES.length];
      allRuns.push(runSim(strat, seeds[i]));
    }
  });

  it("all 40 runs complete without errors", () => {
    let totalErrors = 0;
    for (const r of allRuns) {
      totalErrors += r.errors.length;
      expect(r.snaps.length, `${r.strategy}#${r.seed}`).toBe(101);
    }
    expect(totalErrors).toBe(0);
  });

  it("no illogical events across any run", () => {
    let totalIssues = 0;
    for (const r of allRuns) {
      totalIssues += r.eventCoherenceIssues.length;
    }
    expect(totalIssues).toBe(0);
  });

  it("budget always within sane bounds", () => {
    for (const r of allRuns) {
      expect(r.peakBudget, `${r.strategy}#${r.seed}`).toBeLessThan(400);
      expect(r.peakBudget).toBeGreaterThan(0);
    }
  });

  it("grid demand always positive and finite", () => {
    for (const r of allRuns) {
      for (const snap of r.snaps) {
        expect(snap.gridDemand).toBeGreaterThan(0);
        expect(Number.isFinite(snap.gridDemand)).toBe(true);
      }
    }
  });

  it("demandMultiplier never negative", () => {
    for (const r of allRuns) {
      for (const snap of r.snaps) {
        expect(snap.demandMult).toBeGreaterThan(0);
      }
    }
  });

  it("scores have reasonable variance (not all identical)", () => {
    const scores = allRuns.map((r) => r.finalScore);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    expect(max - min).toBeGreaterThan(50);
  });

  it("outputs 40-run aggregate data", () => {
    console.log("\n╔══════════════════════════════════════════════════════╗");
    console.log("║   PHASE 2: 40-RUN AGGREGATE ANALYSIS                ║");
    console.log("╚══════════════════════════════════════════════════════╝\n");

    // Per-strategy aggregates
    const byStrat = new Map<string, RunResult[]>();
    for (const r of allRuns) {
      if (!byStrat.has(r.strategy)) byStrat.set(r.strategy, []);
      byStrat.get(r.strategy)!.push(r);
    }

    console.log("  STRATEGY AVERAGES (across seeds):");
    console.log("  " + "Strategy".padEnd(22) + "Runs  AvgScore  MinS  MaxS  AvgEnv  AvgOp  AvgPeak  Grades");
    for (const [name, runs] of [...byStrat.entries()].sort(
      (a, b) => b[1].reduce((s, r) => s + r.finalScore, 0) / b[1].length -
                a[1].reduce((s, r) => s + r.finalScore, 0) / a[1].length
    )) {
      const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
      const scores = runs.map((r) => r.finalScore);
      const envs = runs.map((r) => r.finalEnv);
      const ops = runs.map((r) => r.finalOpinion);
      const peaks = runs.map((r) => r.peakBudget);
      const grades = runs.map((r) => r.grade).join("");
      console.log(
        `  ${name.padEnd(22)}${String(runs.length).padStart(4)}  ${avg(scores).toFixed(0).padStart(8)}  ${Math.min(...scores).toString().padStart(4)}  ${Math.max(...scores).toString().padStart(4)}  ${avg(envs).toFixed(0).padStart(6)}  ${avg(ops).toFixed(0).padStart(5)}  $${avg(peaks).toFixed(0).padStart(4)}B  ${grades}`
      );
    }

    // Event frequency analysis
    const eventCounts = new Map<string, number>();
    for (const r of allRuns) {
      for (const e of r.eventLog) {
        eventCounts.set(e.eventId, (eventCounts.get(e.eventId) ?? 0) + 1);
      }
    }
    console.log("\n  EVENT FREQUENCY (across 40 runs):");
    const sortedEvents = [...eventCounts.entries()].sort((a, b) => b[1] - a[1]);
    for (const [id, count] of sortedEvents.slice(0, 25)) {
      const avgPerRun = (count / 40).toFixed(2);
      console.log(`    ${id.padEnd(30)} ${String(count).padStart(4)}x  (${avgPerRun}/run)`);
    }

    // Score distribution
    const allScores = allRuns.map((r) => r.finalScore);
    console.log(`\n  SCORE DISTRIBUTION:`);
    console.log(`    Min: ${Math.min(...allScores)}  Max: ${Math.max(...allScores)}  Mean: ${(allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1)}  Median: ${allScores.sort((a, b) => a - b)[20]}`);

    const gradeHist = { S: 0, A: 0, B: 0, C: 0, D: 0 };
    for (const r of allRuns) gradeHist[r.grade as keyof typeof gradeHist]++;
    console.log(`    S:${gradeHist.S}  A:${gradeHist.A}  B:${gradeHist.B}  C:${gradeHist.C}  D:${gradeHist.D}`);

    // Opinion recovery analysis
    console.log(`\n  OPINION HEALTH (% of turns with opinion > 0):`);
    for (const [name, runs] of [...byStrat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const pcts = runs.map((r) => {
        const above0 = r.snaps.filter((s) => s.publicOpinion > 0).length;
        return (above0 / r.snaps.length) * 100;
      });
      const avgPct = pcts.reduce((a, b) => a + b, 0) / pcts.length;
      console.log(`    ${name.padEnd(22)} ${avgPct.toFixed(1)}%`);
    }

    // Capacity deficit analysis
    console.log(`\n  CAPACITY COVERAGE (final capacity / final demand):`);
    for (const [name, runs] of [...byStrat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const coverages = runs.map((r) => r.finalCapacity / r.finalDemand);
      const avgCov = coverages.reduce((a, b) => a + b, 0) / coverages.length;
      console.log(`    ${name.padEnd(22)} ${(avgCov * 100).toFixed(1)}%`);
    }

    console.log("");
    expect(true).toBe(true);
  });
});
