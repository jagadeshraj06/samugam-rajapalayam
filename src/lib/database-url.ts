import "server-only";

/**
 * Resolve Postgres URL for runtime (serverless-safe pooler preferred on Vercel).
 *
 * Order:
 * 1. DATABASE_URL — set this explicitly to Supabase **Session pooler** on Vercel
 * 2. POSTGRES_PRISMA_URL — Vercel ↔ Supabase integration (pooled)
 * 3. POSTGRES_URL — Vercel ↔ Supabase integration
 */
export function resolveDatabaseUrl(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
  ].filter((v): v is string => Boolean(v?.trim()));

  if (candidates.length === 0) return undefined;

  if (process.env.VERCEL === "1") {
    const pooler = candidates.find((u) => {
      try {
        const host = new URL(u).hostname;
        return host.includes("pooler.supabase.com");
      } catch {
        return false;
      }
    });
    if (pooler) return pooler;

    const direct = candidates.find((u) => {
      try {
        const host = new URL(u).hostname;
        return host.startsWith("db.") && host.endsWith(".supabase.co");
      } catch {
        return false;
      }
    });
    if (direct && candidates.length > 1) {
      const fallback = candidates.find((u) => u !== direct);
      if (fallback) return fallback;
    }
  }

  return candidates[0];
}

/** For /api/health — no credentials. */
export function databaseHostLabel(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    const user = u.username ? `${u.username.split("@")[0].slice(0, 24)}@` : "";
    return `${user}${u.hostname}:${u.port || "5432"}`;
  } catch {
    return "invalid DATABASE_URL";
  }
}

export function isSupabaseDirectHost(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return host.startsWith("db.") && host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}