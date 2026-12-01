import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import shield from "@/assets/brand/quadrada-shield.png";
import { signOut } from "@/lib/auth/actions";
import { ROLE_LABELS, isAdmin } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/staff";

import { NavLinks, NavList, type NavLink } from "./_components/NavLinks";
import styles from "./backoffice.module.css";

export const metadata: Metadata = {
  title: { default: "Backoffice", template: "%s · Backoffice" },
  robots: { index: false, follow: false },
};

const STAFF_LINKS: NavLink[] = [
  { href: "/backoffice", label: "Início" },
  { href: "/backoffice/socios", label: "Sócios" },
  { href: "/backoffice/quotas", label: "Quotas" },
  { href: "/backoffice/historico", label: "Histórico" },
];
const ADMIN_LINKS: NavLink[] = [{ href: "/backoffice/acessos", label: "Acessos" }];

export default function BackofficeLayout({ children }: LayoutProps<"/backoffice">) {
  return (
    <>
      <a className={styles.skipLink} href="#conteudo">
        Saltar para o conteúdo
      </a>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link className={styles.brand} href="/backoffice">
            <Image className={styles.brandMark} src={shield} alt="" height={32} />
            <span>
              A Quadrada <span className={styles.brandSuffix}>· Backoffice</span>
            </span>
          </Link>
          <Suspense>
            <AccountMenu />
          </Suspense>
        </div>
        <div className="container">
          <Suspense fallback={<NavList links={STAFF_LINKS} />}>
            <StaffNav />
          </Suspense>
        </div>
      </header>
      <main className={`container ${styles.main}`} id="conteudo">
        {children}
      </main>
    </>
  );
}

async function StaffNav() {
  const user = await requireStaff();
  return <NavLinks links={isAdmin(user.roles) ? [...STAFF_LINKS, ...ADMIN_LINKS] : STAFF_LINKS} />;
}

async function AccountMenu() {
  const user = await requireStaff();
  return (
    <div className={styles.account}>
      <span className={styles.accountText}>
        <span className={styles.accountEmail}>{user.email}</span>
        <span className={styles.accountRoles}>
          {user.roles.map((role) => ROLE_LABELS[role]).join(", ")}
        </span>
      </span>
      <form action={signOut}>
        <button className={styles.signOut} type="submit">
          Sair
        </button>
      </form>
    </div>
  );
}
