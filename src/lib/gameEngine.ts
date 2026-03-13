import { interpolateByYear, type InflationRow, type LCOERow } from "./csvParser";

// ── Budget ──────────────────────────────────────────────────

/**
 * Compute the annual budget allocation for a given year (in billions $).
 * Directly interpolates from the CSV lookup table.
 */
export function computeAnnualBudget(
  inflationTable: InflationRow[],
  year: number
): number {
  return Math.round(interpolateByYear(inflationTable, year, "Budget_Allocation") * 10) / 10;
}

// ── Budget Formatting ───────────────────────────────────────

export function formatBudget(billions: number): string {
  if (billions === 0) return "$0";
  if (Math.abs(billions) >= 1) {
    return `$${billions.toFixed(1)}B`;
  }
  return `$${Math.round(billions * 1000)}M`;
}

// ── LCOE Lookup ─────────────────────────────────────────────

export type CostCategory = "fossil" | "nuclear" | "renewable";

const FIELD_MAP: Record<CostCategory, keyof LCOERow> = {
  fossil: "Fossil_Cost_Multiplier",
  nuclear: "Nuclear_Cost_Multiplier",
  renewable: "Renewable_Cost_Multiplier",
};

export function getLCOEMultiplier(
  lcoeTable: LCOERow[],
  year: number,
  category: CostCategory
): number {
  return interpolateByYear(lcoeTable, year, FIELD_MAP[category]);
}

// ── Grid Demand ─────────────────────────────────────────────

export function computeGridDemand(
  year: number,
  permanentMultiplier: number,
  startYear: number = 1950
): number {
  const baselineMW = 80000;
  const annualGrowth = 0.02;
  const yearsElapsed = year - startYear;
  return Math.round(
    baselineMW * Math.pow(1 + annualGrowth, yearsElapsed) * permanentMultiplier
  );
}

// ── Grid Decay ──────────────────────────────────────────────

/**
 * Each year, unmaintained grid capacity degrades.
 * Base decay is 2% of current capacity.
 * Maintenance spending offsets this: full maintenance at ~2% of capacity
 * value prevents all decay. Under-spending causes proportional loss.
 *
 * maintenanceCost = gridCapacity * costPerMW
 * coverage = amountSpent / maintenanceCost  (capped at 1.0)
 * decay = gridCapacity * BASE_DECAY * (1 - coverage)
 */
export function computeGridDecay(
  gridCapacity: number,
  maintenanceSpent: number
): number {
  const BASE_DECAY_RATE = 0.01;
  const COST_PER_MW = 0.000005; // $5K per MW per year
  const maintenanceCost = gridCapacity * COST_PER_MW;
  const coverage = Math.min(1, maintenanceSpent / Math.max(maintenanceCost, 0.01));
  const decay = gridCapacity * BASE_DECAY_RATE * (1 - coverage);
  return Math.round(decay);
}

// ── R&D Discount ────────────────────────────────────────────

/**
 * Cumulative R&D investment reduces tech costs.
 * Follows a diminishing-returns curve:
 *   discount = 1 - (1 / (1 + cumulativeRD * factor))
 * Caps at ~40% cost reduction with very heavy investment.
 */
export function computeRDDiscount(cumulativeRD: number): number {
  const FACTOR = 0.01;
  const raw = 1 - (1 / (1 + cumulativeRD * FACTOR));
  return Math.min(0.30, raw);
}

// ── Workforce Bonus ─────────────────────────────────────────

/**
 * Workforce development spending this turn grants a capacity multiplier.
 * Each $B spent adds 5% bonus to capacity gains from tech purchases.
 * Also grants a small public opinion boost.
 */
export function computeWorkforceBonus(workforceSpent: number): {
  capacityMultiplier: number;
  opinionBoost: number;
} {
  return {
    capacityMultiplier: 1 + workforceSpent * 0.05,
    opinionBoost: Math.floor(workforceSpent / 2),
  };
}

// ── Emergency Reserve Protection ────────────────────────────

/**
 * Emergency reserves reduce the impact of negative budget events.
 * Protection = min(0.5, reserves / 40)  -> max 50% reduction at $20B
 * Reserves are consumed proportionally when events hit.
 */
export function computeReserveProtection(reserves: number): number {
  return Math.min(0.5, reserves / 40);
}

// ── Environmental Cleanup ───────────────────────────────────

/**
 * Direct environmental remediation spending.
 * Diminishing returns: each subsequent $B is less effective.
 *   envGain = floor(spent * 3 / (1 + spent * 0.3))
 */
export function computeEnvCleanupGain(spent: number): number {
  if (spent <= 0) return 0;
  return Math.floor((spent * 3) / (1 + spent * 0.3));
}

// ── Grid Expansion (direct capacity purchase) ───────────────

/**
 * Raw grid capacity buildout without the tech tree.
 * Represents generic transmission/distribution infrastructure.
 * $1B = 600 MW. Less efficient than tech tree, but always available.
 */
export function computeGridExpansionMW(
  spent: number,
  currentCapacity: number = 0
): number {
  const BASE_RATE = 600;
  const scalingFactor = 1 + Math.max(0, currentCapacity - 100000) / 250000;
  return Math.round(spent * (BASE_RATE / scalingFactor));
}

// ── Lobbying ────────────────────────────────────────────────

/**
 * Lobbying spending reduces severity of negative random events
 * and grants a small public opinion boost.
 *   damageReduction = min(0.3, lobbySpent * 0.05)
 *   opinionGain = floor(lobbySpent)
 */
export function computeLobbyingEffects(lobbySpent: number): {
  damageReduction: number;
  opinionGain: number;
} {
  return {
    damageReduction: Math.min(0.3, lobbySpent * 0.05),
    opinionGain: Math.floor(lobbySpent),
  };
}

// ── NIMBY Friction ──────────────────────────────────────────

export function calculateNIMBYPenalty(
  capacityAdded: number,
  prSpend: number
): number {
  const THRESHOLD = 5000;
  const PENALTY_PER_UNIT = 3;
  const PR_MITIGATION = 2.0;

  const rawPenalty = Math.floor(capacityAdded / THRESHOLD) * PENALTY_PER_UNIT;
  const mitigated = rawPenalty - prSpend * PR_MITIGATION;
  return Math.max(0, Math.round(mitigated));
}

// ── Score Clamping ──────────────────────────────────────────

// ── Operating Costs ──────────────────────────────────────────

/**
 * Mandatory annual cost for running the grid: fuel, staff, equipment wear.
 * Scales linearly with installed capacity.
 * $20K per MW per year → ~$1.6B at 80 GW, ~$12B at 600 GW.
 */
export function computeOperatingCosts(gridCapacity: number): number {
  const COST_PER_MW = 0.00002;
  return Math.round(gridCapacity * COST_PER_MW * 10) / 10;
}

// ── Score Clamping ──────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
