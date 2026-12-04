import type { Role } from "@/generated/prisma/client";

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  VIEWER: "Viewer",
};

/** Hierarchy: SUPER_ADMIN > ADMIN > VIEWER */
const ROLE_RANK: Record<Role, number> = {
  VIEWER: 1,
  ADMIN: 2,
  SUPER_ADMIN: 3,
};

export function hasMinRole(userRole: Role, required: Role): boolean {
  return ROLE_RANK[userRole] >= ROLE_RANK[required];
}

export function canWrite(role: Role): boolean {
  return hasMinRole(role, "ADMIN");
}

export function canManageUsers(role: Role): boolean {
  return hasMinRole(role, "SUPER_ADMIN");
}

export type Permission =
  | "members:read"
  | "members:write"
  | "tax:read"
  | "tax:write"
  | "rent:read"
  | "rent:write"
  | "ledger:read"
  | "ledger:write"
  | "loans:read"
  | "loans:write"
  | "festival:read"
  | "festival:write"
  | "reports:read"
  | "reports:export"
  | "settings:read"
  | "settings:write"
  | "users:manage"
  | "audit:read"
  | "backup:run";

const PERMISSIONS: Record<Permission, Role> = {
  "members:read": "VIEWER",
  "members:write": "ADMIN",
  "tax:read": "VIEWER",
  "tax:write": "ADMIN",
  "rent:read": "VIEWER",
  "rent:write": "ADMIN",
  "ledger:read": "VIEWER",
  "ledger:write": "ADMIN",
  "loans:read": "VIEWER",
  "loans:write": "ADMIN",
  "festival:read": "VIEWER",
  "festival:write": "ADMIN",
  "reports:read": "VIEWER",
  "reports:export": "ADMIN",
  "settings:read": "ADMIN",
  "settings:write": "SUPER_ADMIN",
  "users:manage": "SUPER_ADMIN",
  "audit:read": "ADMIN",
  "backup:run": "SUPER_ADMIN",
};

export function can(role: Role, permission: Permission): boolean {
  return hasMinRole(role, PERMISSIONS[permission]);
}
