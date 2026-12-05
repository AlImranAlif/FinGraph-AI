"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, Check, ExternalLink, Network, Save, ShieldAlert, Wallet, X } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { alertInvestigators, allowedAlertStatusTransitions, type AlertReviewNote, type FraudAlertRecord, type ManagedAlertStatus } from "@/data/mock/fraud-alerts";
import { transactions } from "@/data/mock/transactions";
import { networkExplorerNodes, networkExplorerEdges } from "@/data/mock/network-graph";
import type { CaseRecord, RiskLevel } from "@/types/domain";
import { formatBDT, formatUserDate } from "@/lib/format";

type ResolutionIntent = Extract<ManagedAlertStatus, "Resolved" | "Dismissed">;

export function AlertDetailsDrawer({
  alert, cases, allAlerts, onClose, onUpdate, onCreateCase, onOpenWallet, onOpenNetwork,
  onOpenInvestigation, onOpenTransaction, onOpenAlert,
}: {
  alert: FraudAlertRecord;
  cases: CaseRecord[];
  allAlerts: FraudAlertRecord[];
  onClose: () => void;
  onUpdate: (changes: Partial<FraudAlertRecord>) => void;
  onCreateCase: (record: CaseRecord) => void;
  onOpenWallet: (walletId: string) => void;
  onOpenNetwork: (walletId: string) => void;
  onOpenInvestigation: (caseId: string) => void;
  onOpenTransaction: (transactionId: string) => void;
  onOpenAlert: (alertId: string) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [resolutionIntent, setResolutionIntent] = useState<ResolutionIntent | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");
  const [caseCreated, setCaseCreated] = useState(false);
  const [assessmentDraft, setAssessmentDraft] = useState(alert.assessment ?? "");
  const [assessmentSaved, setAssessmentSaved] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [caseToLink, setCaseToLink] = useState("");
  const existingCase = cases.find((record) => record.id === alert.linkedCaseId);

  const relatedTransactions = transactions.filter((record) => record.sender === alert.wallet || record.receiver === alert.wallet).sort((a, b) => b.time.localeCompare(a.time));
  const connectedIds = [...new Set(relatedTransactions.flatMap((record) => [record.sender, record.receiver]).filter((id) => id !== alert.wallet))];
  const connectedEntities = connectedIds.map((id) => networkExplorerNodes.find((node) => node.id === id)).filter((node): node is (typeof networkExplorerNodes)[number] => Boolean(node));
  const networkEdges = networkExplorerEdges.filter((edge) => edge.source === alert.wallet || edge.target === alert.wallet);
  const relatedEntityIds = new Set([alert.wallet, ...connectedIds]);
  const relatedAlerts = allAlerts.filter((item) => item.id !== alert.id && relatedEntityIds.has(item.wallet)).sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));
  const incoming = relatedTransactions.filter((record) => record.receiver === alert.wallet).reduce((sum, record) => sum + record.amount, 0);
  const outgoing = relatedTransactions.filter((record) => record.sender === alert.wallet).reduce((sum, record) => sum + record.amount, 0);
  const firstActivity = relatedTransactions.reduce((earliest, record) => record.time < earliest ? record.time : earliest, relatedTransactions[0]?.time ?? "—");
  const lastActivity = relatedTransactions[0]?.time ?? "—";

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; previouslyFocused?.focus(); };
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
    else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
  };

  const finishAlert = () => {
    if (!resolutionIntent || !resolutionNote.trim()) return;
    onUpdate({ status: resolutionIntent, resolutionExplanation: resolutionNote.trim() });
    setResolutionIntent(null); setResolutionNote("");
  };

  const changeStatus = (nextStatus: ManagedAlertStatus) => {
    if (!allowedAlertStatusTransitions[alert.status].includes(nextStatus)) return;
    if (nextStatus === "Resolved" || nextStatus === "Dismissed") {
      setResolutionIntent(nextStatus);
      setResolutionNote("");
      return;
    }
    onUpdate({ status: nextStatus });
  };

  const addReviewNote = () => {
    const text = noteDraft.trim();
    if (!text) return;
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    const note: AlertReviewNote = { id: `${alert.id}-note-${Date.now()}`, at, author: "Demo Investigator", text };
    onUpdate({ reviewNotes: [...(alert.reviewNotes ?? []), note] });
    setNoteDraft("");
  };

  const createCase = () => {
    if (alert.linkedCaseId) return;
    const nextNumber = cases.reduce((maximum, record) => Math.max(maximum, Number(record.id.split("-")[1]) || 0), 0) + 1;
    const id = "CASE-" + String(nextNumber).padStart(3, "0");
    const statusByAlert: Record<ManagedAlertStatus, CaseRecord["status"]> = { New: "New", Assigned: "Assigned", "Under Review": "Under Investigation", Escalated: "Escalated", Resolved: "Resolved", Dismissed: "Closed" };
    onCreateCase({ id, title: "Alert review · " + alert.id, summary: alert.description + " Synthetic alert linked for investigator review; additional evidence is required for any conclusion.", status: statusByAlert[alert.status], priority: alert.risk, assignedTo: alert.assignedInvestigator === "Unassigned" ? "Demo Investigator" : alert.assignedInvestigator, createdAt: alert.detectedAt, updatedAt: alert.detectedAt, relatedAlertIds: [alert.id], relatedEntityIds: [alert.wallet], notes: [], activityHistory: [{ id: `${id}-created`, at: alert.detectedAt, actor: "Demo Investigator", action: "Case created", details: `Created from alert ${alert.id}.` }] });
    onUpdate({ linkedCaseId: id }); setCaseCreated(true);
  };

  const terminalStatus = alert.status === "Resolved" || alert.status === "Dismissed";
  return <div className="fixed inset-0 z-[80] flex justify-end">
    <button type="button" aria-label="Close alert investigation" onClick={onClose} className="absolute inset-0 fg-dialog-overlay" />
    <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="alert-drawer-title" onKeyDown={handleKeyDown} className="fg-dialog-panel fg-drawer relative flex h-full w-full max-w-3xl flex-col overflow-hidden border-y-0 border-r-0 bg-card shadow-2xl">
      <header className="flex items-start justify-between gap-4 border-b border-border bg-secondary/75 p-4 sm:p-5">
        <div className="min-w-0"><p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">Fraud Alerts · synthetic evidence review</p><h2 id="alert-drawer-title" className="mt-1.5 font-mono text-lg font-semibold text-primary">{alert.id}</h2><p className="mt-1 text-xs text-secondary">{alert.category} · {alert.title}</p></div>
        <div className="flex shrink-0 items-center gap-2"><RiskBadge risk={alert.risk} /><button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Close alert details" className="fg-icon-button"><X size={15} /></button></div>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-5"><Metric label="Priority" value={alert.risk} /><Metric label="Review status" value={alert.status} /><Metric label="Illustrative score" value={`${alert.score} / 100`} /><Metric label="Detected" value={formatUserDate(alert.detectedAt, true)} /><Metric label="Latest update" value={formatUserDate(alert.latestUpdatedAt ?? alert.detectedAt, true)} /></section>
        <section className="rounded-xl border border-border bg-background/35 p-4"><div className="flex items-center gap-2"><ShieldAlert size={13} className="text-amber-300" /><h3 className="text-[10px] font-semibold text-primary">Detection explanation</h3></div><p className="mt-2 text-[10px] leading-5 text-secondary">{alert.description}</p><p className="mt-2 text-[9px] text-muted">Assigned investigator: <span className="text-secondary">{alert.assignedInvestigator}</span></p><p className="mt-3 border-t border-border pt-2 text-[9px] leading-4 text-muted">Synthetic review cue only. These labels do not prove fraud or other wrongdoing; context and independent review are required.</p></section>

        <Section number={1} title="Observed activity"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Wallet" value={alert.wallet} mono /><Metric label="Sample records" value={String(relatedTransactions.length)} /><Metric label="Incoming volume" value={formatBDT(incoming)} /><Metric label="Outgoing volume" value={formatBDT(outgoing)} /></div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[9px] text-secondary"><span>First linked record: {firstActivity === "—" ? firstActivity : formatUserDate(firstActivity, true)}</span><span>Latest linked record: {lastActivity === "—" ? lastActivity : formatUserDate(lastActivity, true)}</span></div></Section>

        <Section number={2} title="Related transaction records"><p className="mb-3 text-[9px] text-muted">Synthetic fixture records involving {alert.wallet}; timestamps and amounts are shown as stored.</p>{relatedTransactions.length ? <div className="space-y-2">{relatedTransactions.map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 p-3"><div className="min-w-0"><button type="button" onClick={() => onOpenTransaction(record.id)} className="font-mono text-[10px] font-semibold text-accent hover:underline">{record.id}</button><p className="mt-1 flex flex-wrap items-center gap-1 font-mono text-[8px] text-secondary"><span>{record.sender}</span><span aria-hidden="true">→</span><span>{record.receiver}</span></p><p className="mt-1 text-[8px] text-muted">{formatUserDate(record.time, true)} · {record.type} · {record.status} · {record.risk} label</p><p className="mt-1 text-[8px] text-secondary">Record reason: {record.reason}</p></div><div className="flex items-center gap-2"><span className="text-[10px] font-semibold text-primary">{formatBDT(record.amount)}</span><button type="button" onClick={() => onOpenTransaction(record.id)} aria-label={`Open transaction ${record.id}`} className="fg-icon-button h-8 w-8"><ExternalLink size={12} /></button></div></div>)}</div> : <p className="text-[10px] text-secondary">No transaction rows for this wallet appear in the current synthetic sample.</p>}</Section>

        <Section number={3} title="Connected entities and network relationships"><div className="mb-3 flex flex-wrap gap-2"><button type="button" onClick={() => onOpenWallet(alert.wallet)} className="fg-button fg-button-secondary fg-button-sm"><Wallet size={12} />Wallet profile</button><button type="button" onClick={() => onOpenNetwork(alert.wallet)} className="fg-button fg-button-secondary fg-button-sm"><Network size={12} />Network Explorer</button></div>{connectedEntities.length ? <div className="space-y-2">{connectedEntities.map((entity) => { const edge = networkEdges.find((item) => (item.source === alert.wallet && item.target === entity.id) || (item.target === alert.wallet && item.source === entity.id)); const outgoingFromFocus = edge?.source === alert.wallet; return <div key={entity.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 p-3"><div><button type="button" onClick={() => entity.type === "wallet" ? onOpenWallet(entity.id) : onOpenNetwork(alert.wallet)} className="font-mono text-[10px] font-semibold text-accent hover:underline">{entity.id}</button><p className="mt-1 text-[8px] text-secondary">{entity.type} · {entity.risk} illustrative label{edge ? ` · ${edge.transactionCount} linked record${edge.transactionCount === 1 ? "" : "s"}` : ""}</p></div><span className="inline-flex items-center gap-1 text-[9px] text-secondary">{outgoingFromFocus ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}{edge ? formatBDT(edge.volume) : "—"}</span></div>; })}</div> : <p className="text-[10px] text-secondary">No connected entities in the current synthetic sample.</p>}</Section>

        <Section number={4} title="Rule or pattern explanation"><p className="text-[10px] leading-5 text-secondary"><span className="font-semibold text-primary">Demo category: </span>{alert.category}. {alert.description}</p><p className="mt-2 text-[9px] leading-4 text-muted">This view reports the sample category and its linked records. It does not run a detection model or confirm the described pattern.</p></Section>

        <Section number={5} title="Reasons requiring further review"><ul className="list-disc space-y-1.5 pl-4 text-[9px] leading-4 text-secondary"><li>Check the source records and surrounding context for the {relatedTransactions.length} linked sample transaction{relatedTransactions.length === 1 ? "" : "s"}.</li><li>Confirm whether connected entity relationships have a documented, expected purpose.</li><li>Consider the limitations of this small, synthetic dataset and the illustrative risk labels.</li><li>Do not treat the alert category or score as a conclusion about a person or account.</li></ul>{relatedAlerts.length > 0 && <p className="mt-2 text-[9px] text-secondary">{relatedAlerts.length} other sample alert{relatedAlerts.length === 1 ? " is" : "s are"} linked to this wallet or a directly connected entity; see related alerts below.</p>}</Section>

        <Section number={6} title="Investigator assessment"><label htmlFor="alert-investigator-assessment" className="block text-[9px] text-secondary">Working notes for this demo session. Record questions or context to verify; avoid unsupported conclusions.</label><textarea id="alert-investigator-assessment" value={assessmentDraft} onChange={(event) => { setAssessmentDraft(event.target.value); setAssessmentSaved(false); }} maxLength={2000} rows={4} placeholder="Add an assessment or next review steps..." className="fg-input mt-2 min-h-24 resize-y text-xs" /><div className="mt-2 flex items-center justify-between"><span role="status" className="text-[9px] text-muted">{assessmentSaved ? "Assessment saved in this browser." : "Local demo state · stored in this browser only."}</span><button type="button" onClick={() => { onUpdate({ assessment: assessmentDraft.trim() }); setAssessmentSaved(true); }} className="fg-button fg-button-secondary fg-button-sm"><Save size={12} />Save assessment</button></div>
          <label htmlFor="alert-review-note" className="mt-4 block text-[9px] text-secondary">Add a dated review note</label><textarea id="alert-review-note" value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} maxLength={1200} rows={3} placeholder="Record a review question, context, or next step..." className="fg-input mt-2 min-h-20 resize-y text-xs" /><div className="mt-2 flex justify-end"><button type="button" disabled={!noteDraft.trim()} onClick={addReviewNote} className="fg-button fg-button-secondary fg-button-sm disabled:cursor-not-allowed disabled:opacity-45"><Save size={12} />Add note</button></div>
          {!!alert.reviewNotes?.length && <div className="mt-4 space-y-2"><h4 className="text-[9px] font-semibold text-primary">Review notes</h4>{[...alert.reviewNotes].reverse().map((note) => <div key={note.id} className="rounded-lg border border-border bg-secondary/35 p-3"><p className="text-[8px] text-muted">{note.author} · {note.at}</p><p className="mt-1 whitespace-pre-wrap text-[9px] leading-4 text-secondary">{note.text}</p></div>)}</div>}
        </Section>

        <section className="rounded-xl border border-border bg-background/35 p-4"><div className="flex items-center justify-between gap-2"><h3 className="text-[10px] font-semibold text-primary">Activity history · local demo</h3><Activity size={13} className="text-accent" /></div><p className="mt-2 text-[9px] leading-4 text-secondary">Within this sample, {alert.wallet} has {relatedTransactions.length} linked records spanning {firstActivity === "—" ? firstActivity : formatUserDate(firstActivity, true)} to {lastActivity === "—" ? lastActivity : formatUserDate(lastActivity, true)}. Incoming total is {formatBDT(incoming)} and outgoing total is {formatBDT(outgoing)}. This is a fixture summary, not a behavioral baseline.</p><div className="mt-3 space-y-2">{[...(alert.activityHistory ?? [])].reverse().map((event) => <div key={event.id} className="border-l border-accent/30 pl-3"><p className="text-[9px] font-medium text-primary">{event.action}</p><p className="mt-0.5 text-[8px] text-muted">{event.actor} · {formatUserDate(event.at, true)}</p><p className="mt-1 text-[8px] text-secondary">{event.details}</p></div>)}</div><h4 className="mt-4 text-[9px] font-semibold text-primary">Previous related alerts</h4>{relatedAlerts.length ? <div className="mt-2 space-y-2">{relatedAlerts.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 p-3"><div><button type="button" onClick={() => onOpenAlert(item.id)} className="font-mono text-[10px] font-semibold text-accent hover:underline">{item.id}</button><p className="mt-1 text-[8px] text-secondary">{item.category} · {item.wallet} · {formatUserDate(item.detectedAt, true)}</p></div><RiskBadge risk={item.risk} /></div>)}</div> : <p className="mt-2 text-[9px] text-secondary">No other alert in the current fixtures is linked to this wallet or its direct connections.</p>}</section>

        <section className="rounded-xl border border-border bg-background/35 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-[10px] font-semibold text-primary">Case linkage</h3><p className="mt-1 text-[9px] text-secondary">Link this local demo alert to an existing or new case.</p></div><BriefcaseBusiness size={14} className="text-accent" /></div>{alert.linkedCaseId ? <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-400/15 bg-teal-400/[0.04] p-3"><span><span className="block font-mono text-[10px] text-teal-200">{alert.linkedCaseId}</span><span className="mt-1 block text-[8px] text-secondary">{existingCase?.title ?? "Case linked to this alert"}</span></span><button type="button" onClick={() => onOpenInvestigation(alert.linkedCaseId!)} className="fg-button fg-button-secondary fg-button-sm"><ExternalLink size={11} />Open investigation</button></div> : caseCreated ? <div role="status" className="mt-3 rounded-lg border border-teal-400/15 bg-teal-400/[0.04] p-3 text-[9px] text-teal-100">Case created and linked to this synthetic alert.</div> : <div className="mt-3 flex flex-wrap gap-2">{cases.length > 0 && <><label htmlFor="alert-case-link" className="sr-only">Link existing case</label><select id="alert-case-link" value={caseToLink} onChange={(event) => setCaseToLink(event.target.value)} className="fg-select min-w-0 flex-1 text-xs"><option value="">Choose existing case…</option>{cases.map((record) => <option key={record.id} value={record.id}>{record.id} · {record.title}</option>)}</select><button type="button" disabled={!caseToLink} onClick={() => onUpdate({ linkedCaseId: caseToLink })} className="fg-button fg-button-secondary fg-button-sm disabled:opacity-45">Link case</button></>}<button type="button" onClick={createCase} className="fg-button fg-button-primary text-[10px]"><BriefcaseBusiness size={13} />Create new case</button></div>}</section>

        {terminalStatus && <section className="rounded-xl border border-border bg-background/35 p-4"><h3 className="text-[10px] font-semibold text-primary">{alert.status} reason</h3><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-secondary">{alert.resolutionExplanation || "No explanation was recorded."}</p></section>}
        {!terminalStatus && resolutionIntent && <section className="rounded-xl border border-amber-400/20 bg-amber-400/[0.035] p-4"><label htmlFor="alert-resolution-explanation" className="block text-[10px] font-semibold text-primary">{resolutionIntent} explanation <span className="text-critical">Required</span></label><p className="mt-1 text-[9px] leading-4 text-secondary">Document why this synthetic alert is being closed. This is an investigator note, not a crime finding.</p><textarea id="alert-resolution-explanation" required value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} rows={3} maxLength={1000} placeholder="Enter a concise review explanation..." className="fg-input mt-3 min-h-24 resize-y text-xs" /><div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => { setResolutionIntent(null); setResolutionNote(""); }} className="fg-button fg-button-secondary fg-button-sm">Cancel</button><button type="button" disabled={!resolutionNote.trim()} onClick={finishAlert} className="fg-button fg-button-primary fg-button-sm disabled:cursor-not-allowed disabled:opacity-45"><Check size={12} />Confirm {resolutionIntent.toLowerCase()}</button></div></section>}
      </div>
      {!terminalStatus && <footer className="flex flex-wrap gap-2 border-t border-border bg-secondary/55 p-4"><label htmlFor="alert-assignee" className="sr-only">Assigned investigator</label><select id="alert-assignee" aria-label="Assigned investigator" value={alert.assignedInvestigator} onChange={(event) => { const person = event.target.value; onUpdate({ assignedInvestigator: person, ...(alert.status === "New" && person !== "Unassigned" ? { status: "Assigned" as const } : {}) }); }} className="fg-select max-w-52 text-xs">{alertInvestigators.map((person) => <option key={person}>{person}</option>)}</select><label htmlFor="alert-priority" className="sr-only">Change priority</label><select id="alert-priority" aria-label="Change priority" value={alert.risk} onChange={(event) => onUpdate({ risk: event.target.value as RiskLevel })} className="fg-select max-w-36 text-xs">{(["Critical", "High", "Medium", "Low"] as RiskLevel[]).map((level) => <option key={level}>{level}</option>)}</select><label htmlFor="alert-status" className="sr-only">Change status</label><select id="alert-status" aria-label="Change alert status" value={alert.status} onChange={(event) => changeStatus(event.target.value as ManagedAlertStatus)} className="fg-select max-w-48 text-xs"><option value={alert.status}>{alert.status}</option>{allowedAlertStatusTransitions[alert.status].map((status) => <option key={status} value={status}>{status}</option>)}</select></footer>}
    </section>
  </div>;
}

function Metric({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div className="min-w-0 rounded-lg border border-border bg-background/40 p-3"><p className="text-[8px] text-muted">{label}</p><p className={`mt-2 truncate text-[10px] font-semibold text-primary ${mono ? "font-mono" : ""}`} title={value}>{value}</p></div>;
}

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return <section className="rounded-xl border border-border bg-background/35 p-4"><h3 className="text-[10px] font-semibold text-primary"><span className="mr-2 font-mono text-accent">0{number}</span>{title}</h3><div className="mt-3">{children}</div></section>;
}
