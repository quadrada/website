import { ROLE_LABELS, isStaffRole } from "@/lib/auth/roles";
import { formatDate, formatMonth } from "@/lib/months";

type Row = Record<string, unknown>;

export type AuditRecord = {
  table_name: string;
  action: string;
  old_data: unknown;
  new_data: unknown;
};

const FIELD_LABELS: Record<string, string> = {
  full_name: "nome",
  nickname: "alcunha",
  email: "email",
  phone: "telemóvel",
  joined_on: "data de entrada",
  status: "estado",
  left_on: "data de saída",
  notes: "observações",
};

// Bookkeeping columns that change on every save and would only add noise.
const IGNORED_FIELDS = new Set(["updated_at", "created_at"]);

function asRow(value: unknown): Row {
  return value && typeof value === "object" ? (value as Row) : {};
}

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function roleLabel(value: unknown): string {
  return isStaffRole(value) ? ROLE_LABELS[value] : text(value);
}

/** Human-readable summary of one audit entry, in Portuguese. */
export function describeAuditEntry(entry: AuditRecord): string {
  const before = asRow(entry.old_data);
  const after = asRow(entry.new_data);
  const row = entry.action === "DELETE" ? before : after;

  switch (`${entry.table_name}:${entry.action}`) {
    case "members:INSERT":
      return `Sócio adicionado: ${text(row.full_name)}`;
    case "members:UPDATE":
      return `Sócio alterado: ${text(row.full_name)}`;
    case "members:DELETE":
      return `Sócio apagado: ${text(row.full_name)}`;
    case "fee_payments:INSERT":
      return `Pagamento registado (pago a ${formatDate(text(row.paid_on))})`;
    case "fee_payments:DELETE":
      return `Pagamento apagado (pago a ${formatDate(text(row.paid_on))})`;
    case "fee_payment_months:INSERT":
      return `Quota de ${formatMonth(text(row.month))} marcada como paga`;
    case "fee_payment_months:DELETE":
      return `Quota de ${formatMonth(text(row.month))} deixou de estar paga`;
    case "staff_roles:INSERT":
      return `Acesso dado: ${roleLabel(row.role)}`;
    case "staff_roles:DELETE":
      return `Acesso retirado: ${roleLabel(row.role)}`;
    default:
      return `${entry.table_name}: ${entry.action}`;
  }
}

/** Fields that differ in an update, as "label: before → after". */
export function describeChanges(entry: AuditRecord): string[] {
  if (entry.action !== "UPDATE") return [];
  const before = asRow(entry.old_data);
  const after = asRow(entry.new_data);

  return Object.keys(after)
    .filter((key) => !IGNORED_FIELDS.has(key) && before[key] !== after[key])
    .map((key) => {
      const label = FIELD_LABELS[key] ?? key;
      return `${label}: ${text(before[key]) || "—"} → ${text(after[key]) || "—"}`;
    });
}
