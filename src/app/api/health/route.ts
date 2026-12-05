import { connection } from "next/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Public ping for deploy checks (skipped by unlock middleware). */
export async function GET() {
  await connection();
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  const hasAppPassword = Boolean(process.env.APP_ACCESS_PASSWORD);

  let database: "ok" | "error" | "skipped" = "skipped";
  let databaseError: string | undefined;

  if (hasDatabaseUrl) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "ok";
    } catch (e) {
      database = "error";
      databaseError =
        e instanceof Error ? e.message.slice(0, 200) : "connect failed";
    }
  }

  const ok = hasDatabaseUrl && hasAppPassword && database === "ok";

  return NextResponse.json(
    {
      ok,
      databaseUrl: hasDatabaseUrl,
      appPassword: hasAppPassword,
      database,
      ...(databaseError ? { databaseError } : {}),
    },
    { status: ok ? 200 : 503 }
  );
}