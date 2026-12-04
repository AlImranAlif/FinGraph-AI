import type { ReactNode } from "react";

export function FilterBar({
  title,
  resultCount,
  onReset,
  resetLabel = "Reset filters",
  children,
}: {
  title: string;
  resultCount: number;
  onReset: () => void;
  resetLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="fg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        <span className="text-xs text-secondary">{resultCount} results</span>
      </div>
      {children}
      <div className="mt-3 flex justify-end">
        <button
          onClick={onReset}
          className="fg-button fg-button-ghost fg-button-sm"
        >
          {resetLabel}
        </button>
      </div>
    </section>
  );
}
