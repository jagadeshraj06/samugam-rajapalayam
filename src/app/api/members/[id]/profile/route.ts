import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getMemberProfile } from "@/lib/data/member-profile";
import { serializeMemberProfile } from "@/lib/member-profile-serialize";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser();
    const { id } = await context.params;
    const profile = await getMemberProfile(id);
    if (!profile) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(serializeMemberProfile(profile));
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}