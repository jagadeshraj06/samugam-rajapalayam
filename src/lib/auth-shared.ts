import type { AppUser } from "@/generated/prisma/client";

export type SessionUser = Pick<
  AppUser,
  "id" | "email" | "fullName" | "role" | "isActive"
>;

/** Same operator shown after unlock (middleware-enforced). Safe on client. */
export const LOCAL_ADMIN_USER: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "local@samugam",
  fullName: "Admin",
  role: "SUPER_ADMIN",
  isActive: true,
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
