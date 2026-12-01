import type { Database } from "@/lib/supabase/database.types";

export type StaffRole = Database["public"]["Enums"]["staff_role"];

export const STAFF_ROLES = [
  "admin",
  "tesoureiro",
  "secretario",
  "conselho_fiscal",
] as const satisfies readonly StaffRole[];

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Administrador",
  tesoureiro: "Tesoureiro",
  secretario: "Secretário",
  conselho_fiscal: "Conselho Fiscal",
};

export const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  admin: "Tudo, incluindo gerir acessos.",
  tesoureiro: "Gere sócios e quotas.",
  secretario: "Gere sócios e quotas.",
  conselho_fiscal: "Só consulta.",
};

const EDITOR_ROLES: readonly StaffRole[] = ["admin", "tesoureiro", "secretario"];

// Mirrors private.can_edit_records() in the database, which is what actually enforces it.
export function canEditRecords(roles: readonly StaffRole[]): boolean {
  return roles.some((role) => EDITOR_ROLES.includes(role));
}

export function isAdmin(roles: readonly StaffRole[]): boolean {
  return roles.includes("admin");
}

export function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && (STAFF_ROLES as readonly string[]).includes(value);
}
