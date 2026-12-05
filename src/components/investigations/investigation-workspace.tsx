"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Clock3, Download, FilePlus2, FileText, GitBranch, Pencil, Plus, Printer, RotateCcw, Search, ShieldAlert, Trash2, Wallet, X } from "lucide-react";
import { cases as demoCases } from "@/data/mock/cases";
import { transactions } from "@/data/mock/transactions";
import { alerts } from "@/data/mock/dashboard";
import { wallets } from "@/data/mock/wallets";
import { networkExplorerEdges } from "@/data/mock/network-graph";
import { formatBDT } from "@/lib/format";
import { RiskBadge } from "@/components/ui/risk-badge";
import { PageHeader } from "@/components/ui/page-header";
import type { CaseRecord } from "@/types/domain";
import type { ReactNode } from "react";
import { useAccessibleDialog } from "@/lib/use-accessible-dialog";

type Note = { id: string; text: string; author: string; at: string };
type TimelineEntry = { id: string; title: string; detail: string; at: string };
type EvidenceCategory = "Transaction record" | "Wallet behaviour" | "Network relationship" | "Alert reference" | "Investigator observation";
type Evidence = { id: string; reference: string; description: string; category: EvidenceCategory; entityType: "Transaction" | "Wallet" | "Alert"; entityId: string; author: string; createdAt: string; updatedAt: string; reviewed: boolean };
type EvidenceHistory = { id: string; evidenceId: string; reference: string; action: string; at: string; author: string };
const evidenceCategories: EvidenceCategory[] = ["Transaction record", "Wallet behaviour", "Network relationship", "Alert reference", "Investigator observation"];
type Props = {
  cases?: CaseRecord[];
  selectedCaseId?: string | null;
  onUpdateCase?: (caseId: string, changes: Partial<CaseRecord>, action?: string) => void;
  onOpenWallet?: (id: string) => void;
  onOpenTransaction?: (id: string) => void;
  onOpenAlert?: (id: string) => void;
};

const STORAGE_KEY = "fingraph-investigation-workspace-v1";
const initialTimeline: TimelineEntry[] = [
  { id: "alert", title: "Alert generated", detail: "Demo rule marked a transaction sequence for review", at: "2026-12-04 13:41" },
  { id: "opened", title: "Investigation opened", detail: "Assigned to Demo Investigator", at: "2026-12-04 13:45" },
  { id: "entity", title: "Entity reviewed", detail: "Primary wallet and connected wallets added to scope", at: "2026-12-04 13:52" },
  { id: "evidence", title: "Evidence added", detail: "Synthetic transaction sequence attached", at: "2026-12-04 14:02" },
  { id: "status", title: "Status updated", detail: "Investigation moved to In Review", at: "2026-12-04 14:14" },
];
const fmtTime = (time: string) => time.replace("T", " ").slice(0, 16);
const nowLabel = () => new Date().toISOString();
const displayTime = (value: string) => {
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

export function InvestigationWorkspace({ cases = demoCases, selectedCaseId, onUpdateCase, onOpenWallet, onOpenTransaction, onOpenAlert }: Props) {
  const [activeId, setActiveId] = useState(selectedCaseId ?? cases[0]?.id ?? "");
  const [notesByCase, setNotesByCase] = useState<Record<string, Note[]>>({});
  const [timelineByCase, setTimelineByCase] = useState<Record<string, TimelineEntry[]>>({});
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [statusByCase, setStatusByCase] = useState<Record<string, CaseRecord["status"]>>({});
  const [evidenceByCase, setEvidenceByCase] = useState<Record<string, Evidence[]>>({});
  const [evidenceHistoryByCase, setEvidenceHistoryByCase] = useState<Record<string, EvidenceHistory[]>>({});
  const [evidenceReference, setEvidenceReference] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [evidenceCategory, setEvidenceCategory] = useState<EvidenceCategory>("Transaction record");
  const [evidenceEntityType, setEvidenceEntityType] = useState<Evidence["entityType"]>("Transaction");
  const [evidenceEntityId, setEvidenceEntityId] = useState(transactions[0]?.id ?? "");
  const [editingEvidenceId, setEditingEvidenceId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const reportPreviewRef = useAccessibleDialog<HTMLDivElement>(reportOpen, () => setReportOpen(false));

  useEffect(() => { if (selectedCaseId) setActiveId(selectedCaseId); }, [selectedCaseId]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { notes?: typeof notesByCase; timeline?: typeof timelineByCase; status?: typeof statusByCase; evidence?: typeof evidenceByCase; evidenceHistory?: typeof evidenceHistoryByCase };
        setNotesByCase(parsed.notes ?? {}); setTimelineByCase(parsed.timeline ?? {}); setStatusByCase(parsed.status ?? {});
        setEvidenceByCase(parsed.evidence ?? {}); setEvidenceHistoryByCase(parsed.evidenceHistory ?? {});
      }
    } catch { localStorage.removeItem(STORAGE_KEY); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes: notesByCase, timeline: timelineByCase, status: statusByCase, evidence: evidenceByCase, evidenceHistory: evidenceHistoryByCase }));
  }, [ready, notesByCase, timelineByCase, statusByCase, evidenceByCase, evidenceHistoryByCase]);

  const record = cases.find((item) => item.id === activeId) ?? cases[0];
  const relatedIds = record?.relatedEntityIds ?? [];
  const primaryId = relatedIds[0] ?? "WAL-1024";
  const alert = alerts.find((item) => record?.relatedAlertIds.includes(item.id));
  const relatedTransactions = useMemo(() => transactions.filter((item) => relatedIds.includes(item.sender) || relatedIds.includes(item.receiver)).sort((a, b) => a.time.localeCompare(b.time)), [relatedIds]);
  const primaryWallet = wallets.find((item) => item.id === primaryId);
  const entities = [...new Set(relatedIds.flatMap((id) => [id, ...transactions.filter((tx) => tx.sender === id || tx.receiver === id).flatMap((tx) => [tx.sender, tx.receiver])]))];
  const walletEntities = entities.filter((id) => id.startsWith("WAL-"));
  const agentEntities = entities.filter((id) => id.startsWith("AGT-"));
  const merchantEntities = entities.filter((id) => id.startsWith("MRC-"));
  const notes = [...(record?.notes ?? []), ...(notesByCase[activeId] ?? [])];
  const evidence = evidenceByCase[activeId] ?? [];
  const evidenceHistory = [...(evidenceHistoryByCase[activeId] ?? [])].sort((a, b) => a.at.localeCompare(b.at));
  const timeline = timelineByCase[activeId] ?? initialTimeline;
  const chronologicalTimeline = [...timeline].sort((a, b) => a.at.localeCompare(b.at));
  const status = record?.status ?? statusByCase[activeId] ?? "New";
  const displayedTransactions = relatedTransactions.slice(-6).reverse();
  const graphNodes = walletEntities.slice(0, 5).map((id, i, arr) => ({ id, x: arr.length === 1 ? 50 : 10 + i * (80 / (arr.length - 1)), y: i % 2 ? 67 : 31 }));
  const graphExtras = [...agentEntities, ...merchantEntities].slice(0, 2).map((id, i) => ({ id, x: i ? 82 : 18, y: 88 }));
  const graphEdges = networkExplorerEdges.filter((edge) => entities.includes(edge.source) && entities.includes(edge.target));
  const associationOptions = evidenceEntityType === "Transaction" ? transactions.map((item) => ({ id: item.id, label: `${item.id} · ${item.sender} → ${item.receiver}` }))
    : evidenceEntityType === "Wallet" ? wallets.map((item) => ({ id: item.id, label: `${item.id} · ${item.displayName}` }))
      : alerts.map((item) => ({ id: item.id, label: `${item.id} · ${item.title}` }));

  const addTimeline = (title: string, detail: string) => {
    const entry = { id: `${Date.now()}`, title, detail, at: nowLabel() };
    setTimelineByCase((current) => ({ ...current, [activeId]: [entry, ...(current[activeId] ?? initialTimeline)] }));
  };
  const writeEvidenceHistory = (item: Evidence, action: string) => {
    const event = { id: `${Date.now()}-${Math.random()}`, evidenceId: item.id, reference: item.reference, action, at: nowLabel(), author: "Demo Investigator" };
    setEvidenceHistoryByCase((current) => ({ ...current, [activeId]: [...(current[activeId] ?? []), event] }));
    addTimeline(`Evidence ${action.toLowerCase()}`, `${item.reference} · ${item.category}`);
  };
  const resetEvidenceForm = () => { setEvidenceReference(""); setEvidenceDescription(""); setEvidenceCategory("Transaction record"); setEvidenceEntityType("Transaction"); setEvidenceEntityId(transactions[0]?.id ?? ""); setEditingEvidenceId(null); };
  const saveEvidence = () => {
    const reference = evidenceReference.trim();
    if (!reference || !evidenceDescription.trim() || !evidenceEntityId) return;
    if (editingEvidenceId) {
      const existing = evidence.find((item) => item.id === editingEvidenceId);
      if (!existing) return;
      const updated = { ...existing, reference, description: evidenceDescription.trim(), category: evidenceCategory, entityType: evidenceEntityType, entityId: evidenceEntityId, updatedAt: nowLabel() };
      setEvidenceByCase((current) => ({ ...current, [activeId]: (current[activeId] ?? []).map((item) => item.id === editingEvidenceId ? updated : item) }));
      writeEvidenceHistory(updated, "edited");
    } else {
      const createdAt = nowLabel();
      const added: Evidence = { id: `${Date.now()}`, reference, description: evidenceDescription.trim(), category: evidenceCategory, entityType: evidenceEntityType, entityId: evidenceEntityId, author: "Demo Investigator", createdAt, updatedAt: createdAt, reviewed: false };
      setEvidenceByCase((current) => ({ ...current, [activeId]: [added, ...(current[activeId] ?? [])] }));
      writeEvidenceHistory(added, "added");
    }
    resetEvidenceForm();
  };
  const editEvidence = (item: Evidence) => {
    setEditingEvidenceId(item.id); setEvidenceReference(item.reference); setEvidenceDescription(item.description); setEvidenceCategory(item.category); setEvidenceEntityType(item.entityType); setEvidenceEntityId(item.entityId);
  };
  const removeEvidence = (item: Evidence) => {
    setEvidenceByCase((current) => ({ ...current, [activeId]: (current[activeId] ?? []).filter((entry) => entry.id !== item.id) }));
    writeEvidenceHistory(item, "removed");
    if (editingEvidenceId === item.id) resetEvidenceForm();
  };
  const markEvidenceReviewed = (item: Evidence) => {
    if (item.reviewed) return;
    const updated = { ...item, reviewed: true, updatedAt: nowLabel() };
    setEvidenceByCase((current) => ({ ...current, [activeId]: (current[activeId] ?? []).map((entry) => entry.id === item.id ? updated : entry) }));
    writeEvidenceHistory(updated, "marked reviewed");
  };
  const addNote = () => {
    const text = draft.trim(); if (!text) return;
    const note = { id: `${Date.now()}`, text, author: "Demo Investigator", at: nowLabel() };
    if (onUpdateCase && record) onUpdateCase(activeId, { notes: [...(record.notes ?? []), note] }, "Investigator note added");
    else setNotesByCase((current) => ({ ...current, [activeId]: [note, ...(current[activeId] ?? [])] }));
    setDraft(""); addTimeline("Investigator note added", text.slice(0, 120));
  };
  const saveEdit = (id: string) => {
    if (!editingText.trim()) return;
    const at = nowLabel();
    if (record?.notes?.some((note) => note.id === id) && onUpdateCase) {
      onUpdateCase(activeId, { notes: record.notes.map((note) => note.id === id ? { ...note, text: editingText.trim(), at } : note) }, "Investigator note edited");
    } else setNotesByCase((current) => ({ ...current, [activeId]: (current[activeId] ?? []).map((note) => note.id === id ? { ...note, text: editingText.trim(), at } : note) }));
    setEditingId(null); setEditingText("");
  };
  const changeStatus = (next: CaseRecord["status"]) => {
    if (next === status) return;
    if (onUpdateCase) onUpdateCase(activeId, { status: next }, "Investigation status updated");
    else setStatusByCase((current) => ({ ...current, [activeId]: next }));
    addTimeline("Status updated", `Investigation status changed to ${next}.`);
  };
  const changeAssociationType = (next: Evidence["entityType"]) => {
    setEvidenceEntityType(next);
    const options = next === "Transaction" ? transactions : next === "Wallet" ? wallets : alerts;
    setEvidenceEntityId(options[0]?.id ?? "");
  };
  const exportTransactionsCsv = () => {
    const rows = [
      ["Investigation ID", "Transaction ID", "Timestamp", "Type", "Sender", "Receiver", "Amount BDT", "Status", "Demo risk label", "Demo rule note"],
      ...relatedTransactions.map((tx) => [record.id, tx.id, tx.time, tx.type, tx.sender, tx.receiver, tx.amount, tx.status, tx.risk, tx.reason]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = `${record.id.toLowerCase()}-transactions.csv`;
    document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const printReport = () => {
    document.body.classList.add("fg-report-printing");
    const cleanup = () => document.body.classList.remove("fg-report-printing");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
    window.setTimeout(cleanup, 1500);
  };
  if (!record) return <main className="mx-auto max-w-[1600px] fg-page-padding"><PageHeader title="Investigation Workspace" subtitle="Review synthetic wallet network evidence." /></main>;

  return <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
    <PageHeader title="Investigation Workspace" subtitle="Review connected entities and synthetic evidence. Findings require investigator review." action={<button onClick={() => setReportOpen(true)} className="fg-button fg-button-secondary"><FileText size={14}/>Preview report</button>} />
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300"><GitBranch size={19}/></div><div><p className="text-[10px] font-bold uppercase tracking-widest text-muted">Active investigation</p><p className="text-sm font-semibold text-primary">{record.id} <span className="font-normal text-secondary">· {record.title}</span></p></div></div>
      <div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor="case-select">Select investigation</label><select id="case-select" value={record.id} onChange={(e) => setActiveId(e.target.value)} className="fg-input h-9 min-w-44 px-3 text-xs">{cases.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}</select><RiskBadge risk={record.priority}/><select aria-label="Investigation status" value={status} onChange={(e) => changeStatus(e.target.value as CaseRecord["status"])} className="fg-input h-9 px-3 text-xs">{["New", "Assigned", "Under Investigation", "Escalated", "Resolved", "Closed"].map((item) => <option key={item}>{item}</option>)}</select></div>
    </div>

    <section className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
      <div className="fg-card p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Case overview</p><h2 className="mt-1 text-base font-semibold text-primary">Investigation summary</h2></div><span className="rounded-full border border-teal-400/20 bg-teal-400/10 px-2.5 py-1 text-[9px] text-teal-200">Synthetic demo</span></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[["Investigation ID", record.id], ["Related alert", alert?.id ?? (record.relatedAlertIds.join(", ") || "—")], ["Assigned investigator", record.assignedTo], ["Created date", fmtTime(record.createdAt)], ["Primary wallet", primaryId], ["Current status", status]].map(([label, value]) => <div key={label} className="rounded-lg border border-border bg-background/50 p-3"><p className="text-[9px] uppercase tracking-wider text-muted">{label}</p><p className="mt-1 truncate text-xs font-semibold text-primary">{value}</p></div>)}</div>
        <div className="mt-4 rounded-lg border border-border bg-background/40 p-3"><p className="text-[10px] font-semibold text-secondary">Case context</p><p className="mt-1 text-xs leading-5 text-secondary">{record.summary}</p>{alert && <button onClick={() => onOpenAlert?.(alert.id)} className="mt-2 text-[10px] font-semibold text-teal-300 hover:text-teal-200">Open related alert {alert.id} →</button>}</div>
      </div>
      <div className="fg-card p-4 sm:p-5"><div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Entities in scope</p><h2 className="mt-1 text-base font-semibold text-primary">Entity overview</h2></div><div className="grid gap-3 sm:grid-cols-2">
        <button onClick={() => onOpenWallet?.(primaryId)} className="rounded-lg border border-teal-400/20 bg-teal-400/[0.04] p-3 text-left transition hover:border-teal-300/50"><div className="flex items-center justify-between"><span className="text-[9px] uppercase tracking-wider text-teal-300">Primary wallet</span><Wallet size={14} className="text-teal-300"/></div><p className="mt-2 text-sm font-semibold text-primary">{primaryWallet?.displayName ?? primaryId}</p><p className="mt-1 text-[10px] text-secondary">{primaryId} · {primaryWallet?.maskedPhone ?? "Synthetic wallet"}</p></button>
        {[{label:"Related wallets", ids:walletEntities.filter((id) => id !== primaryId)}, {label:"Agents", ids:agentEntities}, {label:"Merchants", ids:merchantEntities}].map(({label, ids}) => <div key={label} className="rounded-lg border border-border bg-background/40 p-3"><p className="text-[9px] uppercase tracking-wider text-muted">{label} · {ids.length}</p><div className="mt-2 flex flex-wrap gap-1.5">{ids.length ? ids.slice(0,5).map((id) => <button key={id} onClick={() => id.startsWith("WAL-") ? onOpenWallet?.(id) : setActionMessage(`${id} selected for review`)} className="rounded-md border border-border px-2 py-1 text-[9px] text-secondary hover:border-teal-400/40 hover:text-teal-200">{id}</button>) : <span className="text-[10px] text-muted">No linked entities</span>}</div></div>)}</div>
      </div>
    </section>

    <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="fg-card overflow-hidden"><div className="flex items-center justify-between border-b border-border p-4"><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Linked records</p><h2 className="mt-1 text-base font-semibold text-primary">Transaction evidence</h2></div><span className="text-[10px] text-secondary">{relatedTransactions.length} synthetic records</span></div>
        <div className="divide-y divide-border">{displayedTransactions.map((tx, index) => <div key={tx.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_1.25fr_auto] sm:items-center"><div className="flex items-center gap-2"><span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tx.sender === primaryId ? "bg-orange-400/10 text-orange-300" : "bg-teal-400/10 text-teal-300"}`}>{tx.sender === primaryId ? <ArrowUpRight size={14}/> : <ArrowDownLeft size={14}/>}</span><div><p className="text-[11px] font-semibold text-primary">{tx.id}</p><p className="text-[9px] text-muted">Sequence {displayedTransactions.length-index}</p></div></div><button onClick={() => onOpenTransaction?.(tx.id)} className="text-left text-[10px] text-secondary hover:text-teal-200"><span className="block">{tx.sender} → {tx.receiver}</span><span className="block">{fmtTime(tx.time)} · {tx.reason}</span></button><div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end"><span className="text-xs font-semibold text-primary">{formatBDT(tx.amount)}</span><RiskBadge risk={tx.risk}/></div></div>)}{displayedTransactions.length === 0 && <p className="p-5 text-xs text-secondary">No linked synthetic transactions for this case.</p>}</div>
        <div className="border-t border-border px-4 py-3 text-[9px] text-muted">Illustrative sample transactions. Risk labels are demo rule outputs, not findings of fraud.</div>
      </div>
      <div className="fg-card p-4"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Relationship map</p><h2 className="mt-1 text-base font-semibold text-primary">Network evidence</h2></div><span className="flex items-center gap-1 text-[9px] text-muted"><span className="h-2 w-2 rounded-full bg-orange-400"/> flagged link</span></div>
        <div className="mt-3 overflow-hidden rounded-xl border border-border bg-[#0b1421] p-2"><svg viewBox="0 0 100 100" role="img" aria-label="Illustrative connected entity graph" className="h-52 w-full">
          {graphEdges.map((edge) => { const s = [...graphNodes,...graphExtras].find((n) => n.id === edge.source); const t = [...graphNodes,...graphExtras].find((n) => n.id === edge.target); if (!s || !t) return null; return <g key={edge.id}><line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke={edge.isFlagged ? "#fb923c" : "#2dd4bf"} strokeOpacity=".55" strokeWidth={edge.isFlagged ? "1.2" : ".7"}/><text x={(s.x+t.x)/2} y={(s.y+t.y)/2-2} fill="#94a3b8" fontSize="2.3" textAnchor="middle">{edge.transactionId}</text></g>; })}
          {(graphNodes.length >= 3 && (record.id.includes("032") || relatedTransactions.length > 4)) && <path d="M 20 34 C 72 5, 88 73, 52 68 C 29 64, 29 48, 20 34" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="2 1.5" opacity=".8"/>}
          {[...graphNodes,...graphExtras].map((node) => <g key={node.id} onClick={() => node.id.startsWith("WAL-") && onOpenWallet?.(node.id)} className="cursor-pointer"><circle cx={node.x} cy={node.y} r="5.1" fill={node.id === primaryId ? "#0f766e" : node.id.startsWith("AGT-") ? "#7c3aed" : node.id.startsWith("MRC-") ? "#2563eb" : "#26374c"} stroke={node.id === primaryId ? "#5eead4" : "#64748b"} strokeWidth=".7"/><text x={node.x} y={node.y+1} textAnchor="middle" fill="white" fontSize="2.2">{node.id.startsWith("WAL-") ? "W" : node.id.startsWith("AGT-") ? "A" : "M"}</text><text x={node.x} y={node.y+9} textAnchor="middle" fill="#dbe4ee" fontSize="2.6">{node.id}</text></g>)}
          {graphNodes.length === 0 && <text x="50" y="50" textAnchor="middle" fill="#94a3b8" fontSize="4">No connected entities in this case</text>}
        </svg></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center"><div className="rounded-lg bg-background/50 p-2"><p className="text-sm font-semibold text-primary">{graphNodes.length+graphExtras.length}</p><p className="text-[8px] text-muted">entities shown</p></div><div className="rounded-lg bg-background/50 p-2"><p className="text-sm font-semibold text-primary">{graphEdges.length}</p><p className="text-[8px] text-muted">shared links</p></div><div className="rounded-lg bg-background/50 p-2"><p className="text-sm font-semibold text-amber-300">{graphEdges.filter((edge) => edge.isFlagged).length}</p><p className="text-[8px] text-muted">flagged links</p></div></div>
        <p className="mt-3 text-[9px] leading-4 text-muted">Dashed amber path is a possible circular-transfer route drawn from synthetic links. Shared intermediaries indicate connectivity only.</p>
      </div>
    </section>

    <section className="fg-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 sm:p-5"><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Local case records</p><h2 className="mt-1 text-base font-semibold text-primary">Evidence management</h2><p className="mt-1 max-w-2xl text-[10px] leading-4 text-secondary">Add references and context for synthetic transactions, wallets, or alerts. This is a demonstration workflow stored in this browser, not a secure evidence repository.</p></div><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1 text-[9px] text-amber-100/80">Demo only · local storage</span></div>
      <div className="grid gap-4 p-4 lg:grid-cols-[0.85fr_1.15fr] sm:p-5">
        <div className="rounded-xl border border-border bg-background/30 p-4"><div className="mb-3 flex items-center justify-between"><h3 className="text-xs font-semibold text-primary">{editingEvidenceId ? "Edit evidence reference" : "Add evidence reference"}</h3>{editingEvidenceId && <button onClick={resetEvidenceForm} className="text-[9px] text-secondary hover:text-primary">Cancel edit</button>}</div>
          <div className="space-y-3"><label className="block"><span className="mb-1 block text-[9px] font-medium text-secondary">Evidence reference</span><input value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} placeholder="e.g. TXN-902481 extract" className="fg-input h-9 w-full px-3 text-xs"/></label>
            <label className="block"><span className="mb-1 block text-[9px] font-medium text-secondary">Description</span><textarea value={evidenceDescription} onChange={(e) => setEvidenceDescription(e.target.value)} rows={3} placeholder="Describe what this reference represents and why it is relevant…" className="fg-input w-full resize-y p-3 text-xs"/></label>
            <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1 block text-[9px] font-medium text-secondary">Category</span><select value={evidenceCategory} onChange={(e) => setEvidenceCategory(e.target.value as EvidenceCategory)} className="fg-input h-9 w-full px-2 text-[10px]">{evidenceCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label><span className="mb-1 block text-[9px] font-medium text-secondary">Associate with</span><select value={evidenceEntityType} onChange={(e) => changeAssociationType(e.target.value as Evidence["entityType"])} className="fg-input h-9 w-full px-2 text-[10px]">{["Transaction", "Wallet", "Alert"].map((kind) => <option key={kind}>{kind}</option>)}</select></label></div>
            <label className="block"><span className="mb-1 block text-[9px] font-medium text-secondary">Linked {evidenceEntityType.toLowerCase()}</span><select value={evidenceEntityId} onChange={(e) => setEvidenceEntityId(e.target.value)} className="fg-input h-9 w-full px-3 text-[10px]">{associationOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
            <button onClick={saveEvidence} disabled={!evidenceReference.trim() || !evidenceDescription.trim() || !evidenceEntityId} className="fg-button fg-button-primary w-full justify-center"><Plus size={14}/>{editingEvidenceId ? "Save changes" : "Add to investigation"}</button>
          </div>
        </div>
        <div><div className="mb-3 flex items-center justify-between"><h3 className="text-xs font-semibold text-primary">Attached evidence <span className="ml-1 text-muted">{evidence.length}</span></h3><span className="text-[9px] text-muted">Changes recorded in local history</span></div>
          <div className="space-y-2">{evidence.map((item) => <article key={item.id} className="rounded-xl border border-border bg-background/30 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="break-all text-[11px] font-semibold text-primary">{item.reference}</h4><span className="rounded-full border border-teal-400/20 bg-teal-400/[0.05] px-2 py-0.5 text-[8px] text-teal-200">{item.category}</span>{item.reviewed && <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[8px] text-emerald-200"><Check size={10}/>Reviewed</span>}</div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-4 text-secondary">{item.description}</p><button onClick={() => item.entityType === "Transaction" ? onOpenTransaction?.(item.entityId) : item.entityType === "Wallet" ? onOpenWallet?.(item.entityId) : onOpenAlert?.(item.entityId)} className="mt-2 text-[9px] font-medium text-teal-300 hover:text-teal-200">Linked {item.entityType.toLowerCase()}: {item.entityId} →</button><p className="mt-1 text-[8px] text-muted">Added by {item.author} · {displayTime(item.createdAt)}{item.updatedAt !== item.createdAt ? ` · Updated ${displayTime(item.updatedAt)}` : ""}</p></div>
              <div className="flex shrink-0 gap-1"><button disabled={item.reviewed} onClick={() => markEvidenceReviewed(item)} title={item.reviewed ? "Already reviewed" : "Mark as reviewed"} aria-label={`Mark ${item.reference} as reviewed`} className="fg-icon-button h-7 w-7 disabled:text-emerald-300"><Check size={13}/></button><button onClick={() => editEvidence(item)} aria-label={`Edit ${item.reference}`} className="fg-icon-button h-7 w-7"><Pencil size={12}/></button><button onClick={() => removeEvidence(item)} aria-label={`Remove ${item.reference}`} className="fg-icon-button h-7 w-7 text-rose-300"><Trash2 size={12}/></button></div></div></article>)}{evidence.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-[10px] text-muted">No references attached to this investigation yet.</p>}</div>
        </div>
      </div>
      <div className="border-t border-border bg-background/20 p-4 sm:p-5"><div className="mb-3 flex items-center justify-between"><div><h3 className="text-xs font-semibold text-primary">Evidence history timeline</h3><p className="mt-1 text-[9px] text-secondary">Chronological record of additions, edits, review marks, and removals.</p></div><Clock3 size={15} className="text-teal-300"/></div>{evidenceHistory.length ? <ol className="max-h-64 space-y-0 overflow-auto">{evidenceHistory.map((event, index) => <li key={event.id} className="relative flex gap-3 pb-3"><span className="relative flex w-3 shrink-0 justify-center"><span className="z-10 mt-1 h-2 w-2 rounded-full bg-teal-300"/>{index < evidenceHistory.length-1 && <span className="absolute left-[5px] top-3 h-full w-px bg-border"/>}</span><div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4 gap-y-1"><p className="min-w-0 text-[10px] text-primary"><span className="font-semibold">{event.action}</span><span className="text-secondary"> · {event.reference}</span></p><time className="text-[9px] text-muted">{displayTime(event.at)} · {event.author}</time></div></li>)}</ol> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-muted">Evidence activity will appear here in chronological order.</p>}</div>
    </section>

    <section className="grid gap-4 xl:grid-cols-2">
      <div className="fg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><ShieldAlert size={16} className="text-amber-300"/><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Rule explanation</p><h2 className="mt-1 text-base font-semibold text-primary">Detection explanations</h2></div></div><div className="space-y-3">{[["Observed behaviour", "Several sample wallets transfer funds within a short sequence; a downstream cash-out is also present."], ["Demo rule pattern", "Rapid movement: linked incoming transfers followed by onward movement within the illustrative time window."], ["Supporting evidence", `${relatedTransactions.filter((tx) => tx.status === "Flagged").length} flagged sample transactions, ${walletEntities.length} wallet records, and ${graphEdges.length} graph links in scope.`], ["Limitations", "Synthetic, partial records do not establish intent, beneficial ownership, source of funds, or that a transaction is unlawful. Validate against authoritative records and context."]].map(([label, text]) => <div key={label} className="border-l-2 border-teal-400/40 pl-3"><p className="text-[10px] font-semibold text-primary">{label}</p><p className="mt-1 text-[10px] leading-4 text-secondary">{text}</p></div>)}</div></div>
      <div className="fg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Clock3 size={16} className="text-teal-300"/><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Case history</p><h2 className="mt-1 text-base font-semibold text-primary">Investigation timeline</h2></div></div><div className="max-h-64 space-y-0 overflow-auto">{chronologicalTimeline.map((entry, index) => <div key={entry.id} className="relative flex gap-3 pb-4"><div className="flex w-3 shrink-0 justify-center"><span className={`z-10 mt-1 h-2 w-2 rounded-full ${index === chronologicalTimeline.length-1 ? "bg-teal-300" : "bg-slate-600"}`}/>{index < chronologicalTimeline.length-1 && <span className="absolute left-[5px] top-3 h-full w-px bg-border"/>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-2"><p className="text-[10px] font-semibold text-primary">{entry.title}</p><time className="text-[9px] text-muted">{displayTime(entry.at)}</time></div><p className="mt-0.5 text-[9px] leading-4 text-secondary">{entry.detail}</p></div></div>)}</div></div>
    </section>

    <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="fg-card p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Working record</p><h2 className="mt-1 text-base font-semibold text-primary">Investigator notes</h2></div><span className="text-[9px] text-muted">Local demo storage</span></div><div className="flex gap-2"><label className="sr-only" htmlFor="investigator-note">Add investigator note</label><textarea id="investigator-note" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Record an observation or question for follow-up…" rows={2} className="fg-input min-h-16 flex-1 resize-y p-3 text-xs"/><button onClick={addNote} disabled={!draft.trim()} className="fg-button fg-button-primary self-end"><Plus size={14}/>Add note</button></div><div className="mt-4 space-y-2">{notes.map((note) => <article key={note.id} className="rounded-lg border border-border bg-background/40 p-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1">{editingId === note.id ? <div className="space-y-2"><label className="sr-only" htmlFor={`edit-investigation-note-${note.id}`}>Edit investigator note</label><textarea id={`edit-investigation-note-${note.id}`} value={editingText} onChange={(e) => setEditingText(e.target.value)} rows={2} className="fg-input w-full p-2 text-xs"/><div className="flex gap-2"><button onClick={() => saveEdit(note.id)} className="text-[9px] font-semibold text-teal-300">Save edit</button><button onClick={() => setEditingId(null)} className="text-[9px] text-secondary">Cancel</button></div></div> : <p className="whitespace-pre-wrap text-xs leading-5 text-primary">{note.text}</p>}<p className="mt-2 text-[9px] text-muted">{note.author} · {displayTime(note.at)}</p></div>{editingId !== note.id && <button aria-label="Edit note" onClick={() => { setEditingId(note.id); setEditingText(note.text); }} className="fg-icon-button h-7 w-7"><Pencil size={12}/></button>}</div></article>)}{notes.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-muted">No investigator notes yet.</p>}</div></div>
      <div className="fg-card p-4 sm:p-5"><div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">Next steps</p><h2 className="mt-1 text-base font-semibold text-primary">Suggested review actions</h2></div><div className="space-y-2">{[["Review connected wallets", () => onOpenWallet?.(walletEntities.find((id) => id !== primaryId) ?? primaryId), <Wallet size={14}/>], ["Inspect transaction sequence", () => displayedTransactions[0] && onOpenTransaction?.(displayedTransactions[0].id), <Search size={14}/>], ["Examine shared intermediaries", () => setActionMessage(`${agentEntities.length + merchantEntities.length} intermediary records are represented in the graph.`), <GitBranch size={14}/>], ["Request additional evidence", () => { setDraft((value) => value || "Request additional account context and transaction records for the review period."); setActionMessage("A draft request has been placed in the investigator notes box. Review and add it when ready."); }, <FilePlus2 size={14}/>]].map(([label, action, icon]) => <button key={label as string} onClick={action as () => void} className="flex w-full items-center gap-3 rounded-lg border border-border bg-background/30 p-3 text-left transition hover:border-teal-400/40 hover:bg-teal-400/[0.04]"><span className="text-teal-300">{icon as ReactNode}</span><span className="flex-1 text-[10px] font-medium text-primary">{label as string}</span><span className="text-secondary">→</span></button>)}</div>{actionMessage && <div role="status" className="mt-3 flex items-start gap-2 rounded-lg border border-teal-400/20 bg-teal-400/[0.05] p-3 text-[10px] leading-4 text-teal-100"><Check size={13} className="mt-0.5 shrink-0"/>{actionMessage}<button aria-label="Dismiss message" className="ml-auto text-teal-300" onClick={() => setActionMessage("")}><X size={12}/></button></div>}<div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[9px] leading-4 text-amber-100/80"><ShieldAlert size={13} className="mt-0.5 shrink-0"/>Actions support review only. The interface does not automatically accuse entities or determine wrongdoing.</div></div>
    </section>
    {reportOpen && <div ref={reportPreviewRef} tabIndex={-1} className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="report-preview-title">
      <div className="mx-auto max-w-5xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"><div><h2 id="report-preview-title" className="text-sm font-semibold text-primary">Investigation report preview</h2><p className="mt-0.5 text-[9px] text-secondary">Review the generated report, print it, or export related transaction rows.</p></div><div className="flex flex-wrap gap-2"><button onClick={exportTransactionsCsv} className="fg-button fg-button-secondary"><Download size={13}/>Export transactions CSV</button><button onClick={printReport} className="fg-button fg-button-primary"><Printer size={13}/>Print / Save as PDF</button><button onClick={() => setReportOpen(false)} aria-label="Close report preview" className="fg-icon-button"><X size={16}/></button></div></div>
        <article className="fg-report-print-target rounded-xl border border-border bg-white p-5 text-slate-900 shadow-2xl sm:p-9">
          <header className="border-b-2 border-teal-700 pb-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-800">FinGraph AI · Demonstration report</p><h1 className="mt-2 text-2xl font-bold tracking-tight">Investigation report</h1><p className="mt-1 text-sm text-slate-600">{record.id} · {record.title}</p></div><div className="rounded-md border border-amber-500 px-3 py-2 text-center"><p className="text-[9px] font-bold uppercase tracking-wider text-amber-800">Synthetic demo data</p><p className="mt-1 text-[8px] text-slate-600">Not an official document</p></div></div><p className="mt-4 text-[9px] text-slate-500">Generated {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date())}</p></header>
          <ReportBlock number="01" title="Investigation summary"><ReportGrid rows={[["Investigation ID", record.id], ["Title", record.title], ["Priority", record.priority], ["Assigned investigator", record.assignedTo], ["Current status", status], ["Created date", fmtTime(record.createdAt)], ["Primary wallet", primaryId]]}/><p className="mt-3 text-xs leading-5 text-slate-700">{record.summary}</p></ReportBlock>
          <ReportBlock number="02" title="Alert information">{alert ? <><ReportGrid rows={[["Alert ID", alert.id], ["Title", alert.title], ["Associated wallet", alert.wallet], ["Illustrative score", `${alert.score}%`], ["Risk label", alert.risk], ["Generated", alert.time]]}/><p className="mt-2 text-xs leading-5 text-slate-700">{alert.description}</p></> : <p className="text-xs text-slate-600">No related synthetic alert is attached to this case.</p>}</ReportBlock>
          <ReportBlock number="03" title="Entities reviewed"><p className="mb-2 text-xs text-slate-700">Primary wallet: <strong>{primaryId}</strong> · {primaryWallet?.displayName ?? "Synthetic wallet"}</p><ReportEntityList title="Wallets" ids={walletEntities}/><ReportEntityList title="Agents" ids={agentEntities}/><ReportEntityList title="Merchants" ids={merchantEntities}/></ReportBlock>
          <ReportBlock number="04" title="Transaction evidence"><p className="mb-2 text-[10px] text-slate-600">{relatedTransactions.length} related synthetic transaction record(s). Amounts are in BDT.</p><div className="overflow-x-auto"><table className="w-full border-collapse text-left text-[9px]"><thead><tr className="border-y border-slate-300 bg-slate-100">{["Transaction", "Timestamp", "Sender → receiver", "Type", "Amount", "Demo label"].map((heading) => <th key={heading} className="px-2 py-2 font-semibold">{heading}</th>)}</tr></thead><tbody>{relatedTransactions.map((tx) => <tr key={tx.id} className="border-b border-slate-200"><td className="px-2 py-2 font-medium">{tx.id}</td><td className="px-2 py-2">{fmtTime(tx.time)}</td><td className="px-2 py-2">{tx.sender} → {tx.receiver}</td><td className="px-2 py-2">{tx.type}</td><td className="px-2 py-2">{formatBDT(tx.amount)}</td><td className="px-2 py-2">{tx.risk} · {tx.status}</td></tr>)}</tbody></table></div>{evidence.length > 0 && <div className="mt-4"><p className="mb-1 text-[10px] font-semibold">Investigator-added evidence references</p><ul className="list-disc space-y-1 pl-5 text-[9px] text-slate-700">{evidence.map((item) => <li key={item.id}><strong>{item.reference}</strong> ({item.category}, linked {item.entityType.toLowerCase()} {item.entityId}) — {item.description}</li>)}</ul></div>}</ReportBlock>
          <ReportBlock number="05" title="Network relationships"><p className="mb-2 text-xs leading-5 text-slate-700">The synthetic graph contains {entities.length} connected entity IDs and {graphEdges.length} linked relationships in this review scope. Shared intermediaries show connectivity only.</p><ReportEntityList title="Shared intermediaries" ids={[...agentEntities, ...merchantEntities]}/>{graphEdges.length > 0 ? <ul className="mt-2 list-disc space-y-1 pl-5 text-[9px] text-slate-700">{graphEdges.map((edge) => <li key={edge.id}>{edge.source} → {edge.target} · related transaction {edge.transactionId} · {edge.transactionCount} sample record(s) · demo label: {edge.risk}</li>)}</ul> : <p className="text-[10px] text-slate-500">No direct graph relationships available for this synthetic case.</p>}</ReportBlock>
          <ReportBlock number="06" title="Detection explanations"><ReportBullets items={["Observed behaviour: sample wallets transfer funds in a short sequence; downstream cash-out activity is also present.", "Demo rule pattern: rapid movement, where linked incoming transfers are followed by onward movement within an illustrative time window.", `Supporting sample: ${relatedTransactions.filter((tx) => tx.status === "Flagged").length} flagged transaction labels, ${walletEntities.length} wallet records, and ${graphEdges.length} graph links.`, "Rule labels are explainable demo signals and require independent review against complete, authoritative records."]}/></ReportBlock>
          <ReportBlock number="07" title="Investigator notes">{notes.length ? <ul className="space-y-2">{[...notes].reverse().map((note) => <li key={note.id} className="border-l-2 border-teal-700 pl-3"><p className="whitespace-pre-wrap text-xs leading-5 text-slate-800">{note.text}</p><p className="mt-1 text-[9px] text-slate-500">{note.author} · {displayTime(note.at)}</p></li>)}</ul> : <p className="text-xs text-slate-600">No investigator notes have been added.</p>}</ReportBlock>
          <ReportBlock number="08" title="Review outcome"><ReportGrid rows={[["Workflow status", status], ["Assigned reviewer", record.assignedTo]]}/><p className="mt-3 text-xs leading-5 text-slate-700">This status reflects the current demonstration workflow only. No automated determination of wrongdoing or guilt is made.</p></ReportBlock>
          <ReportBlock number="09" title="Limitations and disclaimer"><p className="text-xs leading-5 text-slate-700">This report is generated from synthetic frontend demonstration data and investigator-entered demo notes. It is incomplete and illustrative. Risk labels, graph links, scores, and detected patterns are not proof of fraud, intent, ownership, or unlawful activity. Validate any review context with appropriate authoritative records and qualified human review.</p><p className="mt-3 rounded-md bg-amber-50 p-3 text-[10px] font-semibold leading-4 text-amber-900">Demonstration workflow only. This export is not a secure evidence repository, and it is not an official legal, regulatory, compliance, or law-enforcement document.</p></ReportBlock>
          <footer className="pt-4 text-center text-[8px] text-slate-500">FinGraph AI · Synthetic demonstration report · {record.id}</footer>
        </article>
      </div>
    </div>}
    <div className="flex justify-end"><button onClick={() => { setNotesByCase((current) => ({ ...current, [activeId]: [] })); if (onUpdateCase && record?.notes?.length) onUpdateCase(activeId, { notes: [] }, "Investigator notes reset"); setTimelineByCase((current) => ({ ...current, [activeId]: initialTimeline })); setStatusByCase((current) => ({ ...current, [activeId]: record.status })); setEvidenceByCase((current) => ({ ...current, [activeId]: [] })); setEvidenceHistoryByCase((current) => ({ ...current, [activeId]: [] })); resetEvidenceForm(); setActionMessage("Local notes, evidence, timeline updates, and status changes reset for this case."); }} className="flex items-center gap-1.5 text-[9px] text-muted hover:text-secondary"><RotateCcw size={11}/>Reset local demo changes</button></div>
  </main>;
}

function ReportBlock({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="fg-report-section border-b border-slate-200 py-4"><h2 className="mb-3 flex items-baseline gap-2 text-sm font-bold text-slate-900"><span className="text-[9px] font-semibold text-teal-800">{number}</span>{title}</h2>{children}</section>;
}

function ReportGrid({ rows }: { rows: string[][] }) {
  return <dl className="grid gap-x-5 gap-y-2 sm:grid-cols-2">{rows.map(([label, value]) => <div key={label} className="flex gap-2 text-[10px]"><dt className="min-w-32 text-slate-500">{label}</dt><dd className="font-semibold text-slate-800">{value}</dd></div>)}</dl>;
}

function ReportEntityList({ title, ids }: { title: string; ids: string[] }) {
  return <div className="mb-2 text-[10px]"><span className="font-semibold text-slate-800">{title}: </span><span className="text-slate-700">{ids.length ? ids.join(", ") : "None in this sample"}</span></div>;
}

function ReportBullets({ items }: { items: string[] }) {
  return <ul className="list-disc space-y-1.5 pl-5 text-xs leading-5 text-slate-700">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}
