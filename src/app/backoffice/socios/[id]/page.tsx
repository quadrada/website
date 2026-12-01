import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";
import { canEditRecords } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/staff";
import { describeAuditEntry, describeChanges } from "@/lib/backoffice/audit";
import {
  MEMBER_STATUS_LABELS,
  getCurrentMonthlyFee,
  getMember,
  listAuditLog,
  listMemberPayments,
  listPaymentMethods,
  type PaymentWithMonths,
} from "@/lib/backoffice/queries";
import { formatDate, formatEuro, formatMonth, nextMonthToPay, today } from "@/lib/months";

import { deletePayment } from "../../actions";
import { FeeBadge } from "../../_components/FeeBadge";
import { MemberForm } from "../../_components/MemberForm";
import { PaymentForm } from "../../_components/PaymentForm";
import { PageLoading } from "../../_components/PageLoading";
import styles from "../../backoffice.module.css";

export const metadata: Metadata = { title: "Sócio" };

function describeMonths(months: string[]): string {
  if (months.length === 0) return "—";
  if (months.length === 1) return formatMonth(months[0]);
  return `${formatMonth(months[0])} a ${formatMonth(months[months.length - 1])}`;
}

export default function MemberPage(props: PageProps<"/backoffice/socios/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MemberPageContent {...props} />
    </Suspense>
  );
}

async function MemberPageContent({ params }: PageProps<"/backoffice/socios/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [user, found] = await Promise.all([requireStaff(), getMember(id)]);
  if (!found) notFound();
  const { member, fees } = found;
  const canEdit = canEditRecords(user.roles);

  const [payments, history, methods, monthlyFee] = await Promise.all([
    listMemberPayments(id),
    listAuditLog({ memberId: id }),
    canEdit ? listPaymentMethods() : Promise.resolve([]),
    canEdit ? getCurrentMonthlyFee() : Promise.resolve(0),
  ]);
  const suggestedFirstMonth = nextMonthToPay(fees.paidThrough);

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <Link href="/backoffice/socios">← Sócios</Link>
          <h1 className={styles.title}>{member.full_name}</h1>
          {member.nickname && <p className={styles.subtitle}>{member.nickname}</p>}
        </div>
        <FeeBadge fees={fees} memberStatus={member.status} />
      </div>

      <div className={styles.columns}>
        <div className={ui.stack}>
          <section aria-labelledby="quotas" className={`${ui.card} ${ui.stack}`}>
            <h2 className={styles.sectionTitle} id="quotas">
              Quotas
            </h2>
            <dl className={styles.definitionList}>
              <dt>Pago até</dt>
              <dd>{fees.paidThrough ? formatMonth(fees.paidThrough) : "Sem pagamentos"}</dd>
              {fees.lastPaidMonth && fees.lastPaidMonth !== fees.paidThrough && (
                <>
                  <dt>Último mês pago</dt>
                  <dd>
                    {formatMonth(fees.lastPaidMonth)}{" "}
                    <span className={ui.muted}>(há meses por pagar antes deste)</span>
                  </dd>
                </>
              )}
            </dl>
            {canEdit && (
              <>
                <h3 className={styles.sectionTitle}>Registar pagamento</h3>
                <PaymentForm
                  key={suggestedFirstMonth}
                  memberId={member.id}
                  suggestedFirstMonth={suggestedFirstMonth}
                  today={today()}
                  monthlyFee={monthlyFee}
                  methods={methods}
                />
              </>
            )}
          </section>

          <section aria-labelledby="pagamentos" className={ui.stack}>
            <h2 className={styles.sectionTitle} id="pagamentos">
              Pagamentos
            </h2>
            <PaymentsTable payments={payments} canEdit={canEdit} />
          </section>
        </div>

        <div className={ui.stack}>
          <section aria-labelledby="dados" className={`${ui.card} ${ui.stack}`}>
            <h2 className={styles.sectionTitle} id="dados">
              Dados do sócio
            </h2>
            {canEdit ? (
              <MemberForm member={member} />
            ) : (
              <dl className={styles.definitionList}>
                <dt>Email</dt>
                <dd>{member.email ?? "—"}</dd>
                <dt>Telemóvel</dt>
                <dd>{member.phone ?? "—"}</dd>
                <dt>Entrada</dt>
                <dd>{member.joined_on ? formatDate(member.joined_on) : "—"}</dd>
                <dt>Estado</dt>
                <dd>{MEMBER_STATUS_LABELS[member.status]}</dd>
                {member.left_on && (
                  <>
                    <dt>Saída</dt>
                    <dd>{formatDate(member.left_on)}</dd>
                  </>
                )}
                <dt>Observações</dt>
                <dd>{member.notes ?? "—"}</dd>
              </dl>
            )}
          </section>

          <section aria-labelledby="historico" className={`${ui.card} ${ui.stack}`}>
            <h2 className={styles.sectionTitle} id="historico">
              Histórico de alterações
            </h2>
            {history.length === 0 ? (
              <p className={ui.muted}>Sem alterações registadas.</p>
            ) : (
              <ol className={ui.stack} role="list">
                {history.map((entry) => (
                  <li key={entry.id}>
                    <p>{describeAuditEntry(entry)}</p>
                    <p className={ui.hint}>
                      {formatDate(entry.occurred_at)} · {entry.actorEmail}
                    </p>
                    <ChangeList changes={describeChanges(entry)} />
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function PaymentsTable({ payments, canEdit }: { payments: PaymentWithMonths[]; canEdit: boolean }) {
  if (payments.length === 0) return <p className={ui.muted}>Ainda não há pagamentos.</p>;

  return (
    <div className={ui.tableWrap}>
      <table className={ui.table}>
        <thead>
          <tr>
            <th scope="col">Pago a</th>
            <th scope="col">Meses</th>
            <th scope="col" className={styles.number}>
              Valor
            </th>
            <th scope="col">Forma</th>
            {canEdit && (
              <th scope="col">
                <span className="visually-hidden">Ações</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td>{formatDate(payment.paidOn)}</td>
              <td>
                {describeMonths(payment.months)}
                {payment.notes && <p className={ui.hint}>{payment.notes}</p>}
              </td>
              <td className={styles.number}>{formatEuro(payment.total)}</td>
              <td>{payment.method}</td>
              {canEdit && (
                <td>
                  <form action={deletePayment}>
                    <input type="hidden" name="payment_id" value={payment.id} />
                    <SubmitButton
                      variant="danger"
                      small
                      pendingLabel="A apagar…"
                      confirmMessage={`Apagar o pagamento de ${formatDate(payment.paidOn)}? Os meses voltam a ficar por pagar.`}
                    >
                      Apagar
                      <span className="visually-hidden">
                        {" "}
                        pagamento de {formatDate(payment.paidOn)}
                      </span>
                    </SubmitButton>
                  </form>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChangeList({ changes }: { changes: string[] }) {
  if (changes.length === 0) return null;
  return (
    <ul className={styles.changes}>
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}
