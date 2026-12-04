import { NextResponse } from "next/server";
import { buildExportWorkbook, exportFilename } from "@/lib/export/build-export";
import type { ExportKind } from "@/lib/export/types";
import { requirePermission } from "@/lib/auth";

const ALLOWED: ExportKind[] = [
  "members",
  "member-register",
  "tax",
  "ledger",
  "cashbook",
  "receipts",
  "loans",
  "festival",
];

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ kind: string }> }
) {
  try {
    await requirePermission("reports:export");
    const { kind } = await ctx.params;
    if (!ALLOWED.includes(kind as ExportKind)) {
      return NextResponse.json({ error: "Unknown export" }, { status: 400 });
    }
    const buffer = await buildExportWorkbook(kind as ExportKind);
    const filename = exportFilename(kind as ExportKind);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}