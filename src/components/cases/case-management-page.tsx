"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, ExternalLink, FilePlus2, MessageSquare, Pencil, Search, Wallet, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import type { CaseRecord, CaseStatus, RiskLevel } from "@/types/domain";
import type { FraudAlertRecord } from "@/data/mock/fraud-alerts";
import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import { formatBDT } from "@/lib/format";
import { formatUserDate } from "@/lib/format";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";
import { useAccessibleDialog } from "@/lib/use-accessible-dialog";

const statuses: CaseStatus[] = ["New", "Assigned", "Under Investigation", "Escalated", "Resolved", "Closed"];
const priorities: RiskLevel[] = ["Critical", "High", "Medium", "Low"];
const investigators = ["Demo Investigator", "A. Rahman", "N. Chowdhury", "S. Karim", "M. Hossain", "R. Ahmed"];
type SortKey = "createdAt" | "updatedAt" | "title" | "priority";
const priorityRank: Record<RiskLevel, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };
const prettyDate = (value: string) => formatUserDate(value, true);

type Props = {
  cases: CaseRecord[];
  alerts: FraudAlertRecord[];
  selectedCaseId?: string | null;
  onUpdateCase: (caseId: string, changes: Partial<CaseRecord>, action?: string) => void;
  onCreateFromAlert: (alertId: string) => void;
  onOpenInvestigation: (caseId: string) => void;
  onOpenWallet?: (walletId: string) => void;
  onOpenTransaction?: (transactionId: string) => void;
  onOpenAlert?: (alertId: string) => void;
};

type DemoEvidence = { id: string; reference: string; description: string; category: string; entityType: string; entityId: string; reviewed: boolean };

export function CaseManagementPage({ cases, alerts, selectedCaseId, onUpdateCase, onCreateFromAlert, onOpenInvestigation, onOpenWallet, onOpenTransaction, onOpenAlert }: Props) {
  const { settings, setSettings } = useUserPreferences();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [assigneeFilter, setAssigneeFilter] = useState("All investigators");
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = Number(settings.preferences.pageSize);
  const [selectedId, setSelectedId] = useState<string | null>(selectedCaseId ?? null);
  const [noteDraft, setNoteDraft] = useState("");
  const [alertToCreate, setAlertToCreate] = useState("");
  const [editingOverview, setEditingOverview] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [summaryDraft, setSummaryDraft] = useState("");
  const [confirmation, setConfirmation] = useState<{ title: string; detail: string; confirmLabel: string; run: () => void } | null>(null);
  const [evidenceByCase, setEvidenceByCase] = useState<Record<string, DemoEvidence[]>>({});
  const selectedCase = cases.find((item) => item.id === selectedId);
  const caseDialogRef = useAccessibleDialog<HTMLDivElement>(Boolean(selectedCase), () => setSelectedId(null));
  const confirmationDialogRef = useAccessibleDialog<HTMLDivElement>(Boolean(confirmation), () => setConfirmation(null));
  useEffect(() => { setSelectedId(selectedCaseId ?? null); if (selectedCaseId) setPage(1); }, [selectedCaseId]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("fingraph-investigation-workspace-v1");
      if (saved) setEvidenceByCase((JSON.parse(saved) as { evidence?: Record<string, DemoEvidence[]> }).evidence ?? {});
    } catch { localStorage.removeItem("fingraph-investigation-workspace-v1"); }
  }, []);
  useEffect(() => {
    if (selectedCase) { setTitleDraft(selectedCase.title); setSummaryDraft(selectedCase.summary); }
  }, [selectedCase?.id, selectedCase?.title, selectedCase?.summary]);
  const activeInvestigators = [...new Set([...investigators, ...cases.map((item) => item.assignedTo), ...alerts.map((item) => item.assignedInvestigator)].filter((item) => item && item !== "Unassigned"))].sort();
  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = cases.filter((item) => {
      const alertText = item.relatedAlertIds.map((id) => alerts.find((alert) => alert.id === id)?.title ?? id).join(" ");
      const primaryWallet = item.relatedEntityIds.find((id) => id.startsWith("WAL-")) ?? "";
      const matchesQuery = !query || [item.id, item.title, item.assignedTo, primaryWallet, alertText].join(" ").toLowerCase().includes(query);
      return matchesQuery && (statusFilter === "All statuses" || item.status === statusFilter) && (priorityFilter === "All priorities" || item.priority === priorityFilter) && (assigneeFilter === "All investigators" || item.assignedTo === assigneeFilter);
    });
    return filtered.sort((a, b) => {
      const comparison = sortKey === "priority" ? priorityRank[a.priority] - priorityRank[b.priority] : sortKey === "title" ? a.title.localeCompare(b.title) : a[sortKey].localeCompare(b[sortKey]);
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [cases, alerts, search, statusFilter, priorityFilter, assigneeFilter, sortKey, sortDirection]);
  const pageCount = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const visibleCases = filteredCases.slice((page - 1) * pageSize, page * pageSize);
  const unlinkedAlerts = alerts.filter((alert) => !alert.linkedCaseId);
  const relatedWalletIds = selectedCase ? [...new Set([...selectedCase.relatedEntityIds.filter((id) => id.startsWith("WAL-")), ...selectedCase.relatedAlertIds.map((id) => alerts.find((alert) => alert.id === id)?.wallet).filter((id): id is string => Boolean(id))])] : [];
  const relatedTransactions = transactions.filter((tx) => relatedWalletIds.includes(tx.sender) || relatedWalletIds.includes(tx.receiver)).sort((a, b) => b.time.localeCompare(a.time));
  const caseEvidence = selectedCase ? evidenceByCase[selectedCase.id] ?? [] : [];

  const setField = (changes: Partial<CaseRecord>, action: string) => {
    if (selectedCase) onUpdateCase(selectedCase.id, changes, action);
  };
  const addNote = () => {
    const text = noteDraft.trim(); if (!selectedCase || !text) return;
    const at = new Date().toISOString();
    setField({ notes: [...(selectedCase.notes ?? []), { id: `${Date.now()}`, text, author: "Demo Investigator", at }] }, "Investigator note added");
    setNoteDraft("");
  };
  const linkAlert = (alertId: string, linked: boolean) => {
    if (!selectedCase) return;
    const nextIds = linked ? [...new Set([...selectedCase.relatedAlertIds, alertId])] : selectedCase.relatedAlertIds.filter((id) => id !== alertId);
    const run = () => setField({ relatedAlertIds: nextIds }, linked ? "Alert linked to case" : "Alert unlinked from case");
    if (!linked) setConfirmation({ title: "Unlink this alert?", detail: `${alertId} will be removed from ${selectedCase.id}. The alert record will remain available.`, confirmLabel: "Unlink alert", run });
    else run();
  };
  const requestStatus = (next: CaseStatus) => {
    if (!selectedCase || next === selectedCase.status) return;
    const important = next === "Escalated" || next === "Resolved" || next === "Closed" || selectedCase.status === "Closed";
    const run = () => setField({ status: next }, next === "Closed" ? "Demo case closed" : selectedCase.status === "Closed" ? "Demo case reopened" : "Case status changed");
    if (important) setConfirmation({ title: next === "Closed" ? "Close this demo case?" : selectedCase.status === "Closed" ? "Reopen this demo case?" : `Change status to ${next}?`, detail: next === "Closed" ? "Closing updates this demo case and its linked alert status. You can reopen the case later." : selectedCase.status === "Closed" ? "This reopens the case for investigator review and updates linked records." : `This status change will be recorded in case activity and synchronized with linked alerts.`, confirmLabel: next === "Closed" ? "Close demo case" : selectedCase.status === "Closed" ? "Reopen case" : `Set ${next}`, run });
    else run();
  };
  const requestPriority = (next: RiskLevel) => {
    if (!selectedCase || next === selectedCase.priority) return;
    const run = () => setField({ priority: next }, "Case priority changed");
    if (next === "Critical" || selectedCase.priority === "Critical") setConfirmation({ title: `Change priority to ${next}?`, detail: "This priority change is recorded in the activity history and synchronized with linked alerts.", confirmLabel: `Set ${next}`, run });
    else run();
  };
  const saveOverview = () => {
    if (!selectedCase) return;
    if (titleDraft.trim() !== selectedCase.title || summaryDraft.trim() !== selectedCase.summary) setField({ title: titleDraft.trim() || selectedCase.title, summary: summaryDraft.trim() || selectedCase.summary }, "Case overview edited");
    setEditingOverview(false);
  };

  return <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
    <PageHeader title="Case Management" subtitle="Track assignments, review progress, and related alert records across synthetic investigations." action={<div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor="create-case-from-alert">Select alert to create case</label><select id="create-case-from-alert" value={alertToCreate} onChange={(e) => setAlertToCreate(e.target.value)} className="fg-input h-9 max-w-56 px-2 text-[10px]"><option value="">Choose unlinked alert…</option>{unlinkedAlerts.map((alert) => <option key={alert.id} value={alert.id}>{alert.id} · {alert.title}</option>)}</select><button disabled={!alertToCreate} onClick={() => { onCreateFromAlert(alertToCreate); setAlertToCreate(""); }} className="fg-button fg-button-primary"><FilePlus2 size={14}/>Create from alert</button></div>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total cases", cases.length], ["Active review", cases.filter((item) => !["Resolved", "Closed"].includes(item.status)).length], ["Escalated", cases.filter((item) => item.status === "Escalated").length], ["Unlinked alerts", unlinkedAlerts.length]].map(([label, value]) => <div key={label} className="fg-card px-4 py-3"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-1 text-xl font-semibold text-primary">{value}</p></div>)}</div>
    <section className="fg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="text-sm font-semibold text-primary">Investigation cases</h2><p className="mt-1 text-[10px] text-secondary">{filteredCases.length} matching case{filteredCases.length === 1 ? "" : "s"} · demo records are stored locally</p></div><label className="relative block w-full sm:max-w-xs"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search case, alert, wallet…" className="fg-input h-9 w-full pl-9 pr-3 text-[10px]"/></label></div>
      <div className="grid gap-2 border-b border-border bg-background/20 p-3 sm:grid-cols-2 xl:grid-cols-5"><label><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="fg-input h-9 w-full px-2 text-[10px]"><option>All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label><span className="sr-only">Filter by priority</span><select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }} className="fg-input h-9 w-full px-2 text-[10px]"><option>All priorities</option>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></label><label><span className="sr-only">Filter by investigator</span><select value={assigneeFilter} onChange={(e) => { setAssigneeFilter(e.target.value); setPage(1); }} className="fg-input h-9 w-full px-2 text-[10px]"><option>All investigators</option>{activeInvestigators.map((name) => <option key={name}>{name}</option>)}</select></label><label><span className="sr-only">Sort cases</span><select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className="fg-input h-9 w-full px-2 text-[10px]"><option value="updatedAt">Sort: Last updated</option><option value="createdAt">Sort: Created date</option><option value="priority">Sort: Priority</option><option value="title">Sort: Title</option></select></label><button onClick={() => setSortDirection((value) => value === "asc" ? "desc" : "asc")} className="fg-button fg-button-secondary justify-center text-[10px]">{sortDirection === "desc" ? <ArrowDown size={13}/> : <ArrowUp size={13}/>} {sortDirection === "desc" ? "Newest / highest first" : "Oldest / lowest first"}</button></div>
      <div className="overflow-x-auto"><table className="fg-table min-w-[1120px] text-left"><thead className="fg-table-header"><tr>{["Case ID", "Case title", "Related alerts", "Primary wallet", "Priority", "Assigned investigator", "Status", "Created date", "Last updated", ""].map((label) => <th key={label || "open"} className="whitespace-nowrap px-3 py-3 text-[9px] font-semibold uppercase tracking-wider">{label}</th>)}</tr></thead><tbody>{visibleCases.map((item) => { const walletId = item.relatedEntityIds.find((id) => id.startsWith("WAL-")) ?? "—"; return <tr key={item.id} className="fg-table-row"><td className="px-3 py-3 font-mono text-[10px] font-semibold text-teal-300">{item.id}</td><td className="max-w-56 px-3 py-3"><button onClick={() => setSelectedId(item.id)} className="text-left text-[10px] font-semibold text-primary hover:text-teal-200">{item.title}</button></td><td className="px-3 py-3"><div className="flex max-w-40 flex-wrap gap-1">{item.relatedAlertIds.length ? item.relatedAlertIds.map((id) => <span key={id} className="rounded border border-border px-1.5 py-0.5 font-mono text-[8px] text-secondary">{id}</span>) : <span className="text-[9px] text-muted">None</span>}</div></td><td className="px-3 py-3 font-mono text-[9px] text-secondary">{walletId}</td><td className="px-3 py-3"><RiskBadge risk={item.priority}/></td><td className="px-3 py-3 text-[10px] text-secondary">{item.assignedTo}</td><td className="px-3 py-3"><span className="rounded-full border border-border bg-background/50 px-2 py-1 text-[9px] text-primary">{item.status}</span></td><td className="whitespace-nowrap px-3 py-3 text-[9px] text-secondary">{prettyDate(item.createdAt)}</td><td className="whitespace-nowrap px-3 py-3 text-[9px] text-secondary">{prettyDate(item.updatedAt)}</td><td className="px-3 py-3"><button onClick={() => setSelectedId(item.id)} className="fg-button fg-button-secondary fg-button-sm">Open</button></td></tr>; })}</tbody></table>{visibleCases.length === 0 && <p className="p-10 text-center text-xs text-secondary">No cases match the current search and filters.</p>}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3"><p className="text-[9px] text-secondary">Showing {filteredCases.length ? (page-1)*pageSize+1 : 0}–{Math.min(page*pageSize, filteredCases.length)} of {filteredCases.length}</p><div className="flex items-center gap-2"><label className="flex items-center gap-2 text-[9px] text-secondary">Rows <select value={pageSize} onChange={(e) => { setSettings((current)=>({...current,preferences:{...current.preferences,pageSize:e.target.value}})); setPage(1); }} className="fg-input h-8 px-2 text-[10px]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label><button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value-1))} className="fg-icon-button h-8 w-8"><ChevronLeft size={15}/></button><span className="text-[9px] text-secondary">Page {Math.min(page, pageCount)} of {pageCount}</span><button aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value+1))} className="fg-icon-button h-8 w-8"><ChevronRight size={15}/></button></div></div>
    </section>

    {selectedCase && <div ref={caseDialogRef} tabIndex={-1} className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-2 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="case-details-title"><article className="mx-auto max-w-6xl rounded-2xl border border-border bg-card shadow-2xl"><header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-border bg-card/95 p-4 backdrop-blur"><div className="min-w-0"><p className="font-mono text-[9px] font-semibold text-teal-300">{selectedCase.id} · CASE WORKSPACE</p>{editingOverview ? <input id="case-details-title" value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} aria-label="Edit case title" className="fg-input mt-1 h-9 w-full max-w-xl px-2 text-sm font-semibold"/> : <h2 id="case-details-title" className="mt-1 truncate text-base font-semibold text-primary">{selectedCase.title}</h2>}<p className="mt-1 text-[9px] text-secondary">Created {prettyDate(selectedCase.createdAt)} · Last updated {prettyDate(selectedCase.updatedAt)}</p></div><div className="flex flex-wrap items-center gap-2"><button onClick={() => onOpenInvestigation(selectedCase.id)} className="fg-button fg-button-primary"><ExternalLink size={13}/>Open investigation</button><button onClick={() => requestStatus(selectedCase.status === "Closed" ? "Under Investigation" : "Closed")} className="fg-button fg-button-secondary">{selectedCase.status === "Closed" ? "Reopen case" : "Close demo case"}</button><button onClick={() => setSelectedId(null)} aria-label="Close case details" className="fg-icon-button"><X size={16}/></button></div></header>
      <div className="grid gap-4 p-3 sm:p-5 xl:grid-cols-[1.1fr_0.9fr]"><div className="space-y-4">
        <section className="fg-card p-4"><div className="mb-3 flex items-center justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-wider text-teal-300">Case overview</p><h3 className="mt-1 text-sm font-semibold text-primary">Status, ownership and scope</h3></div>{editingOverview ? <div className="flex gap-2"><button onClick={saveOverview} className="fg-button fg-button-primary fg-button-sm"><Check size={12}/>Save</button><button onClick={() => { setEditingOverview(false); setTitleDraft(selectedCase.title); setSummaryDraft(selectedCase.summary); }} className="fg-button fg-button-secondary fg-button-sm">Cancel</button></div> : <button onClick={() => setEditingOverview(true)} className="fg-button fg-button-secondary fg-button-sm"><Pencil size={12}/>Edit case</button>}</div>
          <div className="grid gap-3 sm:grid-cols-3"><label><span className="mb-1 block text-[9px] text-secondary">Assigned investigator</span><select value={selectedCase.assignedTo} onChange={(e) => setField({ assignedTo: e.target.value, status: selectedCase.status === "New" ? "Assigned" : selectedCase.status }, "Investigator assigned")} className="fg-input h-9 w-full px-2 text-[10px]">{activeInvestigators.map((name) => <option key={name}>{name}</option>)}</select></label><label><span className="mb-1 block text-[9px] text-secondary">Priority</span><select value={selectedCase.priority} onChange={(e) => requestPriority(e.target.value as RiskLevel)} className="fg-input h-9 w-full px-2 text-[10px]">{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></label><label><span className="mb-1 block text-[9px] text-secondary">Status</span><select value={selectedCase.status} onChange={(e) => requestStatus(e.target.value as CaseStatus)} className="fg-input h-9 w-full px-2 text-[10px]">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div>
          {editingOverview ? <label className="mt-3 block"><span className="mb-1 block text-[9px] text-secondary">Case description</span><textarea value={summaryDraft} onChange={(e) => setSummaryDraft(e.target.value)} rows={3} className="fg-input w-full resize-y p-3 text-xs"/></label> : <p className="mt-3 rounded-lg bg-background/40 p-3 text-[10px] leading-5 text-secondary">{selectedCase.summary}</p>}
        </section>
        <section className="fg-card p-4"><div className="flex items-center gap-2"><Wallet size={14} className="text-teal-300"/><h3 className="text-xs font-semibold text-primary">Related wallets <span className="text-muted">{relatedWalletIds.length}</span></h3></div><div className="mt-3 flex flex-wrap gap-2">{relatedWalletIds.length ? relatedWalletIds.map((id) => { const wallet = wallets.find((item) => item.id === id); return <button key={id} onClick={() => onOpenWallet?.(id)} className="rounded-lg border border-border bg-background/40 px-3 py-2 text-left hover:border-teal-400/40"><span className="block font-mono text-[9px] text-teal-300">{id}</span><span className="mt-1 block text-[9px] text-secondary">{wallet?.displayName ?? "Synthetic wallet"}</span></button>; }) : <p className="text-[9px] text-muted">No wallets are linked to this case.</p>}</div></section>
        <section className="fg-card overflow-hidden"><div className="flex items-center justify-between p-4"><div><h3 className="text-xs font-semibold text-primary">Related transactions</h3><p className="mt-1 text-[9px] text-secondary">Transactions involving wallets in case scope</p></div><span className="text-[9px] text-muted">{relatedTransactions.length} records</span></div><div className="max-h-64 overflow-auto"><table className="fg-table min-w-[650px] text-left"><thead className="fg-table-header"><tr>{["Transaction", "Flow", "Amount", "Timestamp", "Demo label"].map((heading) => <th key={heading} className="px-3 py-2 text-[8px] uppercase tracking-wider">{heading}</th>)}</tr></thead><tbody>{relatedTransactions.slice(0, 20).map((tx) => <tr key={tx.id} className="fg-table-row"><td className="px-3 py-2"><button onClick={() => onOpenTransaction?.(tx.id)} className="font-mono text-[9px] text-teal-300 hover:underline">{tx.id}</button></td><td className="px-3 py-2 font-mono text-[8px] text-secondary">{tx.sender} → {tx.receiver}</td><td className="px-3 py-2 text-[9px] text-primary">{formatBDT(tx.amount)}</td><td className="px-3 py-2 text-[8px] text-secondary">{prettyDate(tx.time)}</td><td className="px-3 py-2 text-[8px] text-secondary">{tx.risk} · {tx.status}</td></tr>)}</tbody></table>{relatedTransactions.length === 0 && <p className="p-5 text-center text-[9px] text-muted">No matching synthetic transaction records.</p>}</div></section>
        <section className="fg-card p-4"><div className="flex items-center justify-between"><h3 className="text-xs font-semibold text-primary">Evidence summary</h3><span className="text-[9px] text-muted">{caseEvidence.length} references</span></div>{caseEvidence.length ? <div className="mt-3 space-y-2">{caseEvidence.map((item) => <div key={item.id} className="rounded-lg border border-border bg-background/35 p-2.5"><div className="flex flex-wrap items-center gap-2"><span className="break-all text-[9px] font-semibold text-primary">{item.reference}</span><span className="rounded border border-border px-1.5 py-0.5 text-[8px] text-secondary">{item.category}</span><span className={`text-[8px] ${item.reviewed ? "text-emerald-300" : "text-amber-300"}`}>{item.reviewed ? "Reviewed" : "Awaiting review"}</span></div><p className="mt-1 text-[9px] text-secondary">{item.entityType} · {item.entityId} — {item.description}</p></div>)}</div> : <p className="mt-2 text-[9px] text-muted">No evidence references are attached in the Investigation Workspace yet.</p>}</section>
      </div><div className="space-y-4">
        <section className="fg-card p-4"><div className="flex items-center justify-between"><div><h3 className="text-xs font-semibold text-primary">Related alerts</h3><p className="mt-1 text-[9px] text-secondary">Link or unlink alert records</p></div><span className="text-[9px] text-muted">{selectedCase.relatedAlertIds.length} linked</span></div><div className="mt-3 max-h-56 space-y-1 overflow-auto">{alerts.map((alert) => <label key={alert.id} className="flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-white/[0.03]"><input type="checkbox" checked={selectedCase.relatedAlertIds.includes(alert.id)} disabled={!selectedCase.relatedAlertIds.includes(alert.id) && Boolean(alert.linkedCaseId && alert.linkedCaseId !== selectedCase.id)} onChange={(e) => linkAlert(alert.id, e.target.checked)} className="mt-0.5 accent-teal-400"/><span className="min-w-0 flex-1"><span className="block font-mono text-[9px] text-teal-300">{alert.id}{alert.linkedCaseId && alert.linkedCaseId !== selectedCase.id ? ` · linked to ${alert.linkedCaseId}` : ""}</span><span className="mt-0.5 block text-[9px] text-primary">{alert.title}</span></span><RiskBadge risk={alert.risk}/></label>)}</div></section>
        <section className="fg-card p-4"><div className="flex items-center justify-between"><div><h3 className="text-xs font-semibold text-primary">Investigation references</h3><p className="mt-1 text-[9px] text-secondary">Related review destinations</p></div><ExternalLink size={14} className="text-teal-300"/></div><div className="mt-3 space-y-2"><button onClick={() => onOpenInvestigation(selectedCase.id)} className="flex w-full items-center justify-between rounded-lg border border-border bg-background/35 p-3 text-left hover:border-teal-400/40"><span><span className="block text-[9px] font-semibold text-primary">Investigation workspace</span><span className="mt-1 block font-mono text-[8px] text-secondary">{selectedCase.id}</span></span><ExternalLink size={12} className="text-teal-300"/></button>{selectedCase.relatedAlertIds.map((id) => { const alert = alerts.find((item) => item.id === id); return <button key={id} onClick={() => onOpenAlert?.(id)} className="flex w-full items-center justify-between rounded-lg border border-border bg-background/35 p-3 text-left hover:border-teal-400/40"><span><span className="block text-[9px] font-semibold text-primary">{alert?.title ?? "Related alert"}</span><span className="mt-1 block font-mono text-[8px] text-secondary">{id}</span></span><ExternalLink size={12} className="text-teal-300"/></button>; })}</div></section>
        <section className="fg-card p-4"><div className="flex items-center gap-2"><MessageSquare size={14} className="text-teal-300"/><h3 className="text-xs font-semibold text-primary">Notes and comments</h3></div><div className="mt-3 flex gap-2"><label className="sr-only" htmlFor="case-comment">Add a case note or comment</label><textarea id="case-comment" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} rows={2} placeholder="Add a case note or comment…" className="fg-input min-h-14 flex-1 resize-y p-2 text-[10px]"/><button onClick={addNote} disabled={!noteDraft.trim()} className="fg-button fg-button-primary self-end">Add</button></div><div className="mt-3 max-h-48 space-y-2 overflow-auto">{[...(selectedCase.notes ?? [])].reverse().map((note) => <article key={note.id} className="rounded-lg bg-background/45 p-2.5"><p className="whitespace-pre-wrap text-[10px] leading-4 text-primary">{note.text}</p><p className="mt-1 text-[8px] text-muted">{note.author} · {prettyDate(note.at)}</p></article>)}{!selectedCase.notes?.length && <p className="py-3 text-center text-[9px] text-muted">No comments yet.</p>}</div></section>
        <section className="fg-card p-4"><h3 className="text-xs font-semibold text-primary">Case activity timeline</h3><ol className="mt-3 max-h-64 space-y-3 overflow-auto">{[...(selectedCase.activityHistory ?? [{ id: `${selectedCase.id}-created-fallback`, at: selectedCase.createdAt, actor: "Demo system", action: "Case created", details: "Synthetic case fixture loaded for local review." }])].reverse().map((event) => <li key={event.id} className="border-l border-teal-400/40 pl-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-[9px] font-semibold text-primary">{event.action}</p><time className="text-[8px] text-muted">{prettyDate(event.at)}</time></div><p className="mt-1 text-[9px] leading-4 text-secondary">{event.details}</p><p className="mt-1 text-[8px] text-muted">{event.actor}</p></li>)}</ol></section>
      </div></div>
    </article></div>}
    {confirmation && <div ref={confirmationDialogRef} tabIndex={-1} className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-4" role="alertdialog" aria-modal="true" aria-labelledby="case-confirm-title" aria-describedby="case-confirm-detail"><div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><AlertTriangle size={17}/></span><div><h2 id="case-confirm-title" className="text-sm font-semibold text-primary">{confirmation.title}</h2><p id="case-confirm-detail" className="mt-2 text-[10px] leading-5 text-secondary">{confirmation.detail}</p></div></div><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirmation(null)} className="fg-button fg-button-secondary">Cancel</button><button onClick={() => { confirmation.run(); setConfirmation(null); }} className="fg-button fg-button-primary">{confirmation.confirmLabel}</button></div></div></div>}
  </main>;
}
