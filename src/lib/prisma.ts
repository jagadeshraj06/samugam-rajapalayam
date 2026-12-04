import "server-only";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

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

  return {
    connectionString: url.toString(),
    max: 10,
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
  };
}

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const pool = globalForPrisma.pgPool ?? new Pool(poolConfig(connectionString));

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
