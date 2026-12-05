"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Search, ShieldCheck, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";
import { demoAuditEvents, type DemoAuditEvent } from "@/data/mock/audit-logs";
import { formatUserDate } from "@/lib/format";
import { useAccessibleDialog } from "@/lib/use-accessible-dialog";

type SortField = "timestamp" | "user" | "action" | "module";

export function AuditLogsPage() {
  const { settings } = useUserPreferences();
  const [query, setQuery] = useState("");
  const [user, setUser] = useState("All users");
  const [module, setModule] = useState("All modules");
  const [action, setAction] = useState("All actions");
  const [category, setCategory] = useState("All categories");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortField>("timestamp");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DemoAuditEvent | null>(null);
  const detailDialogRef = useAccessibleDialog<HTMLElement>(Boolean(selected), () => setSelected(null));
  const pageSize = Number(settings.preferences.pageSize) || 10;
  const users = [...new Set(demoAuditEvents.map((event) => event.user))];
  const modules = [...new Set(demoAuditEvents.map((event) => event.module))];
  const actions = [...new Set(demoAuditEvents.map((event) => event.action))];
  const categories = [...new Set(demoAuditEvents.map((event) => event.category))];

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return demoAuditEvents.filter((event) => {
      const matchesText = !term || `${event.id} ${event.user} ${event.action} ${event.module} ${event.relatedEntity} ${event.category}`.toLowerCase().includes(term);
      const day = event.timestamp.slice(0, 10);
      return matchesText && (user === "All users" || event.user === user) && (module === "All modules" || event.module === module) && (action === "All actions" || event.action === action) && (category === "All categories" || event.category === category) && (!from || day >= from) && (!to || day <= to);
    }).sort((a, b) => {
      const comparison = a[sort].localeCompare(b[sort]);
      return (direction === "desc" ? -1 : 1) * comparison;
    });
  }, [action, category, direction, from, module, query, sort, to, user]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((Math.min(page, pageCount) - 1) * pageSize, Math.min(page, pageCount) * pageSize);
  const resetPage = () => setPage(1);

  const exportCsv = () => {
    const headings = ["Event ID", "User", "Action", "Module", "Related entity", "Timestamp", "Event category", "Details"];
    const rows = filtered.map((event) => [event.id, event.user, event.action, event.module, event.relatedEntity, event.timestamp, event.category, event.details]);
    const csv = [headings, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fingraph-demo-audit-logs.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectValue = (label: string, value: string, values: string[], onChange: (value: string) => void, allLabel: string) => (
    <label className="min-w-0"><span className="sr-only">Filter by {label.toLowerCase()}</span><select value={value} onChange={(event) => { onChange(event.target.value); resetPage(); }} className="fg-select h-9 w-full px-2 text-[10px]"><option>{allLabel}</option>{values.map((item) => <option key={item}>{item}</option>)}</select></label>
  );

  return (
    <main className="mx-auto max-w-[1450px] space-y-5 fg-page-padding">
      <PageHeader title="Audit Logs" subtitle="Illustrative activity history for the synthetic FinGraph demo workspace." action={<button type="button" onClick={exportCsv} className="fg-button fg-button-secondary"><Download size={14} />Export CSV</button>} />
      <div role="note" className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.035] p-3"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-amber-200" /><p className="text-[10px] leading-5 text-secondary">These are illustrative demo events derived from synthetic examples. They are not tamper-proof security audit records and must not be used as an authoritative activity history.</p></div>
      <section className="overflow-hidden rounded-xl border border-border bg-background/40">
        <div className="grid gap-2 border-b border-border bg-background/20 p-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative"><span className="sr-only">Search audit events</span><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => { setQuery(event.target.value); resetPage(); }} placeholder="Search ID, entity, action…" className="fg-input h-9 w-full pl-8 pr-3 text-[10px]" /></label>
          {selectValue("user", user, users, setUser, "All users")}
          {selectValue("module", module, modules, setModule, "All modules")}
          {selectValue("action", action, actions, setAction, "All actions")}
          {selectValue("category", category, categories, setCategory, "All categories")}
          <label><span className="sr-only">Start date</span><input type="date" aria-label="Start date" value={from} onChange={(event) => { setFrom(event.target.value); resetPage(); }} className="fg-input h-9 w-full px-2 text-[10px]" /></label>
          <label><span className="sr-only">End date</span><input type="date" aria-label="End date" value={to} onChange={(event) => { setTo(event.target.value); resetPage(); }} className="fg-input h-9 w-full px-2 text-[10px]" /></label>
          <div className="flex gap-2"><select aria-label="Sort events" value={sort} onChange={(event) => setSort(event.target.value as SortField)} className="fg-select h-9 min-w-0 flex-1 px-2 text-[10px]"><option value="timestamp">Sort: timestamp</option><option value="user">Sort: user</option><option value="action">Sort: action</option><option value="module">Sort: module</option></select><button type="button" onClick={() => setDirection((value) => value === "desc" ? "asc" : "desc")} className="fg-button fg-button-secondary fg-button-sm" aria-label={`Sort ${direction === "desc" ? "ascending" : "descending"}`}>{direction === "desc" ? "Newest" : "Oldest"}</button></div>
        </div>
        <div className="overflow-x-auto"><table className="fg-table min-w-[920px] text-left"><thead className="fg-table-header"><tr>{["Event ID", "User", "Action", "Module", "Related entity", "Timestamp", "Category", ""].map((heading) => <th key={heading || "details"} className="whitespace-nowrap px-3 py-3 text-[8px] font-semibold uppercase tracking-wide">{heading}</th>)}</tr></thead><tbody>{visible.map((event) => <tr key={event.id} className="fg-table-row"><td className="px-3 py-3 font-mono text-[9px] font-semibold text-teal-300">{event.id}</td><td className="px-3 py-3 text-[9px] text-primary">{event.user}</td><td className="px-3 py-3 text-[9px] text-primary">{event.action}</td><td className="px-3 py-3 text-[9px] text-secondary">{event.module}</td><td className="px-3 py-3 font-mono text-[9px] text-secondary">{event.relatedEntity}</td><td className="whitespace-nowrap px-3 py-3 text-[9px] text-secondary">{formatUserDate(event.timestamp, true)}</td><td className="px-3 py-3"><span className="rounded-full border border-border px-2 py-1 text-[8px] text-secondary">{event.category}</span></td><td className="px-3 py-3"><button type="button" onClick={() => setSelected(event)} aria-label={`View ${event.id} details`} className="fg-button fg-button-secondary fg-button-sm"><Eye size={11} />Details</button></td></tr>)}</tbody></table>
          {!visible.length && <p className="p-10 text-center text-xs text-secondary">No demo events match the current filters.</p>}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3"><p className="text-[9px] text-secondary">Showing {filtered.length ? (Math.min(page, pageCount) - 1) * pageSize + 1 : 0}–{Math.min(Math.min(page, pageCount) * pageSize, filtered.length)} of {filtered.length} demo events</p><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="fg-icon-button h-8 w-8"><ChevronLeft size={14} /></button><span className="text-[9px] text-secondary">Page {Math.min(page, pageCount)} of {pageCount}</span><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="fg-icon-button h-8 w-8"><ChevronRight size={14} /></button></div></div>
      </section>
      {selected && <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><aside ref={detailDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="audit-detail-title" className="h-full w-full max-w-lg overflow-y-auto border-l border-border bg-background p-5 shadow-2xl"><div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-widest text-teal-300">Illustrative demo event</p><h2 id="audit-detail-title" className="mt-1 text-lg font-semibold text-primary">{selected.action}</h2><p className="mt-1 font-mono text-[10px] text-secondary">{selected.id}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close event details" className="fg-icon-button"><X size={16} /></button></div><dl className="mt-6 space-y-3">{[["User", selected.user], ["Module", selected.module], ["Related entity", selected.relatedEntity], ["Timestamp", formatUserDate(selected.timestamp, true)], ["Event category", selected.category]].map(([label, value]) => <div key={label} className="rounded-lg border border-border bg-card/45 p-3"><dt className="text-[8px] font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 text-[10px] text-primary">{value}</dd></div>)}</dl><section className="mt-4 rounded-lg border border-border bg-card/45 p-3"><h3 className="text-[9px] font-semibold text-primary">Event details</h3><p className="mt-2 text-[10px] leading-5 text-secondary">{selected.details}</p></section><p className="mt-4 text-[9px] leading-4 text-muted">Demo records are illustrative and can be edited in a future backend workflow. These entries are not security attestations.</p></aside></div>}
    </main>
  );
}
