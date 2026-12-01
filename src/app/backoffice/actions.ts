"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { isStaffRole } from "@/lib/auth/roles";
import { requireAdmin, requireEditor } from "@/lib/auth/staff";
import {
  fieldErrors,
  formFields,
  memberSchema,
  paymentSchema,
  staffSchema,
  type FieldErrors,
} from "@/lib/backoffice/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type FormState = { errors?: FieldErrors; message?: string };

const UNIQUE_VIOLATION = "23505";

const MEMBER_FIELDS = [
  "full_name",
  "nickname",
  "email",
  "phone",
  "joined_on",
  "status",
  "left_on",
  "notes",
] as const;

function parseId(value: FormDataEntryValue | null): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function saveMember(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireEditor();
  const parsed = memberSchema.safeParse(formFields(formData, MEMBER_FIELDS));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const id = parseId(formData.get("id"));
  const { data, error } = id
    ? await supabase.from("members").update(parsed.data).eq("id", id).select("id").single()
    : await supabase.from("members").insert(parsed.data).select("id").single();

  if (error?.code === UNIQUE_VIOLATION) {
    return { errors: { email: "Já existe um sócio com este email." } };
  }
  if (error) throw new Error(`could not save member ${id ?? "(new)"}: ${error.message}`);

  if (!id) redirect(`/backoffice/socios/${data.id}`);
  refresh();
  return { message: "Alterações guardadas." };
}

const PAYMENT_FIELDS = ["member_id", "first_month", "month_count", "paid_on", "method", "notes"];

export async function recordPayment(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireEditor();
  const parsed = paymentSchema.safeParse(formFields(formData, PAYMENT_FIELDS));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const payment = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_fee_payment", {
    p_member_id: payment.member_id,
    p_first_month: payment.first_month,
    p_month_count: payment.month_count,
    p_paid_on: payment.paid_on,
    p_method: payment.method,
    p_notes: payment.notes ?? undefined,
  });
  if (error?.code === UNIQUE_VIOLATION) {
    return { errors: { first_month: "Algum destes meses já está pago. Revê o primeiro mês." } };
  }
  if (error) {
    throw new Error(`could not record payment for member ${payment.member_id}: ${error.message}`);
  }

  refresh();
  return { message: "Pagamento registado." };
}

export async function deletePayment(formData: FormData) {
  await requireEditor();
  const id = parseId(formData.get("payment_id"));
  if (!id) throw new Error(`invalid payment id ${JSON.stringify(formData.get("payment_id"))}`);

  const supabase = await createClient();
  const { error } = await supabase.from("fee_payments").delete().eq("id", id);
  if (error) throw new Error(`could not delete payment ${id}: ${error.message}`);
  refresh();
}

/** Returns the id of the login for this email, creating it when it does not exist yet. */
async function findOrCreateLogin(email: string): Promise<string> {
  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (!created.error) return created.data.user.id;
  if (created.error.code !== "email_exists") {
    throw new Error(`could not create login: ${created.error.message}`);
  }

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`could not list logins: ${error.message}`);
  const existing = data.users.find((user) => user.email?.toLowerCase() === email);
  if (!existing) throw new Error("login reported as existing but not found");
  return existing.id;
}

export async function grantRole(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = staffSchema.safeParse(formFields(formData, ["email", "role"]));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const userId = await findOrCreateLogin(parsed.data.email);
  const supabase = await createClient();
  const { error } = await supabase
    .from("staff_roles")
    .insert({ user_id: userId, role: parsed.data.role });
  if (error?.code === UNIQUE_VIOLATION) {
    return { errors: { role: "Esta pessoa já tem este papel." } };
  }
  if (error) throw new Error(`could not grant role: ${error.message}`);

  refresh();
  return { message: `Acesso dado a ${parsed.data.email}.` };
}

export async function revokeRole(formData: FormData) {
  await requireAdmin();
  const userId = formData.get("user_id");
  const role = formData.get("role");
  if (typeof userId !== "string" || !isStaffRole(role)) {
    throw new Error("invalid role removal request");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("staff_roles")
    .delete()
    .eq("user_id", userId)
    .eq("role", role);
  if (error) throw new Error(`could not remove role ${role}: ${error.message}`);
  refresh();
}
