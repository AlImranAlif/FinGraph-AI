import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:gap-6">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            {eyebrow}
          </div>
        )}
        <h1 className="text-[1.65rem] font-semibold leading-tight tracking-[-0.035em] text-primary sm:text-[1.8rem]">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-secondary">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{action}</div>}
    </div>
  );
}
