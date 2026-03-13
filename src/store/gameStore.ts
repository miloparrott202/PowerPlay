import { create } from "zustand";
import {
  parseInflationCSV,
  parseLCOECSV,
  interpolateByYear,
  type InflationRow,
  type LCOERow,
} from "@/lib/csvParser";
import {
  computeAnnualBudget,
  computeGridDemand,
  getLCOEMultiplier,
  calculateNIMBYPenalty,
  computeGridDecay,
  computeRDDiscount,
  computeWorkforceBonus,
  computeReserveProtection,
  computeEnvCleanupGain,
  computeGridExpansionMW,
  computeLobbyingEffects,
  computeOperatingCosts,
  clamp,
  type CostCategory,
} from "@/lib/gameEngine";
import {
  getFixedEventsForYear,
  rollRandomEvents,
  type GameEvent,
} from "@/lib/eventEngine";
import {
  TECH_TREE,
  getNodeStatus,
  getEffectiveCost,
  getGridDiversityFactor,
  type TechCategory,
} from "@/lib/techTree";
import {
  saveGame as saveToStorage,
  loadGame as loadFromStorage,
} from "@/lib/saveManager";

// ── Types ───────────────────────────────────────────────────

interface CategoryLock {
  category: TechCategory;
  turnsRemaining: number;
}

interface CostPenalty {
  category: TechCategory;
  multiplier: number;
  turnsRemaining: number;
}

interface TurnRecord {
  year: number;
  budget: number;
  spent: number;
  capacityAdded: number;
  events: GameEvent[];
}

export type GameOverReason = "year2050" | "env_collapse" | "public_revolt" | null;

export interface GameState {
  year: number;
  turn: number;
  budget: number;
  gridDemand: number;
  gridCapacity: number;
  envScore: number;
  publicOpinion: number;

  demandMultiplier: number;

  categoryLocks: CategoryLock[];
  costPenalties: CostPenalty[];

  purchasedTechIds: string[];

  // ── Per-turn spending trackers
  turnSpentBudget: number;
  turnCapacityAdded: number;
  turnPRSpend: number;
  turnMaintenanceSpend: number;
  turnRDSpend: number;
  turnWorkforceSpend: number;
  turnReservesSpend: number;
  turnEnvCleanupSpend: number;
  turnGridExpansionSpend: number;
  turnLobbyingSpend: number;

  // ── Persistent modifiers
  cumulativeRD: number;
  emergencyReserves: number;
  turnsSinceLastRD: number;

  inflationTable: InflationRow[];
  lcoeTable: LCOERow[];
  dataLoaded: boolean;

  pendingEvents: GameEvent[];
  currentTurnEvents: GameEvent[];
  eventLog: GameEvent[];

  phase: "pregame" | "purchasing" | "events" | "summary" | "gameover";
  gameOverReason: GameOverReason;
  turnHistory: TurnRecord[];

  debugMode: boolean;

  initializeData: (inflationCSV: string, lcoeCSV: string) => void;
  startGame: () => void;
  purchaseTech: (nodeId: string) => void;
  spendOnCategory: (category: SpendCategory, amount: number) => void;
  endPurchasePhase: () => void;
  acknowledgeEvents: (choiceSelections?: Record<string, string>) => void;
  advanceTurn: () => void;
  saveGame: (slot: string, name: string) => void;
  loadGame: (slot: string) => boolean;
  toggleDebug: () => void;
  setDebugYear: (year: number) => void;
  setDebugBudget: (budget: number) => void;
  setDebugPublicOpinion: (po: number) => void;
}

export type SpendCategory =
  | "pr"
  | "maintenance"
  | "rd"
  | "workforce"
  | "reserves"
  | "envCleanup"
  | "gridExpansion"
  | "lobbying";

const START_YEAR = 1950;
const END_YEAR = 2050;
const INITIAL_CAPACITY = 80000;
const RESERVE_CAP = 20;

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

export const useGameStore = create<GameState>((set, get) => ({
  year: START_YEAR,
  turn: 0,
  budget: 0,
  gridDemand: 80000,
  gridCapacity: INITIAL_CAPACITY,
  envScore: 70,
  publicOpinion: 60,

  demandMultiplier: 1,

  categoryLocks: [],
  costPenalties: [],

  purchasedTechIds: [],

  turnSpentBudget: 0,
  turnCapacityAdded: 0,
  turnPRSpend: 0,
  turnMaintenanceSpend: 0,
  turnRDSpend: 0,
  turnWorkforceSpend: 0,
  turnReservesSpend: 0,
  turnEnvCleanupSpend: 0,
  turnGridExpansionSpend: 0,
  turnLobbyingSpend: 0,

  cumulativeRD: 0,
  emergencyReserves: 0,
  turnsSinceLastRD: 0,

  inflationTable: [],
  lcoeTable: [],
  dataLoaded: false,

  pendingEvents: [],
  currentTurnEvents: [],
  eventLog: [],

  phase: "pregame",
  gameOverReason: null,
  turnHistory: [],

  debugMode: false,

  initializeData: (inflationCSV, lcoeCSV) => {
    const inflationTable = parseInflationCSV(inflationCSV);
    const lcoeTable = parseLCOECSV(lcoeCSV);
    set({ inflationTable, lcoeTable, dataLoaded: true });
  },

  startGame: () => {
    const state = get();
    const annualAllocation = computeAnnualBudget(state.inflationTable, START_YEAR);
    const gridDemand = computeGridDemand(START_YEAR, 1);

    set({
      year: START_YEAR,
      turn: 1,
      budget: annualAllocation,
      gridDemand,
      gridCapacity: INITIAL_CAPACITY,
      envScore: 70,
      publicOpinion: 60,
      demandMultiplier: 1,
      categoryLocks: [],
      costPenalties: [],
      purchasedTechIds: [],
      turnSpentBudget: 0,
      turnCapacityAdded: 0,
      turnPRSpend: 0,
      turnMaintenanceSpend: 0,
      turnRDSpend: 0,
      turnWorkforceSpend: 0,
      turnReservesSpend: 0,
      turnEnvCleanupSpend: 0,
      turnGridExpansionSpend: 0,
      turnLobbyingSpend: 0,
      cumulativeRD: 0,
      emergencyReserves: 0,
      turnsSinceLastRD: 0,
      pendingEvents: [],
      currentTurnEvents: [],
      eventLog: [],
      phase: "purchasing",
      gameOverReason: null,
      turnHistory: [],
    });
  },

  purchaseTech: (nodeId) => {
    const state = get();
    const node = TECH_TREE.find((n) => n.id === nodeId);
    if (!node) return;

    const purchased = new Set(state.purchasedTechIds);
    const lockedCats = new Set(state.categoryLocks.map((l) => l.category));
    const status = getNodeStatus(node, purchased, state.year, lockedCats);
    if (status !== "available") return;

    const lcoeMultiplier = getLCOEMultiplier(
      state.lcoeTable,
      state.year,
      node.category as CostCategory
    );
    let penaltyMultiplier = 1;
    for (const p of state.costPenalties) {
      if (p.category === node.category) penaltyMultiplier *= p.multiplier;
    }

    // R&D discount applies to all tech purchases
    const rdDiscount = computeRDDiscount(state.cumulativeRD);
    const effectiveCost = getEffectiveCost(
      node,
      lcoeMultiplier * penaltyMultiplier * (1 - rdDiscount)
    );

    const remaining = r1(state.budget - state.turnSpentBudget);
    if (effectiveCost > remaining) return;

    // Workforce bonus amplifies capacity gains
    const wfBonus = computeWorkforceBonus(state.turnWorkforceSpend);
    const bonusCapacity = Math.round(node.capacityGain * wfBonus.capacityMultiplier);

    set({
      purchasedTechIds: [...state.purchasedTechIds, nodeId],
      turnSpentBudget: r1(state.turnSpentBudget + effectiveCost),
      turnCapacityAdded: state.turnCapacityAdded + bonusCapacity,
      gridCapacity: state.gridCapacity + bonusCapacity,
      envScore: clamp(state.envScore + node.envImpact, 0, 100),
    });
  },

  // ── Unified spending action for all categories ────────────

  spendOnCategory: (category, amount) => {
    const state = get();
    const remaining = r1(state.budget - state.turnSpentBudget);
    const spend = r1(Math.min(amount, remaining));
    if (spend <= 0) return;

    const updates: Partial<GameState> = {
      turnSpentBudget: r1(state.turnSpentBudget + spend),
    };

    switch (category) {
      case "pr":
        updates.turnPRSpend = r1(state.turnPRSpend + spend);
        break;
      case "maintenance":
        updates.turnMaintenanceSpend = r1(state.turnMaintenanceSpend + spend);
        break;
      case "rd":
        updates.turnRDSpend = r1(state.turnRDSpend + spend);
        break;
      case "workforce":
        updates.turnWorkforceSpend = r1(state.turnWorkforceSpend + spend);
        break;
      case "reserves": {
        const currentTotal = state.emergencyReserves + state.turnReservesSpend;
        const maxAdd = Math.max(0, RESERVE_CAP - currentTotal);
        const actualSpend = r1(Math.min(spend, maxAdd));
        if (actualSpend <= 0) return;
        updates.turnSpentBudget = r1(state.turnSpentBudget + actualSpend);
        updates.turnReservesSpend = r1(state.turnReservesSpend + actualSpend);
        break;
      }
      case "envCleanup":
        updates.turnEnvCleanupSpend = r1(state.turnEnvCleanupSpend + spend);
        break;
      case "gridExpansion": {
        const mw = computeGridExpansionMW(spend, state.gridCapacity);
        updates.turnGridExpansionSpend = r1(state.turnGridExpansionSpend + spend);
        updates.turnCapacityAdded = state.turnCapacityAdded + mw;
        updates.gridCapacity = state.gridCapacity + mw;
        break;
      }
      case "lobbying":
        updates.turnLobbyingSpend = r1(state.turnLobbyingSpend + spend);
        break;
    }

    set(updates as GameState);
  },

  endPurchasePhase: () => {
    const state = get();

    // Apply NIMBY friction
    const nimbyPenalty = calculateNIMBYPenalty(
      state.turnCapacityAdded,
      state.turnPRSpend
    );

    // Workforce public opinion boost
    const wfBonus = computeWorkforceBonus(state.turnWorkforceSpend);

    // Lobbying opinion boost
    const lobbyFx = computeLobbyingEffects(state.turnLobbyingSpend);

    // Environmental cleanup
    const envGain = computeEnvCleanupGain(state.turnEnvCleanupSpend);

    let newOpinion = clamp(
      state.publicOpinion - nimbyPenalty + wfBonus.opinionBoost + lobbyFx.opinionGain,
      0,
      100
    );
    let newEnv = clamp(state.envScore + envGain, 0, 100);

    // Accumulate R&D
    const newCumulativeRD = r1(state.cumulativeRD + state.turnRDSpend);

    // Add to emergency reserves
    const newReserves = Math.min(
      RESERVE_CAP,
      r1(state.emergencyReserves + state.turnReservesSpend)
    );

    // Gather events (fixed fire first, then random are rolled)
    const fixedEvents = getFixedEventsForYear(state.year);
    const checkState = {
      year: state.year,
      turn: state.turn,
      budget: state.budget,
      envScore: newEnv,
      publicOpinion: newOpinion,
      gridDemand: state.gridDemand,
      gridCapacity: state.gridCapacity,
      purchasedTechIds: state.purchasedTechIds,
      cumulativeRD: newCumulativeRD,
      turnsSinceLastRD: state.turnsSinceLastRD,
      demandMultiplier: state.demandMultiplier,
    };
    const randomEvents = rollRandomEvents(checkState);
    const allEvents = [...fixedEvents, ...randomEvents];

    set({
      publicOpinion: newOpinion,
      envScore: newEnv,
      cumulativeRD: newCumulativeRD,
      emergencyReserves: newReserves,
      pendingEvents: allEvents,
      currentTurnEvents: allEvents,
      phase: allEvents.length > 0 ? "events" : "summary",
    });
  },

  acknowledgeEvents: (choiceSelections?: Record<string, string>) => {
    const state = get();
    let { envScore, publicOpinion, budget, demandMultiplier, emergencyReserves, gridCapacity } =
      state;
    const newLocks = [...state.categoryLocks];
    const newPenalties = [...state.costPenalties];

    const reserveProtection = computeReserveProtection(emergencyReserves);
    const lobbyFx = computeLobbyingEffects(state.turnLobbyingSpend);

    for (const event of state.pendingEvents) {
      // For choice events, use the selected choice's effects
      let fx = event.effects;
      if (event.choices && choiceSelections) {
        const selectedId = choiceSelections[event.id];
        const selectedChoice = event.choices.find((c) => c.id === selectedId);
        if (selectedChoice) fx = selectedChoice.effects;
      }

      if (fx.budgetDelta) {
        let delta = fx.budgetDelta;
        if (delta < 0) {
          delta *= (1 - reserveProtection) * (1 - lobbyFx.damageReduction);
          const consumed = Math.min(
            emergencyReserves,
            Math.abs(fx.budgetDelta) * 0.3
          );
          emergencyReserves = r1(Math.max(0, emergencyReserves - consumed));
        }
        budget = r1(budget + delta);
      }

      if (fx.envScoreDelta) {
        let delta = fx.envScoreDelta;
        if (delta < 0) delta *= (1 - lobbyFx.damageReduction);
        envScore = clamp(envScore + Math.round(delta), 0, 100);
      }

      if (fx.publicOpinionDelta) {
        let delta = fx.publicOpinionDelta;
        if (delta < 0) delta *= (1 - lobbyFx.damageReduction);
        publicOpinion = clamp(publicOpinion + Math.round(delta), 0, 100);
      }

      if (fx.demandMultiplier) demandMultiplier *= fx.demandMultiplier;
      if (fx.gridCapacityDelta) gridCapacity += fx.gridCapacityDelta;

      if (fx.lockCategory)
        newLocks.push({
          category: fx.lockCategory.category,
          turnsRemaining: fx.lockCategory.turns,
        });
      if (fx.costPenalty) {
        newPenalties.push({
          category: fx.costPenalty.category,
          multiplier: fx.costPenalty.multiplier,
          turnsRemaining: fx.costPenalty.turns,
        });
      }
    }

    set({
      envScore,
      publicOpinion,
      budget: Math.max(0, budget),
      gridCapacity: Math.max(0, gridCapacity),
      demandMultiplier,
      emergencyReserves,
      categoryLocks: newLocks,
      costPenalties: newPenalties,
      eventLog: [...state.eventLog, ...state.pendingEvents],
      pendingEvents: [],
      phase: "summary",
    });
  },

  advanceTurn: () => {
    const state = get();

    const record: TurnRecord = {
      year: state.year,
      budget: state.budget,
      spent: state.turnSpentBudget,
      capacityAdded: state.turnCapacityAdded,
      events: state.currentTurnEvents,
    };

    const nextYear = state.year + 1;
    const nextTurn = state.turn + 1;

    if (nextYear > END_YEAR) {
      set({
        phase: "gameover",
        gameOverReason: "year2050",
        turnHistory: [...state.turnHistory, record],
      });
      return;
    }

    // Tick down temporary modifiers
    const categoryLocks = state.categoryLocks
      .map((l) => ({ ...l, turnsRemaining: l.turnsRemaining - 1 }))
      .filter((l) => l.turnsRemaining > 0);

    const costPenalties = state.costPenalties
      .map((p) => ({ ...p, turnsRemaining: p.turnsRemaining - 1 }))
      .filter((p) => p.turnsRemaining > 0);

    // Grid decay from insufficient maintenance
    const gridDecay = computeGridDecay(
      state.gridCapacity,
      state.turnMaintenanceSpend
    );
    const newCapacity = Math.max(0, state.gridCapacity - gridDecay);

    // ── Budget calculation with inflation erosion & operating costs ──
    const unspent = r1(state.budget - state.turnSpentBudget);
    const inflationRate = interpolateByYear(
      state.inflationTable,
      state.year,
      "Inflation_Rate"
    );
    const erodedUnspent = r1(unspent * (1 - inflationRate));

    const annualAllocation = computeAnnualBudget(state.inflationTable, nextYear);

    // Congressional reversion: unspent appropriations lapse after 2 fiscal years
    const maxSavings = annualAllocation * 2;
    const cappedUnspent = Math.min(erodedUnspent, maxSavings);

    const opCosts = computeOperatingCosts(newCapacity);

    // Environmental degradation budget sanctions
    let envSanction = 0;
    if (state.envScore < 10) envSanction = 10;
    else if (state.envScore < 20) envSanction = 5;

    const newBudget = Math.max(
      0,
      r1(cappedUnspent - opCosts - envSanction + annualAllocation)
    );

    const newDemand = computeGridDemand(nextYear, state.demandMultiplier);

    // Grid diversity affects effective capacity for shortfall checks
    const diversityFactor = getGridDiversityFactor(state.purchasedTechIds);
    const effectiveCapacity = Math.round(newCapacity * diversityFactor);

    const envRecovery = state.envScore < 50 ? 2 : state.envScore < 70 ? 1 : 0;

    // Shortfall penalty: 10% reserve margin before penalties kick in
    const coverageRatio = newDemand > 0 ? effectiveCapacity / newDemand : 1;
    let shortfallPenalty = 0;
    if (coverageRatio < 0.9) shortfallPenalty = 2;
    if (coverageRatio < 0.7) shortfallPenalty = 5;
    if (coverageRatio < 0.4) shortfallPenalty = 12;

    // Natural opinion recovery when grid meets demand (public forgets over time)
    let opinionRecovery = 0;
    if (coverageRatio >= 0.9) opinionRecovery = 3;
    else if (coverageRatio >= 0.7) opinionRecovery = 1;

    const turnsSinceLastRD =
      state.turnRDSpend > 0 ? 0 : state.turnsSinceLastRD + 1;

    const newEnv = clamp(state.envScore + envRecovery, 0, 100);
    const newOpinion = clamp(
      state.publicOpinion - shortfallPenalty + opinionRecovery, 0, 100
    );

    set({
      year: nextYear,
      turn: nextTurn,
      budget: newBudget,
      gridDemand: newDemand,
      gridCapacity: newCapacity,
      envScore: newEnv,
      publicOpinion: newOpinion,
      categoryLocks,
      costPenalties,
      turnSpentBudget: 0,
      turnCapacityAdded: 0,
      turnPRSpend: 0,
      turnMaintenanceSpend: 0,
      turnRDSpend: 0,
      turnWorkforceSpend: 0,
      turnReservesSpend: 0,
      turnEnvCleanupSpend: 0,
      turnGridExpansionSpend: 0,
      turnLobbyingSpend: 0,
      turnsSinceLastRD,
      pendingEvents: [],
      currentTurnEvents: [],
      phase: "purchasing",
      gameOverReason: null,
      turnHistory: [...state.turnHistory, record],
    });
  },

  saveGame: (slot, name) => {
    const state = get();
    saveToStorage(slot, name, state as unknown as Record<string, unknown>);
  },

  loadGame: (slot) => {
    const data = loadFromStorage(slot);
    if (!data) return false;
    const saved = data.state as Partial<GameState>;
    set({ ...saved, dataLoaded: true } as GameState);
    return true;
  },

  toggleDebug: () => set({ debugMode: !get().debugMode }),

  setDebugYear: (year) => {
    const state = get();
    set({
      year: clamp(year, START_YEAR, END_YEAR),
      turn: year - START_YEAR + 1,
      gridDemand: computeGridDemand(year, state.demandMultiplier),
    });
  },

  setDebugBudget: (budget) => set({ budget: Math.max(0, budget) }),

  setDebugPublicOpinion: (po) =>
    set({ publicOpinion: clamp(po, 0, 100) }),
}));
