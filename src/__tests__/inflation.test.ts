import { describe, it, expect } from "vitest";
import { computeAnnualBudget } from "@/lib/gameEngine";
import { parseInflationCSV, type InflationRow } from "@/lib/csvParser";

const SAMPLE_CSV = `Year,Inflation_Rate,Budget_Allocation
1950,0.018,5.0
1960,0.015,7.8
1970,0.055,12.0
1980,0.135,19.0
1990,0.054,30.0
2000,0.034,40.0`;

describe("Budget allocation logic", () => {
  let table: InflationRow[];

  beforeAll(() => {
    table = parseInflationCSV(SAMPLE_CSV);
  });

  it("should parse the inflation CSV correctly", () => {
    expect(table).toHaveLength(6);
    expect(table[0].Year).toBe(1950);
    expect(table[0].Inflation_Rate).toBeCloseTo(0.018);
    expect(table[0].Budget_Allocation).toBe(5.0);
  });

  it("should return a positive budget for the start year", () => {
    const budget = computeAnnualBudget(table, 1950);
    expect(budget).toBeGreaterThan(0);
  });

  it("should return values in realistic billions range", () => {
    const budget1950 = computeAnnualBudget(table, 1950);
    expect(budget1950).toBeGreaterThanOrEqual(1);
    expect(budget1950).toBeLessThan(200);
  });

  it("should produce growing allocations over time", () => {
    const years = [1950, 1960, 1970, 1980, 1990, 2000];
    const budgets = years.map((y) => computeAnnualBudget(table, y));
    for (let i = 1; i < budgets.length; i++) {
      expect(budgets[i]).toBeGreaterThan(budgets[i - 1]);
    }
  });

  it("should interpolate between data points", () => {
    const budget1955 = computeAnnualBudget(table, 1955);
    const budget1950 = computeAnnualBudget(table, 1950);
    const budget1960 = computeAnnualBudget(table, 1960);
    expect(budget1955).toBeGreaterThan(budget1950);
    expect(budget1955).toBeLessThan(budget1960);
  });
});
