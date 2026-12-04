/**
 * Financial year: 1 April → 31 March.
 * Label uses the starting calendar year, e.g. FY 2026-27 for Apr 2026–Mar 2027.
 */

export function getFinancialYear(date: Date = new Date()): {
  start: Date;
  end: Date;
  label: string;
  startYear: number;
} {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-based
  const startYear = month >= 3 ? year : year - 1;
  const start = new Date(startYear, 3, 1);
  const end = new Date(startYear + 1, 2, 31, 23, 59, 59, 999);
  return {
    start,
    end,
    label: `${startYear}-${String(startYear + 1).slice(-2)}`,
    startYear,
  };
}

export function financialYearLabel(date: Date = new Date()): string {
  return getFinancialYear(date).label;
}

export function isInFinancialYear(date: Date, startYear: number): boolean {
  const { start, end } = getFinancialYear(new Date(startYear, 3, 1));
  return date >= start && date <= end;
}
