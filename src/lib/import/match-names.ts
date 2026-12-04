import { normalizeName } from "@/lib/import/normalize";

export type NameCandidate = { id: string; name: string; nameNormalized: string };

export type MatchResult =
  | { status: "exact"; member: NameCandidate; score: number }
  | { status: "fuzzy"; member: NameCandidate; score: number }
  | { status: "unmatched"; score: number };

function tokens(s: string): string[] {
  return normalizeName(s).split(" ").filter(Boolean);
}

function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const sa = new Set(a);
  const sb = new Set(b);
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter += 1;
  return inter / (sa.size + sb.size - inter);
}

function includesScore(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) {
    return Math.min(a.length, b.length) / Math.max(a.length, b.length);
  }
  return 0;
}

export function matchName(
  rawName: string,
  candidates: NameCandidate[]
): MatchResult {
  const needle = normalizeName(rawName);
  if (!needle) return { status: "unmatched", score: 0 };

  const exact = candidates.find((c) => c.nameNormalized === needle);
  if (exact) return { status: "exact", member: exact, score: 1 };

  const needleTokens = tokens(rawName);
  let best: { member: NameCandidate; score: number } | null = null;

  for (const c of candidates) {
    const score = Math.max(
      jaccard(needleTokens, tokens(c.name)),
      includesScore(needle, c.nameNormalized)
    );
    if (!best || score > best.score) best = { member: c, score };
  }

  if (best && best.score >= 0.55) {
    return { status: "fuzzy", member: best.member, score: best.score };
  }
  return { status: "unmatched", score: best?.score ?? 0 };
}
