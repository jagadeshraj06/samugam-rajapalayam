/** Normalize Tamil/English names for matching across sheets. */
export function normalizeName(raw: string): string {
  return raw
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.\u00a0]/g, " ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[,/|\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseMoney(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/[₹,\s]/g, "").replace(/−/g, "-"));
  return Number.isFinite(n) ? n : null;
}

export function parseLooseDate(value: unknown): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

  const s = String(value).trim();
  // 8-Feb-26 / 08-Feb-2026
  const m1 = s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[-\s](\d{2,4})$/);
  if (m1) {
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };
    const mon = months[m1[2].toLowerCase()];
    if (mon != null) {
      let year = Number(m1[3]);
      if (year < 100) year += 2000;
      return new Date(year, mon, Number(m1[1]));
    }
  }

  // 06 Nov 2026
  const m2 = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (m2) {
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    };
    const mon = months[m2[2].toLowerCase()];
    if (mon != null) return new Date(Number(m2[3]), mon, Number(m2[1]));
  }

  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}
