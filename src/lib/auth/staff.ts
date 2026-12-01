import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { canEditRecords, isAdmin, type StaffRole } from "./roles";

export type SignedInUser = {
  id: string;
  email: string;
  roles: StaffRole[];
};

/** The signed-in user and their backoffice roles, or null when signed out. */
export const getSignedInUser = cache(async (): Promise<SignedInUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: rows, error } = await supabase
    .from("staff_roles")
    .select("role")
    .eq("user_id", claims.sub);
  if (error) throw new Error(`could not load roles for user ${claims.sub}: ${error.message}`);

  return { id: claims.sub, email: claims.email ?? "", roles: rows.map((row) => row.role) };
});

export async function requireStaff(): Promise<SignedInUser> {
  const user = await getSignedInUser();
  if (!user) redirect("/entrar");
  if (user.roles.length === 0) redirect("/entrar?motivo=sem-acesso");
  return user;
}

export async function requireEditor(): Promise<SignedInUser> {
  const user = await requireStaff();
  if (!canEditRecords(user.roles)) redirect("/backoffice?motivo=so-consulta");
  return user;
}

export async function requireAdmin(): Promise<SignedInUser> {
  const user = await requireStaff();
  if (!isAdmin(user.roles)) redirect("/backoffice?motivo=so-admin");
  return user;
}
