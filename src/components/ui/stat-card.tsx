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
    <div className="fg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-secondary">{title}</p>
        <div className="rounded-lg bg-[#22364C] p-2">
          <Icon size={18} className="text-[#2DD4BF]" />
        </div>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-primary">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted">{subtitle}</p>
    </div>
  );
}
