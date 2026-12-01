import ui from "@/components/ui/ui.module.css";

/** Placeholder while a backoffice page loads its data. */
export function PageLoading() {
  return (
    <p className={ui.muted} role="status">
      A carregar…
    </p>
  );
}
