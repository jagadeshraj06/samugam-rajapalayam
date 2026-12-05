import "server-only";

/** Project ref → shared pooler host (from Supabase Connect). Cannot be guessed from region. */
const KNOWN_POOLER_HOSTS: Record<string, string> = {
  bpqelfqbiswunkwpzowm: "aws-1-ap-southeast-2.pooler.supabase.com",
};

function normalizePostgresUrl(url: string): URL {
  return new URL(url.replace(/^postgresql:/, "postgres:"));
}

function parseSupabaseProjectRef(hostname: string): string | undefined {
  const direct = hostname.match(/^db\.(.+)\.supabase\.co$/);
  return direct?.[1];
}

export function poolerHostForProject(ref: string): string | undefined {
  return (
    process.env.SUPABASE_POOLER_HOST?.trim() ||
    process.env.POSTGRES_POOLER_HOST?.trim() ||
    KNOWN_POOLER_HOSTS[ref]
  );
}

/**
 * Direct `db.*.supabase.co` is often IPv6-only; Vercel cannot reach it.
 * Rewrite to Supabase shared pooler (IPv4) with user `postgres.[ref]`.
 */
export function rewriteDirectSupabaseToPooler(directUrl: string): string | undefined {
  try {
    const u = normalizePostgresUrl(directUrl);
    const ref = parseSupabaseProjectRef(u.hostname);
    if (!ref) return undefined;

    const poolerHost = poolerHostForProject(ref);
    if (!poolerHost) return undefined;

    const port = (
      process.env.SUPABASE_POOLER_PORT?.trim() ||
      process.env.POSTGRES_POOLER_PORT?.trim() ||
      "5432"
    ).replace(/[^0-9]/g, "");

    u.username = `postgres.${ref}`;
    u.hostname = poolerHost;
    u.port = port || "5432";
    u.searchParams.delete("sslmode");
    u.searchParams.delete("uselibpqcompat");

    if (port === "6543" || u.searchParams.get("pgbouncer") === "true") {
      u.searchParams.set("pgbouncer", "true");
      if (process.env.VERCEL === "1") {
        u.searchParams.set("workaround", "supabase-pooler.vercel");
      }
    }

    return u.toString().replace(/^postgres:/, "postgresql:");
  } catch {
    return undefined;
  }
}

function buildPoolerFromVercelIntegration(): string | undefined {
  const host =
    process.env.POSTGRES_POOLER_HOST?.trim() ||
    process.env.SUPABASE_POOLER_HOST?.trim();
  const ref = process.env.SUPABASE_PROJECT_REF?.trim();
  const password = process.env.POSTGRES_PASSWORD?.trim();
  if (!host || !ref || !password) return undefined;

  const port = process.env.POSTGRES_POOLER_PORT?.trim() || "6543";
  const user = process.env.POSTGRES_USER?.trim() || `postgres.${ref}`;
  return `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/postgres?pgbouncer=true&workaround=supabase-pooler.vercel`;
}

/**
 * Resolve Postgres URL for runtime (serverless-safe pooler on Vercel).
 */
export function resolveDatabaseUrl(): string | undefined {
  const integration = buildPoolerFromVercelIntegration();
  if (integration) return integration;

  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
  ].filter((v): v is string => Boolean(v?.trim()));

  if (candidates.length === 0) return undefined;

  const pooler = candidates.find((u) => {
    try {
      return normalizePostgresUrl(u).hostname.includes("pooler.supabase.com");
    } catch {
      return false;
    }
  });
  if (pooler) return pooler;

  const onServerless = process.env.VERCEL === "1";
  const primary = candidates[0];

  if (onServerless || process.env.SUPABASE_POOLER_HOST || process.env.POSTGRES_POOLER_HOST) {
    try {
      const host = normalizePostgresUrl(primary).hostname;
      if (host.startsWith("db.") && host.endsWith(".supabase.co")) {
        const rewritten = rewriteDirectSupabaseToPooler(primary);
        if (rewritten) return rewritten;
      }
    } catch {
      /* fall through */
    }
  }

  return primary;
}

/** For /api/health — no credentials. */
export function databaseHostLabel(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = normalizePostgresUrl(url);
    const user = u.username ? `${u.username.split("@")[0].slice(0, 32)}@` : "";
    return `${user}${u.hostname}:${u.port || "5432"}`;
  } catch {
    return "invalid DATABASE_URL";
  }
}

export function isSupabaseDirectHost(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const host = normalizePostgresUrl(url).hostname;
    return host.startsWith("db.") && host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export function usedPoolerRewrite(
  raw: string | undefined,
  resolved: string | undefined
): boolean {
  if (!raw || !resolved) return false;
  try {
    const a = normalizePostgresUrl(raw).hostname;
    const b = normalizePostgresUrl(resolved).hostname;
    return a.startsWith("db.") && b.includes("pooler.supabase.com");
  } catch {
    return false;
  }
}