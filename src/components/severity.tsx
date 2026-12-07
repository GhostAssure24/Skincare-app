import { InfoIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import type { ConflictSeverity } from "@/lib/ingredients-data";
import { SEVERITY_LABELS } from "@/lib/inci-parser";
import { cx } from "./ui";

/** Couleur sémantique toujours doublée d'une icône et d'un texte (jamais la couleur seule). */
export const severityStyles: Record<ConflictSeverity, { box: string; text: string }> = {
  HIGH: { box: "bg-danger-soft border-danger/30", text: "text-danger" },
  MODERATE: { box: "bg-warning-soft border-warning/30", text: "text-warning" },
  LOW: { box: "bg-surface-2 border-border", text: "text-muted" },
};

export function SeverityIcon({ severity, size = 20 }: { severity: ConflictSeverity; size?: number }) {
  const Icon = severity === "HIGH" ? WarningCircleIcon : severity === "MODERATE" ? WarningIcon : InfoIcon;
  return <Icon size={size} weight="fill" className={severityStyles[severity].text} aria-hidden />;
}

export function SeverityLabel({ severity }: { severity: ConflictSeverity }) {
  return (
    <span className={cx("text-xs font-semibold", severityStyles[severity].text)}>{SEVERITY_LABELS[severity]}</span>
  );
}
