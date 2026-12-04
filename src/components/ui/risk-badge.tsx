import type { RiskLevel } from "@/types/domain";
import { formatRiskLabel } from "@/lib/format";

const riskStyles: Record<RiskLevel, string> = {
  Critical: "fg-badge-risk-critical",
  High: "fg-badge-risk-high",
  Medium: "fg-badge-risk-medium",
  Low: "fg-badge-risk-low",
};

export function RiskBadge({
  risk,
  size = "compact",
}: {
  risk: RiskLevel;
  size?: "compact" | "table";
}) {
  const sizeStyles =
    size === "compact"
      ? "rounded-md px-2 py-1 text-[10px] font-semibold"
      : "rounded-full px-2.5 py-1 text-xs font-medium";

  return (
    <span
      className={`fg-badge ${sizeStyles} ${riskStyles[risk]}`}
    >
      {formatRiskLabel(risk)}
    </span>
  );
}
