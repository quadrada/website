import Link from "next/link";

import { SiteFooter } from "@/components/site-footer/SiteFooter";
import { SiteHeader } from "@/components/site-header/SiteHeader";

import styles from "./(site)/page.module.css";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className={styles.hero}>
        <div className={`container ${styles.content}`}>
          <h1 className={styles.title}>Página não encontrada</h1>
          <p className={styles.lead}>A página que procuras não existe ou foi movida.</p>
          <Link href="/">Voltar à página inicial</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
