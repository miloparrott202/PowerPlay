import { describe, it, expect } from "vitest";
import { getLCOEMultiplier } from "@/lib/gameEngine";
import { parseLCOECSV, type LCOERow } from "@/lib/csvParser";

const SAMPLE_CSV = `Year,Fossil_Cost_Multiplier,Nuclear_Cost_Multiplier,Renewable_Cost_Multiplier
1950,0.60,2.50,4.00
1970,0.80,1.60,3.50
1990,1.00,1.20,2.50
2010,1.10,1.05,1.20
2030,1.50,0.85,0.50
2040,1.80,0.70,0.35`;

describe("LCOE table lookup", () => {
  let table: LCOERow[];

  beforeAll(() => {
    table = parseLCOECSV(SAMPLE_CSV);
  });

  it("should parse the LCOE CSV correctly", () => {
    expect(table).toHaveLength(6);
    expect(table[0].Fossil_Cost_Multiplier).toBeCloseTo(0.6);
  });

  it("should return exact values for years in the table", () => {
    expect(getLCOEMultiplier(table, 1950, "fossil")).toBeCloseTo(0.6);
    expect(getLCOEMultiplier(table, 2010, "nuclear")).toBeCloseTo(1.05);
    expect(getLCOEMultiplier(table, 2040, "renewable")).toBeCloseTo(0.35);
  });

  it("should interpolate between data points", () => {
    // 1960 is halfway between 1950 (0.60) and 1970 (0.80)
    const fossil1960 = getLCOEMultiplier(table, 1960, "fossil");
    expect(fossil1960).toBeCloseTo(0.7, 1);
  });

  it("should clamp to boundaries for out-of-range years", () => {
    expect(getLCOEMultiplier(table, 1940, "fossil")).toBeCloseTo(0.6);
    expect(getLCOEMultiplier(table, 2100, "fossil")).toBeCloseTo(1.8);
  });

  it("should show renewables getting cheaper over time", () => {
    const early = getLCOEMultiplier(table, 1950, "renewable");
    const late = getLCOEMultiplier(table, 2040, "renewable");
    expect(late).toBeLessThan(early);
  });

  it("should show fossil fuels getting more expensive over time", () => {
    const early = getLCOEMultiplier(table, 1950, "fossil");
    const late = getLCOEMultiplier(table, 2040, "fossil");
    expect(late).toBeGreaterThan(early);
  });
});
