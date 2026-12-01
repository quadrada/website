import type { Metadata } from "next";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { signOut } from "@/lib/auth/actions";

import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <main className={styles.main}>
      <div className={`container ${styles.inner}`}>
        <div className={`${ui.card} ${ui.stack}`}>
          <div>
            <h1 className={styles.title}>Entrar</h1>
            <p className={ui.muted}>
              Acesso reservado à direção e à secretaria. A área de sócio estará disponível
              brevemente.
            </p>
          </div>
          <Suspense>
            <NoAccessNotice searchParams={searchParams} />
          </Suspense>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}

async function NoAccessNotice({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { motivo } = await searchParams;
  if (motivo !== "sem-acesso") return null;

  return (
    <div className={`${ui.notice} ${ui.stack}`} role="status">
      <p>A tua conta não tem acesso ao backoffice. Se achas que é um erro, fala com a direção.</p>
      <form action={signOut}>
        <button className={ui.linkButton} type="submit">
          Sair desta conta
        </button>
      </form>
    </div>
  );
}
