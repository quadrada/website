import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { canEditRecords } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/staff";
import { MEMBER_STATUS_LABELS, isMemberStatus, listMembers } from "@/lib/backoffice/queries";
import { formatMonth } from "@/lib/months";

import { FeeBadge } from "../_components/FeeBadge";
import { PageLoading } from "../_components/PageLoading";
import styles from "../backoffice.module.css";

export const metadata: Metadata = { title: "Sócios" };

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function MembersPage(props: PageProps<"/backoffice/socios">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MembersPageContent {...props} />
    </Suspense>
  );
}

async function MembersPageContent({ searchParams }: PageProps<"/backoffice/socios">) {
  const params = await searchParams;
  const search = firstValue(params.q);
  const statusParam = firstValue(params.estado) || "ativo";
  const status = isMemberStatus(statusParam) ? statusParam : undefined;
  const onlyBehind = firstValue(params.quotas) === "atraso";

  const [user, members] = await Promise.all([requireStaff(), listMembers({ search, status })]);
  // With a single status selected the column would repeat the same word on every row.
  const showStatus = !status;
  const shown = onlyBehind
    ? members.filter((member) => member.monthsBehind === null || member.monthsBehind > 0)
    : members;

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Sócios</h1>
          <p className={styles.subtitle}>
            {shown.length} {shown.length === 1 ? "sócio" : "sócios"}
          </p>
        </div>
        {canEditRecords(user.roles) && (
          <Link className={ui.button} href="/backoffice/socios/novo">
            Adicionar sócio
          </Link>
        )}
      </div>

      <form className={`${ui.card} ${styles.filters}`} role="search">
        <div className={ui.field}>
          <label className={ui.label} htmlFor="q">
            Procurar
          </label>
          <input
            className={ui.input}
            id="q"
            name="q"
            type="search"
            defaultValue={search}
            placeholder="Nome, alcunha ou email"
          />
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="estado">
            Estado
          </label>
          <select className={ui.input} id="estado" name="estado" defaultValue={statusParam}>
            {Object.entries(MEMBER_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="todos">Todos</option>
          </select>
        </div>
        {onlyBehind && <input type="hidden" name="quotas" value="atraso" />}
        <button className={ui.buttonSecondary} type="submit">
          Filtrar
        </button>
      </form>

      {onlyBehind && (
        <p className={ui.notice}>
          A mostrar só quem tem quotas em atraso.{" "}
          <Link href={`/backoffice/socios?estado=${statusParam}`}>Mostrar todos</Link>
        </p>
      )}

      {shown.length === 0 ? (
        <p className={ui.muted}>Nenhum sócio encontrado.</p>
      ) : (
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th scope="col">Nome</th>
                {showStatus && <th scope="col">Estado</th>}
                <th scope="col">Pago até</th>
                <th scope="col">Quotas</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((member) => (
                <tr key={member.id}>
                  <td>
                    <Link href={`/backoffice/socios/${member.id}`}>{member.full_name}</Link>
                    {member.nickname && <span className={ui.muted}> ({member.nickname})</span>}
                  </td>
                  {showStatus && <td>{MEMBER_STATUS_LABELS[member.status]}</td>}
                  <td>{member.paidThrough ? formatMonth(member.paidThrough) : "—"}</td>
                  <td>
                    <FeeBadge fees={member} memberStatus={member.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
