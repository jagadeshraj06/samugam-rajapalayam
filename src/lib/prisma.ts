import "server-only";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { resolveDatabaseUrl } from "@/lib/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

/**
 * pg v8+ treats sslmode=require like verify-full, which rejects Supabase's
 * chain. Strip sslmode from the URL and set ssl explicitly instead.
 */
function poolConfig(connectionString: string) {
  const url = new URL(connectionString);
  const wantsSsl =
    url.searchParams.get("sslmode") != null ||
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("pooler.supabase.com");

  url.searchParams.delete("sslmode");
  url.searchParams.delete("uselibpqcompat");

  const serverless =
    process.env.VERCEL === "1" ||
    url.hostname.includes("pooler.supabase.com") ||
    url.searchParams.get("pgbouncer") === "true";

  return {
    connectionString: url.toString(),
    max: serverless ? 1 : 10,
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
  };
}

function createPrismaClient(): PrismaClient {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set (or set POSTGRES_PRISMA_URL from Vercel Supabase integration)"
    );
  }

  if (!globalForPrisma.pgPool) {
    globalForPrisma.pgPool = new Pool(poolConfig(connectionString));
  }

  const adapter = new PrismaPg(globalForPrisma.pgPool);
  return new PrismaClient({ adapter });
}

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

/** Lazy client — does not connect until first query (safe for /api/health checks). */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});