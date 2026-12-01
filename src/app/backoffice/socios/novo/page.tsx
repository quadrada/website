import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import ui from "@/components/ui/ui.module.css";
import { requireEditor } from "@/lib/auth/staff";

import { MemberForm } from "../../_components/MemberForm";
import { PageLoading } from "../../_components/PageLoading";
import styles from "../../backoffice.module.css";

export const metadata: Metadata = { title: "Adicionar sócio" };

export default function NewMemberPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewMemberPageContent />
    </Suspense>
  );
}

async function NewMemberPageContent() {
  await requireEditor();
  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <Link href="/backoffice/socios">← Sócios</Link>
          <h1 className={styles.title}>Adicionar sócio</h1>
        </div>
      </div>
      <div className={ui.card}>
        <MemberForm />
      </div>
    </>
  );
}
