import { connection } from "next/server";
import { NextResponse } from "next/server";
import {
  databaseHostLabel,
  isSupabaseDirectHost,
  resolveDatabaseUrl,
  usedPoolerRewrite,
} from "@/lib/database-url";
import { prisma } from "@/lib/prisma";

/** Public ping for deploy checks (skipped by unlock middleware). */
export async function GET() {
  await connection();
  const rawUrl = process.env.DATABASE_URL;
  const resolved = resolveDatabaseUrl();
  const hasDatabaseUrl = Boolean(resolved);
  const poolerRewrite = usedPoolerRewrite(rawUrl, resolved);
  const hasAppPassword = Boolean(process.env.APP_ACCESS_PASSWORD);
  const databaseHost = databaseHostLabel(resolved);
  const usingSupabaseDirect = isSupabaseDirectHost(resolved);

  let database: "ok" | "error" | "skipped" = "skipped";
  let databaseError: string | undefined;

  if (hasDatabaseUrl) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "ok";
    } catch (e) {
      database = "error";
      databaseError =
        e instanceof Error ? e.message.slice(0, 280) : "connect failed";
    }
  }

  const ok = hasDatabaseUrl && hasAppPassword && database === "ok";

  return NextResponse.json(
    {
      ok,
      databaseUrl: hasDatabaseUrl,
      appPassword: hasAppPassword,
      database,
      databaseHost,
      ...(poolerRewrite ? { poolerRewrite: true } : {}),
      ...(usingSupabaseDirect
        ? {
            hint: "Using Supabase direct host (db.*.supabase.co). On Vercel set DATABASE_URL to Session pooler (….pooler.supabase.com:5432) and redeploy.",
          }
        : {}),
      ...(databaseError ? { databaseError } : {}),
    },
    { status: ok ? 200 : 503 }
  );
}