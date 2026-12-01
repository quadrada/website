import type { Metadata } from "next";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { describeAuditEntry, describeChanges } from "@/lib/backoffice/audit";
import { listAuditLog } from "@/lib/backoffice/queries";
import { formatDate } from "@/lib/months";

import { PageLoading } from "../_components/PageLoading";
import styles from "../backoffice.module.css";

export const metadata: Metadata = { title: "Histórico" };

const timeFormatter = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTime(timestamp: string): string {
  return `${formatDate(timestamp)} ${timeFormatter.format(new Date(timestamp))}`;
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <HistoryPageContent />
    </Suspense>
  );
}

async function HistoryPageContent() {
  const entries = await listAuditLog();

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Histórico</h1>
          <p className={styles.subtitle}>
            Todas as alterações feitas no backoffice, por quem e quando. Não pode ser editado.
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className={ui.muted}>Ainda não há alterações registadas.</p>
      ) : (
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th scope="col">Quando</th>
                <th scope="col">Quem</th>
                <th scope="col">O quê</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const changes = describeChanges(entry);
                return (
                  <tr key={entry.id}>
                    <td className={styles.number}>{formatDateTime(entry.occurred_at)}</td>
                    <td>{entry.actorEmail}</td>
                    <td>
                      {describeAuditEntry(entry)}
                      {changes.length > 0 && (
                        <ul className={styles.changes}>
                          {changes.map((change) => (
                            <li key={change}>{change}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
