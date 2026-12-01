import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { getFeeGrid, listPaymentMethods } from "@/lib/backoffice/queries";
import { currentMonth, formatDate, formatMonthShort } from "@/lib/months";

import { PageLoading } from "../_components/PageLoading";
import styles from "../backoffice.module.css";

export const metadata: Metadata = { title: "Quotas" };

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, index) => index + 1);
const FIRST_YEAR = 2020;

export default function FeesPage(props: PageProps<"/backoffice/quotas">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FeesPageContent {...props} />
    </Suspense>
  );
}

async function FeesPageContent({ searchParams }: PageProps<"/backoffice/quotas">) {
  // The default year depends on today's date, so this must render per request.
  await connection();
  const { ano } = await searchParams;
  const thisYear = Number(currentMonth().slice(0, 4));
  const requested = Number(ano);
  const year =
    Number.isInteger(requested) && requested >= FIRST_YEAR && requested <= thisYear + 2
      ? requested
      : thisYear;

  const [rows, methods] = await Promise.all([getFeeGrid(year), listPaymentMethods()]);
  const years = Array.from({ length: thisYear + 2 - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Quotas de {year}</h1>
          <p className={styles.subtitle}>
            Cada célula mostra a data em que o mês foi pago. Para registar um pagamento, abre a
            ficha do sócio.
          </p>
        </div>
        <form className={ui.row}>
          <label className={ui.label} htmlFor="ano">
            Ano
          </label>
          <select className={`${ui.input} ${ui.inputAuto}`} id="ano" name="ano" defaultValue={year}>
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button className={ui.buttonSecondary} type="submit">
            Ver
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className={ui.muted}>Sem sócios para mostrar.</p>
      ) : (
        <div className={ui.tableWrap}>
          <table className={`${ui.table} ${styles.gridTable}`}>
            <caption className="visually-hidden">
              Quotas pagas em {year}, por sócio e por mês
            </caption>
            <thead>
              <tr>
                <th scope="col">Sócio</th>
                {MONTH_NUMBERS.map((month) => (
                  <th scope="col" key={month} className={styles.gridCell}>
                    {formatMonthShort(month)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.memberId}>
                  <th scope="row">
                    <Link href={`/backoffice/socios/${row.memberId}`}>{row.name}</Link>
                    {row.nickname && <span className={ui.hint}> ({row.nickname})</span>}
                  </th>
                  {MONTH_NUMBERS.map((month) => {
                    const paid = row.months[month];
                    return paid ? (
                      <td key={month} className={styles.gridPaid}>
                        {formatDate(paid.paidOn).slice(0, 5)}
                        <abbr className={styles.gridMethod} title={paid.method}>
                          {paid.methodShort}
                        </abbr>
                      </td>
                    ) : (
                      <td key={month} className={styles.gridCell}>
                        <span aria-hidden="true">·</span>
                        <span className="visually-hidden">por pagar</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dl className={styles.legend} aria-label="Formas de pagamento">
        {methods.map((method) => (
          <div key={method.code}>
            <dt>{method.short_label}</dt>
            <dd>{method.label}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
