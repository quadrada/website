import "server-only";

import { requireAdmin, requireStaff } from "@/lib/auth/staff";
import { isStaffRole, type StaffRole } from "@/lib/auth/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type MemberStatus = Database["public"]["Enums"]["member_status"];
export type Member = Database["public"]["Tables"]["members"]["Row"];

export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  ativo: "Ativo",
  suspenso: "Suspenso",
  saiu: "Saiu",
};

export function isMemberStatus(value: unknown): value is MemberStatus {
  return typeof value === "string" && value in MEMBER_STATUS_LABELS;
}

export type FeeStatus = {
  paidThrough: string | null;
  lastPaidMonth: string | null;
  monthsBehind: number | null;
};

export type MemberListItem = Pick<Member, "id" | "full_name" | "nickname" | "status"> & FeeStatus;

function failed(what: string, error: { message: string }): never {
  throw new Error(`could not load ${what}: ${error.message}`);
}

async function loadFeeStatuses(memberIds?: number[]): Promise<Map<number, FeeStatus>> {
  const supabase = await createClient();
  let query = supabase
    .from("member_fee_status")
    .select("member_id, paid_through, last_paid_month, months_behind");
  if (memberIds) query = query.in("member_id", memberIds);
  const { data, error } = await query;
  if (error) failed("fee status", error);

  return new Map(
    data.flatMap((row) =>
      row.member_id === null
        ? []
        : [
            [
              row.member_id,
              {
                paidThrough: row.paid_through,
                lastPaidMonth: row.last_paid_month,
                monthsBehind: row.months_behind,
              },
            ],
          ],
    ),
  );
}

const NO_PAYMENTS: FeeStatus = { paidThrough: null, lastPaidMonth: null, monthsBehind: null };

export async function listMembers(filters: { search?: string; status?: MemberStatus }) {
  await requireStaff();
  const supabase = await createClient();

  let query = supabase.from("members").select("id, full_name, nickname, status").order("full_name");
  if (filters.status) query = query.eq("status", filters.status);
  // Only characters found in names and emails, so the term can't alter PostgREST's or() syntax.
  const term = filters.search?.replace(/[^\p{L}\p{N}\s@.'-]/gu, "").trim();
  if (term) {
    query = query.or(`full_name.ilike.*${term}*,nickname.ilike.*${term}*,email.ilike.*${term}*`);
  }
  const { data, error } = await query;
  if (error) failed("members", error);

  const statuses = await loadFeeStatuses();
  return data.map((member): MemberListItem => ({
    ...member,
    ...(statuses.get(member.id) ?? NO_PAYMENTS),
  }));
}

export async function getMember(id: number) {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").select("*").eq("id", id).maybeSingle();
  if (error) failed(`member ${id}`, error);
  if (!data) return null;

  const statuses = await loadFeeStatuses([id]);
  return { member: data, fees: statuses.get(id) ?? NO_PAYMENTS };
}

export type PaymentWithMonths = {
  id: number;
  paidOn: string;
  method: string;
  notes: string | null;
  months: string[];
  total: number;
};

export async function listMemberPayments(memberId: number): Promise<PaymentWithMonths[]> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fee_payments")
    .select("id, paid_on, notes, payment_methods(label), fee_payment_months(month, amount)")
    .eq("member_id", memberId)
    .order("paid_on", { ascending: false })
    .order("id", { ascending: false });
  if (error) failed(`payments of member ${memberId}`, error);

  return data.map((payment) => {
    const months = payment.fee_payment_months.map((row) => row.month).sort();
    return {
      id: payment.id,
      paidOn: payment.paid_on,
      method: payment.payment_methods.label,
      notes: payment.notes,
      months,
      total: payment.fee_payment_months.reduce((sum, row) => sum + Number(row.amount), 0),
    };
  });
}

export async function listPaymentMethods() {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_methods")
    .select("code, label, short_label")
    .order("sort_order");
  if (error) failed("payment methods", error);
  return data;
}

export async function getCurrentMonthlyFee(): Promise<number> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fee_rates")
    .select("monthly_amount")
    .order("valid_from", { ascending: false })
    .limit(1)
    .single();
  if (error) failed("monthly fee", error);
  return Number(data.monthly_amount);
}

export type FeeGridCell = { paidOn: string; method: string; methodShort: string };
export type FeeGridRow = {
  memberId: number;
  name: string;
  nickname: string | null;
  status: MemberStatus;
  months: Record<number, FeeGridCell>;
};

/** One row per member, with the payment behind each paid month of the year (1–12). */
export async function getFeeGrid(year: number): Promise<FeeGridRow[]> {
  await requireStaff();
  const supabase = await createClient();

  const [members, months] = await Promise.all([
    supabase.from("members").select("id, full_name, nickname, status").order("full_name"),
    supabase
      .from("fee_payment_months")
      .select("member_id, month, fee_payments(paid_on, payment_methods(label, short_label))")
      .gte("month", `${year}-01-01`)
      .lte("month", `${year}-12-01`),
  ]);
  if (members.error) failed("members", members.error);
  if (months.error) failed(`paid months of ${year}`, months.error);

  const rows = new Map<number, FeeGridRow>(
    members.data.map((member) => [
      member.id,
      {
        memberId: member.id,
        name: member.full_name,
        nickname: member.nickname,
        status: member.status,
        months: {},
      },
    ]),
  );
  for (const paid of months.data) {
    const monthNumber = Number(paid.month.slice(5, 7));
    rows.get(paid.member_id)!.months[monthNumber] = {
      paidOn: paid.fee_payments.paid_on,
      method: paid.fee_payments.payment_methods.label,
      methodShort: paid.fee_payments.payment_methods.short_label,
    };
  }
  // Former members only appear in years where they paid something.
  return [...rows.values()].filter(
    (row) => row.status !== "saiu" || Object.keys(row.months).length > 0,
  );
}

export async function getOverview() {
  await requireStaff();
  const supabase = await createClient();

  const [members, recent] = await Promise.all([
    supabase.from("members").select("id, status"),
    supabase
      .from("fee_payments")
      .select(
        "id, paid_on, members(id, full_name), payment_methods(label), fee_payment_months(amount)",
      )
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  if (members.error) failed("members", members.error);
  if (recent.error) failed("recent payments", recent.error);

  const statuses = await loadFeeStatuses();
  const active = members.data.filter((member) => member.status === "ativo");
  const behind = active.filter((member) => (statuses.get(member.id)?.monthsBehind ?? 1) > 0);

  return {
    activeCount: active.length,
    behindCount: behind.length,
    upToDateCount: active.length - behind.length,
    recentPayments: recent.data.map((payment) => ({
      id: payment.id,
      paidOn: payment.paid_on,
      memberId: payment.members.id,
      memberName: payment.members.full_name,
      method: payment.payment_methods.label,
      monthCount: payment.fee_payment_months.length,
      total: payment.fee_payment_months.reduce((sum, row) => sum + Number(row.amount), 0),
    })),
  };
}

/** Email of every login, keyed by user id. Auth users are not reachable through RLS. */
async function loadUserEmails(): Promise<Map<string, string>> {
  const { data, error } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  if (error) failed("user accounts", error);
  return new Map(data.users.map((user) => [user.id, user.email ?? "—"]));
}

export type StaffAccount = { userId: string; email: string; roles: StaffRole[] };

export async function listStaff(): Promise<StaffAccount[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("staff_roles").select("user_id, role");
  if (error) failed("staff roles", error);

  const emails = await loadUserEmails();
  const accounts = new Map<string, StaffAccount>();
  for (const row of data) {
    const account = accounts.get(row.user_id) ?? {
      userId: row.user_id,
      email: emails.get(row.user_id) ?? "—",
      roles: [],
    };
    if (isStaffRole(row.role)) account.roles.push(row.role);
    accounts.set(row.user_id, account);
  }
  return [...accounts.values()].sort((a, b) => a.email.localeCompare(b.email));
}

export type AuditEntry = Database["public"]["Tables"]["audit_log"]["Row"] & { actorEmail: string };

const AUDIT_PAGE_SIZE = 100;

export async function listAuditLog(filter: { memberId?: number } = {}): Promise<AuditEntry[]> {
  await requireStaff();
  const supabase = await createClient();
  // Paid months are summarised by their payment entry; listing each month would bury the rest.
  let query = supabase
    .from("audit_log")
    .select("*")
    .neq("table_name", "fee_payment_months")
    .order("occurred_at", { ascending: false })
    .limit(AUDIT_PAGE_SIZE);
  if (filter.memberId !== undefined) {
    query = query
      .in("table_name", ["members", "fee_payments"])
      .eq("record_id", String(filter.memberId));
  }
  const { data, error } = await query;
  if (error) failed("audit log", error);

  const emails = await loadUserEmails();
  return data.map((entry) => ({
    ...entry,
    actorEmail: entry.actor_id ? (emails.get(entry.actor_id) ?? "conta removida") : "sistema",
  }));
}
