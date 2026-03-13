import Papa from "papaparse";

export interface InflationRow {
  Year: number;
  Inflation_Rate: number;
  Budget_Allocation: number;
}

export interface LCOERow {
  Year: number;
  Fossil_Cost_Multiplier: number;
  Nuclear_Cost_Multiplier: number;
  Renewable_Cost_Multiplier: number;
}

/**
 * Parse a CSV string into typed rows. PapaParse handles edge cases like
 * quoted fields and trailing newlines. `dynamicTyping` auto-converts
 * numeric strings so the rest of the engine can skip parseFloat calls.
 */
function parseCSV<T>(csvText: string): T[] {
  const result = Papa.parse<T>(csvText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });
  if (result.errors.length > 0) {
    console.warn("CSV parse warnings:", result.errors);
  }
  return result.data;
}

export function parseInflationCSV(csv: string): InflationRow[] {
  return parseCSV<InflationRow>(csv);
}

export function parseLCOECSV(csv: string): LCOERow[] {
  return parseCSV<LCOERow>(csv);
}

/**
 * Interpolate a value from a lookup table keyed by Year.
 * For years between rows, perform linear interpolation.
 * For years outside the table range, clamp to the nearest row.
 */
export function interpolateByYear<T extends { Year: number }>(
  table: T[],
  year: number,
  field: keyof T
): number {
  if (table.length === 0) return 0;

  const sorted = [...table].sort((a, b) => a.Year - b.Year);

  if (year <= sorted[0].Year) return sorted[0][field] as number;
  if (year >= sorted[sorted.length - 1].Year)
    return sorted[sorted.length - 1][field] as number;

  // Find the two bracketing rows
  for (let i = 0; i < sorted.length - 1; i++) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (year >= lo.Year && year <= hi.Year) {
      const t = (year - lo.Year) / (hi.Year - lo.Year);
      const loVal = lo[field] as number;
      const hiVal = hi[field] as number;
      return loVal + t * (hiVal - loVal);
    }
  }

  return sorted[sorted.length - 1][field] as number;
}
