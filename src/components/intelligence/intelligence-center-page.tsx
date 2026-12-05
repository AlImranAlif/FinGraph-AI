"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BrainCircuit, CircleAlert, Network, ShieldCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { alertCategories, type FraudAlertRecord } from "@/data/mock/fraud-alerts";
import { transactions } from "@/data/mock/transactions";
import type { CaseRecord } from "@/types/domain";
import { formatBDT } from "@/lib/format";

type Props = {
  alerts: FraudAlertRecord[];
  cases: CaseRecord[];
  onOpenAlert: (id: string) => void;
  onOpenInvestigation: (id: string) => void;
  onOpenWallet: (id: string) => void;
  onOpenTransaction: (id: string) => void;
  onOpenNetwork: (id: string) => void;
};

const features = [{ name: "Transfer velocity", value: 26 }, { name: "Counterparty count", value: 21 }, { name: "Network proximity", value: 18 }, { name: "Cash-out timing", value: 15 }, { name: "Amount deviation", value: 12 }, { name: "Shared intermediary", value: 8 }];
const falsePositiveExamples = [{ name: "High-volume legitimate use", value: 31 }, { name: "Shared household activity", value: 24 }, { name: "Seasonal transaction peaks", value: 19 }, { name: "Incomplete context", value: 15 }, { name: "Merchant aggregation", value: 11 }];
const simulatedModels = [{ name: "Rule-based demo", precision: 78, recall: 83 }, { name: "LightGBM demo", precision: 88, recall: 79 }, { name: "NetworkX demo", precision: 82, recall: 89 }, { name: "Future GNN", precision: 0, recall: 0 }];
const methods = ["Rule-based detection", "LightGBM classification", "Graph analytics with NetworkX", "Future graph neural network integration"];

export function IntelligenceCenterPage({ alerts: managedAlerts, cases, onOpenAlert, onOpenInvestigation, onOpenWallet, onOpenTransaction, onOpenNetwork }: Props) {
  const [selectedId, setSelectedId] = useState(managedAlerts[0]?.id ?? "");
  const [leftModel, setLeftModel] = useState(simulatedModels[0].name);
  const [rightModel, setRightModel] = useState(simulatedModels[1].name);
  const alert = managedAlerts.find((item) => item.id === selectedId) ?? managedAlerts[0];
  const evidence = useMemo(() => alert ? transactions.filter((item) => item.sender === alert.wallet || item.receiver === alert.wallet).sort((a, b) => b.time.localeCompare(a.time)) : [], [alert]);
  const recentHistory = managedAlerts.flatMap((item) => (item.activityHistory ?? []).map((event) => ({ ...event, alertId: item.id }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const categorySummary = alertCategories.map((category) => ({ category, count: managedAlerts.filter((item) => item.category === category).length }));
  const relatedCase = alert ? cases.find((item) => item.relatedAlertIds.includes(alert.id)) : undefined;
  const incoming = evidence.filter((item) => item.receiver === alert?.wallet);
  const outgoing = evidence.filter((item) => item.sender === alert?.wallet);
  const distinctSenders = new Set(incoming.map((item) => item.sender)).size;
  const distinctRecipients = new Set(outgoing.map((item) => item.receiver)).size;
  const illustrativeScore = Math.min(95, 20 + incoming.length * 5 + distinctSenders * 7 + outgoing.length * 3);
  const explanation = alert ? `Wallet ${alert.wallet} has ${incoming.length} synthetic incoming transfers from ${distinctSenders} distinct sender(s), and ${outgoing.length} outgoing sample transfers to ${distinctRecipients} distinct recipient(s). The pattern is unusual in this synthetic dataset and may warrant further review. It does not trace or establish that the same funds were forwarded.` : "Select an illustrative alert to view its synthetic evidence.";

  return <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
    <PageHeader title="AI Intelligence Center" subtitle="A presentation of planned analytical capabilities using synthetic records and simulated values." action={<span className="rounded-full border border-amber-400/20 px-3 py-1.5 text-[9px] text-amber-200">Demo presentation · no live inference</span>} />
    <Notice text="This center does not run inference. No model has been trained, evaluated, or deployed for this experience. All charts and performance figures are illustrative demo data." />
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{methods.map((method, index) => <article key={method} className="fg-card p-4"><p className="text-[9px] uppercase tracking-wider text-muted">Method {index + 1}</p><h2 className="mt-2 text-xs font-semibold text-primary">{method}</h2><p className="mt-2 text-[9px] leading-4 text-secondary">{index === 0 ? "Human-readable examples derived from synthetic alert fixtures." : "Planned capability; presented for product discussion only."}</p></article>)}</section>
    <section className="grid gap-4 xl:grid-cols-2">
      <Panel title="Detection category summaries"><div className="space-y-2">{categorySummary.map((item) => <div key={item.category} className="flex justify-between gap-3 rounded-lg border border-border bg-background/30 p-3"><span className="text-[9px] text-primary">{item.category}</span><span className="text-[9px] text-secondary">{item.count} demo alerts</span></div>)}</div></Panel>
      <Panel title="Illustrative feature importance"><div role="img" aria-label="Illustrative relative feature importance values for demo detection indicators." className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={features} layout="vertical" margin={{ left: 8, right: 12 }}><CartesianGrid stroke="#27364b" strokeDasharray="3 3" horizontal={false} /><XAxis type="number" domain={[0, 30]} tick={{ fill: "#94a3b8", fontSize: 9 }} /><YAxis type="category" dataKey="name" width={120} tick={{ fill: "#cbd5e1", fontSize: 9 }} /><Tooltip /><Bar dataKey="value" fill="#2dd4bf" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div><p className="text-[8px] text-muted">Illustrative demo data · hypothetical relative weights</p></Panel>
    </section>
    <section className="grid gap-4 xl:grid-cols-2">
      <Panel title="Model comparison · simulated"><div className="grid gap-2 sm:grid-cols-2">{simulatedModels.map((model) => <div key={model.name} className="rounded-lg border border-border bg-background/30 p-3"><p className="text-[10px] font-semibold text-primary">{model.name}</p><p className="mt-1 text-[9px] text-secondary">Precision {model.precision ? `${model.precision}%` : "Unavailable"} · Recall {model.recall ? `${model.recall}%` : "Unavailable"}</p><span className="mt-2 inline-block text-[8px] text-amber-200">Simulated · illustrative demo data</span></div>)}</div><div className="mt-4 grid grid-cols-2 gap-2"><select aria-label="First illustrative model" value={leftModel} onChange={(event) => setLeftModel(event.target.value)} className="fg-select">{simulatedModels.map((item) => <option key={item.name}>{item.name}</option>)}</select><select aria-label="Second illustrative model" value={rightModel} onChange={(event) => setRightModel(event.target.value)} className="fg-select">{simulatedModels.map((item) => <option key={item.name}>{item.name}</option>)}</select></div><p className="mt-2 text-[8px] text-secondary">Comparison: {leftModel} vs {rightModel}. Values are not measured model performance.</p></Panel>
      <Panel title="False-positive analysis · illustrative"><div className="grid gap-3 sm:grid-cols-[160px_1fr] sm:items-center"><div role="img" aria-label="Illustrative false-positive example categories and percentages; not measured outcomes." className="h-40"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={falsePositiveExamples} dataKey="value" nameKey="name" innerRadius={38} outerRadius={65}>{falsePositiveExamples.map((item, index) => <Cell key={item.name} fill={["#2dd4bf", "#60a5fa", "#a78bfa", "#fbbf24", "#fb7185"][index]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><ul className="space-y-2">{falsePositiveExamples.map((item) => <li key={item.name} className="flex justify-between gap-2 text-[9px] text-secondary"><span>{item.name}</span><span>{item.value}%</span></li>)}</ul></div><p className="mt-2 text-[8px] text-muted">Illustrative demo data · not measured alert outcomes.</p></Panel>
    </section>
    <Panel title="Detection history"><div className="space-y-2">{recentHistory.length ? recentHistory.map((event) => <article key={event.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/30 p-3"><div><button type="button" onClick={() => onOpenAlert(event.alertId)} className="font-mono text-[9px] text-teal-300">{event.alertId}</button><p className="mt-1 text-[9px] text-primary">{event.action}</p><p className="text-[8px] text-secondary">{event.details}</p></div><time className="text-[8px] text-muted">{event.at}</time></article>) : <p className="text-[9px] text-secondary">No synthetic history events are available.</p>}</div></Panel>
    <Panel title="Explainability panel"><div className="grid gap-3 sm:grid-cols-[minmax(220px,0.7fr)_minmax(0,1.3fr)]"><label className="text-[9px] text-secondary">Select illustrative detection<select value={alert?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="fg-select mt-1">{managedAlerts.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.category}</option>)}</select></label><div className="rounded-lg border border-border bg-background/30 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[9px] text-teal-300">{alert?.id ?? "No detection selected"}</p><p className="mt-1 text-[10px] text-primary">{alert?.category}</p></div>{alert && <RiskBadge risk={alert.risk} />}</div><p className="mt-3 text-[9px] leading-5 text-secondary">{explanation}</p>{alert && <><p className="mt-2 text-[8px] text-muted">Illustrative risk indicator: {illustrativeScore}/100 · not model confidence or proof of fraud.</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => onOpenWallet(alert.wallet)} className="fg-button fg-button-secondary fg-button-sm">Wallet {alert.wallet}</button><button onClick={() => onOpenAlert(alert.id)} className="fg-button fg-button-secondary fg-button-sm">Related alert</button><button onClick={() => onOpenNetwork(alert.wallet)} className="fg-button fg-button-secondary fg-button-sm"><Network size={11} />Network</button>{relatedCase && <button onClick={() => onOpenInvestigation(relatedCase.id)} className="fg-button fg-button-secondary fg-button-sm">Investigation {relatedCase.id}</button>}</div><div className="mt-3 max-h-40 space-y-1 overflow-auto">{evidence.slice(0, 5).map((item) => <button key={item.id} onClick={() => onOpenTransaction(item.id)} className="block w-full rounded bg-background/40 p-2 text-left font-mono text-[8px] text-teal-300">{item.id} · {item.sender} → {item.receiver} · {formatBDT(item.amount)}</button>)}</div></>}</div></div></Panel>
    <Panel title="Limitations and human review"><div className="grid gap-2 sm:grid-cols-2">{["Records are synthetic and may omit important context.", "Illustrative signals do not establish intent, ownership, coordination, or unlawful activity.", "Thresholds and metrics are interface examples, not calibrated production rules.", "A qualified investigator must review authoritative records before consequential action."].map((item) => <p key={item} className="flex gap-2 rounded-lg border border-border bg-background/25 p-3 text-[9px] leading-4 text-secondary"><CircleAlert size={12} className="mt-0.5 shrink-0 text-amber-300" />{item}</p>)}</div></Panel>
    <p className="flex items-center gap-2 text-[8px] text-muted"><ShieldCheck size={12} />Human review required. This presentation does not make fraud determinations.</p>
  </main>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) { return <section className="fg-card p-4"><h2 className="mb-3 text-xs font-semibold text-primary">{title}</h2>{children}</section>; }
function Notice({ text }: { text: string }) { return <div className="flex gap-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] p-3"><BrainCircuit size={14} className="mt-0.5 shrink-0 text-sky-300" /><p className="text-[9px] leading-5 text-secondary">{text}</p></div>; }
