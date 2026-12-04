import { NextResponse } from "next/server";
import { buildAppSnapshot } from "@/lib/app-data/build-snapshot";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    await requireUser();
    const snapshot = await buildAppSnapshot();
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}