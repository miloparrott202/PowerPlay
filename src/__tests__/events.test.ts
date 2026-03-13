import { describe, it, expect } from "vitest";
import {
  getFixedEventsForYear,
  rollRandomEvents,
  calculateEventProbability,
  FIXED_EVENTS,
  RANDOM_EVENTS,
  type EventCheckState,
} from "@/lib/eventEngine";

function makeState(overrides: Partial<EventCheckState> = {}): EventCheckState {
  return {
    year: 2010,
    turn: 60,
    budget: 200,
    envScore: 40,
    publicOpinion: 45,
    gridDemand: 5000,
    gridCapacity: 4000,
    purchasedTechIds: [],
    cumulativeRD: 0,
    turnsSinceLastRD: 0,
    demandMultiplier: 1,
    ...overrides,
  };
}

describe("Event engine — fixed historical events", () => {
  it("should have exactly 10 fixed historical events", () => {
    expect(FIXED_EVENTS).toHaveLength(10);
  });

  it("should trigger Atoms for Peace in 1954", () => {
    const events = getFixedEventsForYear(1954);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("atoms_for_peace_1954");
    expect(events[0].effects.publicOpinionDelta).toBeGreaterThan(0);
  });

  it("should trigger OPEC Oil Embargo in 1973", () => {
    const events = getFixedEventsForYear(1973);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("opec_embargo_1973");
    expect(events[0].effects.costPenalty?.category).toBe("fossil");
    expect(events[0].effects.budgetDelta).toBeLessThan(0);
  });

  it("should trigger Three Mile Island in 1979", () => {
    const events = getFixedEventsForYear(1979);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("three_mile_island_1979");
    expect(events[0].effects.publicOpinionDelta).toBeLessThan(0);
  });

  it("should trigger Chernobyl in 1986", () => {
    const events = getFixedEventsForYear(1986);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("chernobyl_1986");
    expect(events[0].effects.lockCategory?.category).toBe("nuclear");
    expect(events[0].effects.lockCategory?.turns).toBe(3);
  });

  it("should trigger Rio Earth Summit in 1992", () => {
    const events = getFixedEventsForYear(1992);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("rio_earth_summit_1992");
    expect(events[0].effects.envScoreDelta).toBeGreaterThan(0);
  });

  it("should trigger Northeast Blackout in 2003", () => {
    const events = getFixedEventsForYear(2003);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("northeast_blackout_2003");
    expect(events[0].effects.publicOpinionDelta).toBeLessThan(0);
  });

  it("should trigger Fukushima in 2011", () => {
    const events = getFixedEventsForYear(2011);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("fukushima_2011");
    expect(events[0].effects.costPenalty?.category).toBe("nuclear");
  });

  it("should trigger Paris Agreement in 2015", () => {
    const events = getFixedEventsForYear(2015);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("paris_agreement_2015");
    expect(events[0].effects.envScoreDelta).toBeGreaterThan(0);
  });

  it("should trigger clean energy rollback in 2018", () => {
    const events = getFixedEventsForYear(2018);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("clean_energy_rollback_2018");
    expect(events[0].effects.budgetDelta).toBeLessThan(0);
  });

  it("should trigger data center boom in 2024", () => {
    const events = getFixedEventsForYear(2024);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe("datacenter_boom_2024");
    expect(events[0].effects.demandMultiplier).toBeGreaterThan(1);
  });

  it("should return no fixed events for ordinary years", () => {
    expect(getFixedEventsForYear(1975)).toHaveLength(0);
    expect(getFixedEventsForYear(2000)).toHaveLength(0);
  });

  it("should have unique IDs across all fixed events", () => {
    const ids = FIXED_EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Event engine — random events pool", () => {
  it("should have at least 20 random events", () => {
    expect(RANDOM_EVENTS.length).toBeGreaterThanOrEqual(20);
  });

  it("should have unique IDs across all random events", () => {
    const ids = RANDOM_EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("should include choice events with valid structure", () => {
    const choiceEvents = RANDOM_EVENTS.filter((e) => e.choices);
    expect(choiceEvents.length).toBeGreaterThanOrEqual(5);

    for (const event of choiceEvents) {
      expect(event.choices!.length).toBeGreaterThanOrEqual(2);
      for (const choice of event.choices!) {
        expect(choice.id).toBeTruthy();
        expect(choice.label).toBeTruthy();
        expect(choice.effects).toBeDefined();
      }
    }
  });

  it("every event should have a probability between 0 and 1", () => {
    for (const event of RANDOM_EVENTS) {
      expect(event.probability).toBeGreaterThan(0);
      expect(event.probability).toBeLessThanOrEqual(1);
    }
  });
});

describe("Event engine — random event probability", () => {
  it("should return probability between 0 and 1", () => {
    const prob = calculateEventProbability(makeState());
    expect(prob).toBeGreaterThanOrEqual(0);
    expect(prob).toBeLessThanOrEqual(1);
  });

  it("should return higher probability when more events are eligible", () => {
    const earlyProb = calculateEventProbability(makeState({ year: 1955 }));
    const lateProb = calculateEventProbability(makeState({ year: 2010 }));
    expect(lateProb).toBeGreaterThanOrEqual(earlyProb);
  });

  it("should trigger events deterministically with a rigged RNG", () => {
    const alwaysTrigger = () => 0;
    const events = rollRandomEvents(makeState(), alwaysTrigger);
    expect(events.length).toBeGreaterThan(0);
  });

  it("should trigger no events with an RNG that always returns 1", () => {
    const neverTrigger = () => 1;
    const events = rollRandomEvents(makeState(), neverTrigger);
    expect(events).toHaveLength(0);
  });

  it("should respect condition predicates", () => {
    const alwaysTrigger = () => 0;

    const lowOpinionState = makeState({
      publicOpinion: 20,
      year: 2005,
    });
    const highOpinionState = makeState({
      publicOpinion: 80,
      year: 2005,
    });

    const lowEvents = rollRandomEvents(lowOpinionState, alwaysTrigger);
    const highEvents = rollRandomEvents(highOpinionState, alwaysTrigger);

    const lowHasScandal = lowEvents.some((e) => e.id === "public_scandal");
    const highHasScandal = highEvents.some((e) => e.id === "public_scandal");

    expect(lowHasScandal).toBe(true);
    expect(highHasScandal).toBe(false);
  });
});

describe("Event engine — conditional event triggers", () => {
  it("should trigger Lobbying Contribution when budget is critically low", () => {
    const alwaysTrigger = () => 0;

    const lowBudget = makeState({ budget: 10, year: 1985 });
    const highBudget = makeState({ budget: 100, year: 1985 });

    const lowEvents = rollRandomEvents(lowBudget, alwaysTrigger);
    const highEvents = rollRandomEvents(highBudget, alwaysTrigger);

    expect(lowEvents.some((e) => e.id === "lobbying_contribution")).toBe(true);
    expect(highEvents.some((e) => e.id === "lobbying_contribution")).toBe(false);
  });

  it("should trigger University Funding Slashed when R&D neglected for 5+ turns", () => {
    const alwaysTrigger = () => 0;

    const neglected = makeState({ turnsSinceLastRD: 6 });
    const funded = makeState({ turnsSinceLastRD: 2 });

    const neglectedEvents = rollRandomEvents(neglected, alwaysTrigger);
    const fundedEvents = rollRandomEvents(funded, alwaysTrigger);

    expect(neglectedEvents.some((e) => e.id === "university_funding_slashed")).toBe(true);
    expect(fundedEvents.some((e) => e.id === "university_funding_slashed")).toBe(false);
  });

  it("should trigger NIMBY Uprising when renewable count >= 3 and opinion > 50", () => {
    const alwaysTrigger = () => 0;

    const nimbyState = makeState({
      publicOpinion: 60,
      purchasedTechIds: ["hydro_basic", "wind_onshore", "solar_pv"],
    });
    const noNimbyState = makeState({
      publicOpinion: 60,
      purchasedTechIds: ["coal_basic"],
    });

    const nimbyEvents = rollRandomEvents(nimbyState, alwaysTrigger);
    const noNimbyEvents = rollRandomEvents(noNimbyState, alwaysTrigger);

    expect(nimbyEvents.some((e) => e.id === "nimby_uprising")).toBe(true);
    expect(noNimbyEvents.some((e) => e.id === "nimby_uprising")).toBe(false);
  });

  it("should trigger Regulatory Red Tape when envScore > 60 and nuclear tech purchased", () => {
    const alwaysTrigger = () => 0;

    const highEnvWithNuclear = makeState({
      envScore: 70,
      purchasedTechIds: ["fission_gen2"],
    });
    const highEnvNoNuclear = makeState({ envScore: 70, purchasedTechIds: [] });
    const lowEnv = makeState({ envScore: 40, purchasedTechIds: ["fission_gen2"] });

    const triggeredEvents = rollRandomEvents(highEnvWithNuclear, alwaysTrigger);
    const noNuclearEvents = rollRandomEvents(highEnvNoNuclear, alwaysTrigger);
    const lowEnvEvents = rollRandomEvents(lowEnv, alwaysTrigger);

    expect(triggeredEvents.some((e) => e.id === "regulatory_red_tape")).toBe(true);
    expect(noNuclearEvents.some((e) => e.id === "regulatory_red_tape")).toBe(false);
    expect(lowEnvEvents.some((e) => e.id === "regulatory_red_tape")).toBe(false);
  });
});
