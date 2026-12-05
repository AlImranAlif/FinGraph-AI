import type { LucideIcon } from "lucide-react";

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
}) {
  return (
    <div className="fg-card flex min-h-[132px] flex-col justify-between p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium leading-4 text-secondary sm:text-xs">{title}</p>
        <div className="shrink-0 rounded-lg border border-accent/15 bg-accent/10 p-2">
          <Icon size={17} aria-hidden="true" className="text-accent" />
        </div>
      </div>
      <p className="mt-4 truncate text-[1.65rem] font-semibold leading-none tracking-[-0.035em] text-primary" title={value}>
        {value}
      </p>
      <p className="mt-1.5 min-h-4 text-[10px] leading-4 text-muted">{subtitle}</p>
    </div>
  );
}
