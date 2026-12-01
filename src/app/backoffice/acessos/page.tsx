import type { Metadata } from "next";
import { Fragment, Suspense } from "react";

import { SubmitButton } from "@/components/ui/SubmitButton";
import ui from "@/components/ui/ui.module.css";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, STAFF_ROLES } from "@/lib/auth/roles";
import { requireAdmin } from "@/lib/auth/staff";
import { listStaff } from "@/lib/backoffice/queries";

import { revokeRole } from "../actions";
import { StaffForm } from "../_components/StaffForm";
import { PageLoading } from "../_components/PageLoading";
import styles from "../backoffice.module.css";

export const metadata: Metadata = { title: "Acessos" };

export default function AccessPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AccessPageContent />
    </Suspense>
  );
}

async function AccessPageContent() {
  const [user, staff] = await Promise.all([requireAdmin(), listStaff()]);

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Acessos</h1>
          <p className={styles.subtitle}>Quem pode entrar no backoffice e o que pode fazer.</p>
        </div>
      </div>

      <section aria-labelledby="papeis" className={`${ui.card} ${ui.stack}`}>
        <h2 className={styles.sectionTitle} id="papeis">
          Papéis
        </h2>
        <dl className={styles.definitionList}>
          {STAFF_ROLES.map((role) => (
            <Fragment key={role}>
              <dt>{ROLE_LABELS[role]}</dt>
              <dd>{ROLE_DESCRIPTIONS[role]}</dd>
            </Fragment>
          ))}
        </dl>
      </section>

      <section aria-labelledby="dar-acesso" className={`${ui.card} ${ui.stack}`}>
        <h2 className={styles.sectionTitle} id="dar-acesso">
          Dar acesso
        </h2>
        <StaffForm />
      </section>

      <section aria-labelledby="com-acesso" className={ui.stack}>
        <h2 className={styles.sectionTitle} id="com-acesso">
          Com acesso
        </h2>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Papéis</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((account) => (
                <tr key={account.userId}>
                  <td>{account.email}</td>
                  <td>
                    <ul className={ui.stack} role="list">
                      {account.roles.map((role) => {
                        const isOwnAdminRole = account.userId === user.id && role === "admin";
                        return (
                          <li key={role} className={ui.row}>
                            <span>{ROLE_LABELS[role]}</span>
                            {isOwnAdminRole ? (
                              <span className={ui.hint}>(não podes retirar o teu)</span>
                            ) : (
                              <form action={revokeRole}>
                                <input type="hidden" name="user_id" value={account.userId} />
                                <input type="hidden" name="role" value={role} />
                                <SubmitButton
                                  variant="danger"
                                  small
                                  pendingLabel="A retirar…"
                                  confirmMessage={`Retirar o papel ${ROLE_LABELS[role]} a ${account.email}?`}
                                >
                                  Retirar
                                  <span className="visually-hidden">
                                    {" "}
                                    {ROLE_LABELS[role]} a {account.email}
                                  </span>
                                </SubmitButton>
                              </form>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
