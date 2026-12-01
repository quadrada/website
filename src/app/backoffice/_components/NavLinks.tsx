"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "../backoffice.module.css";

export type NavLink = { href: string; label: string };

function isCurrent(pathname: string, href: string): boolean {
  return href === "/backoffice" ? pathname === href : pathname.startsWith(href);
}

/** Navigation without the current-page highlight; safe to prerender (used as loading state). */
export function NavList({ links, pathname }: { links: NavLink[]; pathname?: string }) {
  return (
    <nav aria-label="Backoffice">
      <ul className={styles.nav} role="list">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              className={styles.navLink}
              href={link.href}
              aria-current={pathname && isCurrent(pathname, link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function NavLinks({ links }: { links: NavLink[] }) {
  return <NavList links={links} pathname={usePathname()} />;
}
