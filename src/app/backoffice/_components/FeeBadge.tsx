import ui from "@/components/ui/ui.module.css";
import type { FeeStatus, MemberStatus } from "@/lib/backoffice/queries";

type FeeBadgeProps = { fees: FeeStatus; memberStatus: MemberStatus };

export function FeeBadge({ fees, memberStatus }: FeeBadgeProps) {
  if (memberStatus === "saiu") return <span className={ui.badge}>—</span>;
  if (fees.monthsBehind === null) return <span className={ui.badgeLate}>Sem pagamentos</span>;
  if (fees.monthsBehind === 0) return <span className={ui.badgeOk}>Em dia</span>;
  return (
    <span className={ui.badgeLate}>
      {fees.monthsBehind} {fees.monthsBehind === 1 ? "mês" : "meses"} em atraso
    </span>
  );
}
