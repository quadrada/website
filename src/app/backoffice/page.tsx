import Link from "next/link";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { getOverview } from "@/lib/backoffice/queries";
import { formatDate, formatEuro } from "@/lib/months";

import { PageLoading } from "./_components/PageLoading";
import styles from "./backoffice.module.css";

const NOTICES: Record<string, string> = {
  "so-consulta":
    "O teu papel só permite consultar. Pede a um administrador se precisares de alterar dados.",
  "so-admin": "Essa página é só para administradores.",
};

export default function OverviewPage(props: PageProps<"/backoffice">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <OverviewPageContent {...props} />
    </Suspense>
  );
}

async function OverviewPageContent({ searchParams }: PageProps<"/backoffice">) {
  const [{ motivo }, overview] = await Promise.all([searchParams, getOverview()]);
  const notice = typeof motivo === "string" ? NOTICES[motivo] : undefined;

  return (
    <>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>Início</h1>
      </div>

      {notice && (
        <p className={ui.notice} role="status">
          {notice}
        </p>
      )}

      <section aria-labelledby="resumo" className={ui.stack}>
        <h2 className={styles.sectionTitle} id="resumo">
          Resumo
        </h2>
        <ul className={styles.stats} role="list">
          <li className={`${ui.card} ${styles.stat}`}>
            <span className={styles.statValue}>{overview.activeCount}</span>
            <span className={styles.statLabel}>Sócios ativos</span>
          </li>
          <li className={`${ui.card} ${styles.stat}`}>
            <span className={styles.statValue}>{overview.upToDateCount}</span>
            <span className={styles.statLabel}>Com as quotas em dia</span>
          </li>
          <li className={`${ui.card} ${styles.stat}`}>
            <span className={styles.statValue}>{overview.behindCount}</span>
            <span className={styles.statLabel}>
              <Link href="/backoffice/socios?quotas=atraso">Em atraso ou sem pagamentos</Link>
            </span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="recentes" className={ui.stack}>
        <h2 className={styles.sectionTitle} id="recentes">
          Últimos pagamentos registados
        </h2>
        {overview.recentPayments.length === 0 ? (
          <p className={ui.muted}>Ainda não há pagamentos registados.</p>
        ) : (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th scope="col">Sócio</th>
                  <th scope="col">Pago a</th>
                  <th scope="col">Meses</th>
                  <th scope="col" className={styles.number}>
                    Valor
                  </th>
                  <th scope="col">Forma</th>
                </tr>
              </thead>
              <tbody>
                {overview.recentPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <Link href={`/backoffice/socios/${payment.memberId}`}>
                        {payment.memberName}
                      </Link>
                    </td>
                    <td>{formatDate(payment.paidOn)}</td>
                    <td>{payment.monthCount}</td>
                    <td className={styles.number}>{formatEuro(payment.total)}</td>
                    <td>{payment.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
