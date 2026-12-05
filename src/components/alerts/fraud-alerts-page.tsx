"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownWideNarrow, ArrowUpWideNarrow, ChevronLeft, ChevronRight, Search, ShieldAlert } from "lucide-react";
import { AlertDetailsDrawer } from "@/components/alerts/alert-details-drawer";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { StatCard } from "@/components/ui/stat-card";
import { alertCategories, alertRiskLevels, managedAlertStatuses, type AlertCategory, type FraudAlertRecord, type ManagedAlertStatus } from "@/data/mock/fraud-alerts";
import type { CaseRecord, RiskLevel } from "@/types/domain";
import { formatNumber } from "@/lib/format";
import { formatUserDate } from "@/lib/format";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";

const statuses: ManagedAlertStatus[] = managedAlertStatuses;
const riskRank: Record<RiskLevel, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };
type SortKey = "id" | "category" | "wallet" | "risk" | "detectedAt" | "latestUpdatedAt" | "assignedInvestigator" | "status";

function statusStyle(status: ManagedAlertStatus) {
  if (status === "Under Review" || status === "Assigned") return "border-sky-400/20 bg-sky-400/[0.07] text-sky-200";
  if (status === "Escalated") return "border-critical/25 bg-critical/10 text-red-200";
  if (status === "Resolved") return "border-teal-400/20 bg-teal-400/[0.07] text-teal-200";
  if (status === "Dismissed") return "border-slate-400/20 bg-slate-400/[0.06] text-slate-300";
  return "border-amber-400/20 bg-amber-400/[0.06] text-amber-200";
}

function StatusBadge({ status }: { status: ManagedAlertStatus }) {
  return <span className={"inline-flex rounded-full border px-2 py-1 text-[9px] font-medium " + statusStyle(status)}>{status}</span>;
}

export function FraudAlertsPage({
  alerts,
  cases,
  selectedAlertId,
  onClearSelectedAlert,
  onUpdateAlert,
  onCreateCase,
  onOpenWallet,
  onOpenNetwork,
  onOpenInvestigation,
  onOpenTransaction,
}: {
  alerts: FraudAlertRecord[];
  cases: CaseRecord[];
  selectedAlertId: string | null;
  onClearSelectedAlert: () => void;
  onUpdateAlert: (alertId: string, changes: Partial<FraudAlertRecord>) => void;
  onCreateCase: (record: CaseRecord) => void;
  onOpenWallet: (walletId: string) => void;
  onOpenNetwork: (walletId: string) => void;
  onOpenInvestigation: (caseId: string) => void;
  onOpenTransaction: (transactionId: string) => void;
}) {
  const { settings, setSettings } = useUserPreferences();
  const pageSize = Number(settings.preferences.pageSize) || 10;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<AlertCategory | "All categories">("All categories");
  const [risk, setRisk] = useState<RiskLevel | "All priorities">("All priorities");
  const [status, setStatus] = useState<ManagedAlertStatus | "All statuses">("All statuses");
  const [sortKey, setSortKey] = useState<SortKey>("detectedAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [drawerAlertId, setDrawerAlertId] = useState<string | null>(selectedAlertId);

  const filteredAlerts = useMemo(() => {
    const term = query.trim().toLowerCase();
    return alerts.filter((alert) =>
      (!term || alert.id.toLowerCase().includes(term) || alert.wallet.toLowerCase().includes(term)) &&
      (category === "All categories" || alert.category === category) &&
      (risk === "All priorities" || alert.risk === risk) &&
      (status === "All statuses" || alert.status === status),
    ).sort((a, b) => {
      let order = 0;
      if (sortKey === "risk") order = riskRank[a.risk] - riskRank[b.risk];
      else if (sortKey === "detectedAt") order = a.detectedAt.localeCompare(b.detectedAt);
      else if (sortKey === "latestUpdatedAt") order = (a.latestUpdatedAt ?? a.detectedAt).localeCompare(b.latestUpdatedAt ?? b.detectedAt);
      else order = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return order * (sortDirection === "asc" ? 1 : -1);
    });
  }, [alerts, category, query, risk, sortDirection, sortKey, status]);

  const pageCount = Math.max(1, Math.ceil(filteredAlerts.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageAlerts = filteredAlerts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectedAlert = alerts.find((alert) => alert.id === drawerAlertId) ?? null;
  const openCount = alerts.filter((alert) => alert.status === "New" || alert.status === "Assigned").length;
  const reviewingCount = alerts.filter((alert) => alert.status === "Under Review" || alert.status === "Escalated").length;
  const elevatedCount = alerts.filter((alert) => alert.risk === "High" || alert.risk === "Critical").length;
  const hasFilters = Boolean(query || category !== "All categories" || risk !== "All priorities" || status !== "All statuses");

  const clearFilters = () => {
    setQuery("");
    setCategory("All categories");
    setRisk("All priorities");
    setStatus("All statuses");
    setPage(1);
  };

  const updateSort = (key: SortKey) => {
    setSortDirection((direction) => sortKey === key && direction === "desc" ? "asc" : "desc");
    setSortKey(key);
    setPage(1);
  };

  const openDrawer = (alertId: string) => setDrawerAlertId(alertId);
  const closeDrawer = () => {
    setDrawerAlertId(null);
    if (selectedAlertId) onClearSelectedAlert();
  };

  return <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
    <PageHeader
      eyebrow={<><ShieldAlert size={13} className="text-accent" /><span>Monitoring /</span><span className="text-accent">Fraud Alerts</span></>}
      title="Fraud Alerts"
      subtitle="Review synthetic alert records, manage assignments, and document investigator decisions."
      action={<span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-3 py-1.5 text-[9px] font-medium text-amber-200"><span className="size-1.5 rounded-full bg-amber-300" />Synthetic review queue</span>}
    />

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard title="Total alert records" value={formatNumber(alerts.length)} subtitle="Synthetic demo records" icon={ShieldAlert} />
      <StatCard title="New / assigned" value={formatNumber(openCount)} subtitle="Awaiting or assigned for review" icon={AlertTriangle} />
      <StatCard title="In review / escalated" value={formatNumber(reviewingCount)} subtitle="Active local review workflow" icon={ArrowDownWideNarrow} />
      <StatCard title="High / critical priority" value={formatNumber(elevatedCount)} subtitle="Illustrative labels for triage" icon={AlertTriangle} />
    </div>

    <section className="overflow-hidden rounded-xl border border-border bg-secondary/55">
      <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.3fr)_minmax(180px,1fr)_150px_150px_auto]">
        <div><label htmlFor="alert-search" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Search alert or wallet ID</label><div className="relative"><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input id="alert-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="fg-input pl-9 text-xs" placeholder="ALT-2048 or WAL-1024" /></div></div>
        <div><label htmlFor="alert-category-filter" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Category</label><select id="alert-category-filter" value={category} onChange={(event) => { setCategory(event.target.value as AlertCategory | "All categories"); setPage(1); }} className="fg-select text-xs"><option>All categories</option>{alertCategories.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div><label htmlFor="alert-risk-filter" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Risk priority</label><select id="alert-risk-filter" value={risk} onChange={(event) => { setRisk(event.target.value as RiskLevel | "All priorities"); setPage(1); }} className="fg-select text-xs"><option>All priorities</option>{alertRiskLevels.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div><label htmlFor="alert-status-filter" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Status</label><select id="alert-status-filter" value={status} onChange={(event) => { setStatus(event.target.value as ManagedAlertStatus | "All statuses"); setPage(1); }} className="fg-select text-xs"><option>All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="flex items-end"><button type="button" disabled={!hasFilters} onClick={clearFilters} className="fg-button fg-button-secondary w-full text-xs disabled:cursor-not-allowed disabled:opacity-45">Clear filters</button></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border bg-background/25 px-4 py-2.5">
        <p aria-live="polite" className="text-[9px] text-secondary">{filteredAlerts.length} matching alerts · all records are synthetic and require human review</p>
        <div className="flex items-center gap-2 text-[9px] text-secondary"><label htmlFor="alert-page-size">Rows</label><select id="alert-page-size" value={pageSize} onChange={(event) => { setSettings((current) => ({ ...current, preferences: { ...current.preferences, pageSize: event.target.value } })); setPage(1); }} className="fg-select h-8 min-h-8 w-16 px-2 py-1 text-[9px]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></div>
      </div>

      <div className="hidden overflow-x-auto xl:block">
        <table className="fg-table min-w-[1160px] text-xs">
          <thead className="fg-table-header"><tr>
            {[
              { key: "id", label: "Alert ID" },
              { key: "category", label: "Alert category" },
              { key: "wallet", label: "Related wallet" },
              { key: "risk", label: "Priority" },
              { key: "detectedAt", label: "Detection date" },
              { key: "latestUpdatedAt", label: "Latest update" },
              { key: "assignedInvestigator", label: "Assigned investigator" },
              { key: "status", label: "Status" },
            ].map((column) => <th key={column.key} className="px-4 py-3 text-left text-[9px] font-semibold uppercase tracking-wider"><button type="button" onClick={() => updateSort(column.key as SortKey)} aria-label={"Sort by " + column.label} className="inline-flex items-center gap-1 hover:text-primary">{column.label}{sortKey === column.key && (sortDirection === "desc" ? <ArrowDownWideNarrow size={11} /> : <ArrowUpWideNarrow size={11} />)}</button></th>)}
          </tr></thead>
          <tbody>{pageAlerts.map((alert) => <tr key={alert.id} className="fg-table-row transition-colors hover:bg-white/[0.025]">
            <td className="px-4 py-3"><button type="button" onClick={() => openDrawer(alert.id)} className="font-mono text-[10px] font-semibold text-accent hover:underline">{alert.id}</button></td>
            <td className="px-4 py-3 text-[10px] text-primary">{alert.category}</td>
            <td className="px-4 py-3"><button type="button" onClick={() => onOpenWallet(alert.wallet)} className="font-mono text-[10px] text-secondary hover:text-accent hover:underline">{alert.wallet}</button></td>
            <td className="px-4 py-3"><RiskBadge risk={alert.risk} /></td>
            <td className="px-4 py-3 font-mono text-[9px] text-secondary">{formatUserDate(alert.detectedAt, true)}</td>
            <td className="px-4 py-3 font-mono text-[9px] text-secondary">{formatUserDate(alert.latestUpdatedAt ?? alert.detectedAt, true)}</td>
            <td className="px-4 py-3 text-[10px] text-secondary">{alert.assignedInvestigator}</td>
            <td className="px-4 py-3"><StatusBadge status={alert.status} /></td>
          </tr>)}
          {!pageAlerts.length && <tr><td colSpan={8} className="px-4 py-12"><div className="mx-auto max-w-sm text-center"><p className="text-xs font-semibold text-primary">{hasFilters ? "No alerts match these filters" : "No alert records"}</p><p className="mt-1 text-[10px] leading-4 text-secondary">{hasFilters ? "Try another alert ID, wallet ID, category, priority, or status." : "Synthetic alert examples will appear here."}</p>{hasFilters && <button type="button" onClick={clearFilters} className="mt-3 text-[10px] font-semibold text-accent hover:underline">Clear filters</button>}</div></td></tr>}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-border xl:hidden">
        {pageAlerts.map((alert) => <article key={alert.id} className="space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><button type="button" onClick={() => openDrawer(alert.id)} className="font-mono text-[10px] font-semibold text-accent hover:underline">{alert.id}</button><p className="mt-1 text-[11px] font-medium text-primary">{alert.category}</p></div><RiskBadge risk={alert.risk} /></div>
          <div className="grid grid-cols-2 gap-2 text-[9px]"><span className="text-muted">Wallet</span><button type="button" onClick={() => onOpenWallet(alert.wallet)} className="text-right font-mono text-secondary hover:text-accent">{alert.wallet}</button><span className="text-muted">Detected</span><span className="text-right font-mono text-secondary">{formatUserDate(alert.detectedAt, true)}</span><span className="text-muted">Latest update</span><span className="text-right font-mono text-secondary">{formatUserDate(alert.latestUpdatedAt ?? alert.detectedAt, true)}</span><span className="text-muted">Investigator</span><span className="text-right text-secondary">{alert.assignedInvestigator}</span><span className="text-muted">Status</span><span className="text-right"><StatusBadge status={alert.status} /></span></div>
          <button type="button" onClick={() => openDrawer(alert.id)} className="fg-button fg-button-secondary w-full text-[10px]">Review alert</button>
        </article>)}
        {!pageAlerts.length && <div className="px-4 py-10 text-center"><p className="text-xs font-semibold text-primary">No matching alerts</p><p className="mt-1 text-[10px] text-secondary">Change or clear your filters to continue.</p></div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
        <p className="text-[9px] text-secondary">Page {currentPage} of {pageCount}</p>
        <div className="flex items-center gap-2"><button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page" className="fg-icon-button h-8 w-8 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={14} /></button><button type="button" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} aria-label="Next page" className="fg-icon-button h-8 w-8 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={14} /></button></div>
      </div>
    </section>

    <p className="text-[9px] leading-4 text-muted">Synthetic alert examples support human review only. Risk priority and detection explanations are illustrative labels and do not establish fraud or financial crime.</p>

    {selectedAlert && <AlertDetailsDrawer
      key={selectedAlert.id}
      alert={selectedAlert}
      cases={cases}
      onClose={closeDrawer}
      onUpdate={(changes) => onUpdateAlert(selectedAlert.id, changes)}
      onCreateCase={onCreateCase}
      onOpenWallet={onOpenWallet}
      onOpenNetwork={onOpenNetwork}
      onOpenInvestigation={onOpenInvestigation}
      onOpenTransaction={onOpenTransaction}
      onOpenAlert={openDrawer}
      allAlerts={alerts}
    />}
  </main>;
}
