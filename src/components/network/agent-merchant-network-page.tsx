"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, ExternalLink, Network, Search, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { StatCard } from "@/components/ui/stat-card";
import { NetworkGraphCanvas, type HighlightMode } from "@/components/network/network-graph-canvas";
import { networkExplorerNodes, type NetworkExplorerEdge, type NetworkExplorerNode } from "@/data/mock/network-graph";
import { transactions } from "@/data/mock/transactions";
import { agentDemoRecords } from "@/data/mock/agents";
import { merchantDemoRecords } from "@/data/mock/merchants";
import { formatBDT, formatNumber } from "@/lib/format";
import type { RiskLevel } from "@/types/domain";

type TypeFilter = "All entities" | NetworkExplorerNode["type"];
type DateFilter = "All dates" | "7 days" | "30 days";
const riskLevels: RiskLevel[] = ["Critical", "High", "Medium", "Low"];
const cutoff: Record<Exclude<DateFilter, "All dates">, string> = { "7 days": "2026-11-28", "30 days": "2026-11-05" };

export function AgentMerchantNetworkPage({ onOpenAgent, onOpenMerchant, onOpenWallet, onOpenNetwork }: {
  onOpenAgent: (id: string) => void;
  onOpenMerchant: (id: string) => void;
  onOpenWallet: (id: string) => void;
  onOpenNetwork: (id: string) => void;
}) {
  const [entityType, setEntityType] = useState<TypeFilter>("All entities");
  const [risk, setRisk] = useState("All risk levels");
  const [dateRange, setDateRange] = useState<DateFilter>("All dates");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightMode, setHighlightMode] = useState<HighlightMode>("direct");
  const [resetKey, setResetKey] = useState(0);

  const scopedTransactions = useMemo(() => transactions.filter((tx) => dateRange === "All dates" || tx.time.slice(0, 10) >= cutoff[dateRange]), [dateRange]);
  const scopedGraph = useMemo(() => {
    const ids = new Set(scopedTransactions.flatMap((tx) => [tx.sender, tx.receiver]));
    const nodes = networkExplorerNodes.filter((node) => ids.has(node.id)).map((node) => {
      const linked = scopedTransactions.filter((tx) => tx.sender === node.id || tx.receiver === node.id);
      return { ...node, transactionCount: linked.length, incomingVolume: linked.filter((tx) => tx.receiver === node.id).reduce((sum, tx) => sum + tx.amount, 0), outgoingVolume: linked.filter((tx) => tx.sender === node.id).reduce((sum, tx) => sum + tx.amount, 0), connectedEntityCount: new Set(linked.map((tx) => tx.sender === node.id ? tx.receiver : tx.sender)).size, transactionIds: linked.map((tx) => tx.id) };
    });
    const groups = new Map<string, typeof scopedTransactions>();
    scopedTransactions.forEach((tx) => { const key = `${tx.sender}→${tx.receiver}`; groups.set(key, [...(groups.get(key) ?? []), tx]); });
    const edges: NetworkExplorerEdge[] = [...groups.entries()].map(([key, related]) => {
      const [source, target] = key.split("→");
      const ranks: Record<RiskLevel, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };
      const edgeRisk = related.reduce((best, tx) => ranks[tx.risk] > ranks[best] ? tx.risk : best, "Low" as RiskLevel);
      return { id: `edge-${source}-${target}`, source, target, transactionId: related[0].id, transactionIds: related.map((tx) => tx.id), transactionCount: related.length, amount: related.reduce((sum, tx) => sum + tx.amount, 0), volume: related.reduce((sum, tx) => sum + tx.amount, 0), time: related.map((tx) => tx.time).sort().at(-1) ?? "", risk: edgeRisk, isFlagged: related.some((tx) => tx.status === "Flagged") };
    });
    return { nodes, edges };
  }, [scopedTransactions]);

  const visibleNodeIds = useMemo(() => new Set(scopedGraph.nodes.filter((node) => (entityType === "All entities" || node.type === entityType) && (risk === "All risk levels" || node.risk === risk) && (!query.trim() || node.id.toLowerCase().includes(query.trim().toLowerCase()) || node.label.toLowerCase().includes(query.trim().toLowerCase()))).map((node) => node.id)), [entityType, query, risk, scopedGraph.nodes]);
  const filteredNodes = scopedGraph.nodes.filter((node) => visibleNodeIds.has(node.id));
  const filteredEdges = scopedGraph.edges.filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target));
  const selected = scopedGraph.nodes.find((node) => node.id === selectedId) ?? null;
  const selectedTransactions = selected ? scopedTransactions.filter((tx) => tx.sender === selected.id || tx.receiver === selected.id).sort((a, b) => b.time.localeCompare(a.time)) : [];
  const walletPeers = (id: string) => new Set(scopedTransactions.filter((tx) => tx.sender === id || tx.receiver === id).flatMap((tx) => [tx.sender, tx.receiver]).filter((peer) => peer.startsWith("WAL-") && peer !== id));
  const sharedIntermediaries = useMemo(() => {
    const entities = [...agentDemoRecords.map((item) => item.id), ...merchantDemoRecords.map((item) => item.id)].filter((id) => idsForType(id, scopedGraph.nodes));
    const counts = new Map<string, number>();
    entities.forEach((id) => walletPeersFor(id, scopedTransactions).forEach((walletId) => counts.set(walletId, (counts.get(walletId) ?? 0) + 1)));
    return [...counts.values()].filter((count) => count > 1).length;
  }, [scopedGraph.nodes, scopedTransactions]);
  const totalVolume = scopedTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  const elevatedCount = scopedGraph.nodes.filter((node) => node.risk === "High" || node.risk === "Critical").length;

  const openProfile = (node: NetworkExplorerNode) => {
    if (node.type === "agent") onOpenAgent(node.id);
    else if (node.type === "merchant") onOpenMerchant(node.id);
    else onOpenWallet(node.id);
  };

  return <main className="mx-auto max-w-[1720px] space-y-5 fg-page-padding">
    <PageHeader eyebrow={<><Network size={12} className="text-accent"/><span>Intelligence /</span><span className="text-accent">Entity Network</span></>} title="Agent & Merchant Network" subtitle="Review synthetic transaction relationships across agents, merchants, and connected wallets." action={<span className="rounded-full border border-teal-400/20 bg-teal-400/[0.06] px-3 py-1.5 text-[9px] font-medium text-teal-200">Synthetic demo network</span>}/>
    <div className="flex items-start gap-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] p-4"><Activity size={15} className="mt-0.5 shrink-0 text-sky-300"/><p className="text-[10px] leading-5 text-secondary">All entities, relationships, locations, amounts, dates, and activity cues are synthetic. Illustrative anomalies and risk labels are review aids only; they do not establish common ownership or misconduct.</p></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><StatCard title="Entities in scope" value={formatNumber(filteredNodes.length)} subtitle="Agents, merchants and wallets" icon={Network}/><StatCard title="Wallet intermediaries" value={formatNumber(sharedIntermediaries)} subtitle="Wallets linked to multiple agents or merchants" icon={Users}/><StatCard title="Transaction volume" value={formatBDT(totalVolume)} subtitle={`${formatNumber(scopedTransactions.length)} synthetic records in date range`} icon={ArrowUpRight}/><StatCard title="Elevated labels" value={formatNumber(elevatedCount)} subtitle="Illustrative High or Critical labels" icon={Activity}/></div>
    <section className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_350px]">
      <div className="min-w-0 space-y-3">
        <div className="grid gap-3 rounded-xl border border-border bg-secondary/65 p-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="xl:col-span-2"><span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Find entity</span><span className="relative block"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><input className="fg-input pl-9 text-xs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search wallet, agent or merchant"/></span></label>
          <label><span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Entity type</span><select className="fg-select text-xs" value={entityType} onChange={(event) => setEntityType(event.target.value as TypeFilter)}><option>All entities</option><option value="agent">Agents</option><option value="merchant">Merchants</option><option value="wallet">Wallets</option></select></label>
          <label><span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Illustrative risk</span><select className="fg-select text-xs" value={risk} onChange={(event) => setRisk(event.target.value)}><option>All risk levels</option>{riskLevels.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Transaction date</span><select className="fg-select text-xs" value={dateRange} onChange={(event) => setDateRange(event.target.value as DateFilter)}><option>All dates</option><option>7 days</option><option>30 days</option></select></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[9px] text-secondary"><span>Shared Network Explorer graph · arrows show synthetic transaction direction · edge width reflects volume</span><button type="button" onClick={() => { setEntityType("All entities"); setRisk("All risk levels"); setDateRange("All dates"); setQuery(""); setSelectedId(null); setHighlightMode("direct"); setResetKey((key) => key + 1); }} className="text-teal-300 hover:underline">Reset filters</button></div>
        <NetworkGraphCanvas nodes={filteredNodes} edges={filteredEdges} visibleNodeIds={visibleNodeIds} selectedNodeId={selectedId} suspiciousNodeIds={new Set(filteredNodes.filter((node) => node.risk === "High" || node.risk === "Critical").map((node) => node.id))} suspiciousEdgeIds={new Set(filteredEdges.filter((edge) => edge.isFlagged || edge.risk === "High" || edge.risk === "Critical").map((edge) => edge.id))} highlightedNodeIds={new Set()} highlightedEdgeIds={new Set()} highlightMode={highlightMode} onNodeSelect={(id) => { setSelectedId(id); setHighlightMode("direct"); }} onHighlightModeChange={setHighlightMode} onResetGraph={() => { setSelectedId(null); setResetKey((key) => key + 1); }} resetKey={resetKey}/>
      </div>
      <aside className="space-y-3">
        {selected ? <section className="rounded-xl border border-border bg-background/40 p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-mono text-[9px] text-teal-300">{selected.type.toUpperCase()} · {selected.id}</p><h2 className="mt-1 text-sm font-semibold text-primary">{selected.label}</h2></div><RiskBadge risk={selected.risk}/></div><p className="mt-2 text-[8px] text-muted">Illustrative risk · {selected.transactionCount} synthetic transaction(s)</p><div className="mt-4 grid grid-cols-2 gap-2"><Metric icon={Wallet} label="Connected wallets" value={String(walletPeers(selected.id).size)}/><Metric icon={Network} label="Connected entities" value={String(selected.connectedEntityCount)}/><Metric icon={ArrowDownLeft} label="Incoming volume" value={formatBDT(selected.incomingVolume)}/><Metric icon={ArrowUpRight} label="Outgoing volume" value={formatBDT(selected.outgoingVolume)}/></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => openProfile(selected)} className="fg-button fg-button-primary fg-button-sm">Open {selected.type} profile</button><button type="button" onClick={() => onOpenNetwork(selected.id)} className="fg-button fg-button-secondary fg-button-sm"><ExternalLink size={11}/>Network Explorer</button></div><p className="mt-3 text-[8px] leading-4 text-muted">Relationships show transaction connections in the sample and do not indicate ownership.</p></section> : <section className="rounded-xl border border-border bg-background/40 p-4"><h2 className="text-xs font-semibold text-primary">Select an entity</h2><p className="mt-1 text-[9px] leading-4 text-secondary">Choose an agent, merchant, or wallet in the graph to review its synthetic links, volume, and relationship history.</p></section>}
        <section className="rounded-xl border border-border bg-background/40 p-4"><h3 className="text-xs font-semibold text-primary">Transaction volume by entity</h3><p className="mt-1 text-[8px] text-secondary">Top entities in the current date range · synthetic data</p><div className="mt-3 space-y-2">{[...filteredNodes].sort((a,b) => b.incomingVolume + b.outgoingVolume - (a.incomingVolume + a.outgoingVolume)).slice(0,6).map((node) => { const volume = node.incomingVolume + node.outgoingVolume; const max = Math.max(1, ...filteredNodes.map((item) => item.incomingVolume + item.outgoingVolume)); return <button type="button" key={node.id} onClick={() => setSelectedId(node.id)} className="w-full text-left"><span className="flex justify-between gap-2 text-[8px]"><span className="font-mono text-secondary">{node.id}</span><span className="text-primary">{formatBDT(volume)}</span></span><span className="mt-1 block h-1.5 rounded-full bg-secondary"><span className="block h-1.5 rounded-full bg-teal-400" style={{width: `${Math.max(3, volume/max*100)}%`}}/></span></button>; })}{filteredNodes.length === 0 && <p className="text-[9px] text-muted">No entities match these filters.</p>}</div></section>
        <section className="rounded-xl border border-border bg-background/40 p-4"><h3 className="text-xs font-semibold text-primary">Illustrative activity anomalies</h3><p className="mt-1 text-[8px] text-secondary">Simple synthetic review cues, not findings</p><div className="mt-3 space-y-2">{filteredNodes.filter((node) => node.connectedEntityCount >= 4 || (node.incomingVolume > 0 && node.outgoingVolume > node.incomingVolume * 0.7)).slice(0,4).map((node) => <button key={node.id} onClick={() => setSelectedId(node.id)} className="block w-full rounded-lg border border-amber-400/15 bg-amber-400/[0.035] p-2.5 text-left"><span className="font-mono text-[8px] text-amber-200">{node.id}</span><span className="mt-1 block text-[8px] leading-4 text-secondary">{node.connectedEntityCount >= 4 ? `Multiple direct counterparties (${node.connectedEntityCount}) in the synthetic sample.` : "Outgoing volume is a large share of incoming volume in the sample."}</span></button>)}{!filteredNodes.some((node) => node.connectedEntityCount >= 4 || (node.incomingVolume > 0 && node.outgoingVolume > node.incomingVolume * 0.7)) && <p className="text-[9px] text-muted">No illustrative cue for this filter selection.</p>}</div></section>
      </aside>
    </section>
    <section className="rounded-xl border border-border bg-background/40"><div className="border-b border-border p-4"><h2 className="text-xs font-semibold text-primary">Relationship history</h2><p className="mt-1 text-[8px] text-secondary">Chronological synthetic transactions {selected ? `connected to ${selected.id}` : "in the current filter range"}</p></div><div className="overflow-x-auto"><table className="fg-table min-w-[760px] text-left"><thead className="fg-table-header"><tr>{["Timestamp", "Transaction", "Sender", "Receiver", "Amount", "Relationship", "Demo label"].map((item)=><th key={item} className="px-3 py-2 text-[8px] uppercase tracking-wide">{item}</th>)}</tr></thead><tbody>{(selected ? selectedTransactions : scopedTransactions).slice(0,12).map((tx)=><tr key={tx.id} className="fg-table-row"><td className="whitespace-nowrap px-3 py-2 text-[8px] text-secondary">{tx.time.replace("T", " ").slice(0,16)}</td><td className="px-3 py-2 font-mono text-[8px] text-teal-300">{tx.id}</td><td className="px-3 py-2 font-mono text-[8px] text-primary">{tx.sender}</td><td className="px-3 py-2 font-mono text-[8px] text-primary">{tx.receiver}</td><td className="px-3 py-2 text-[8px] text-primary">{formatBDT(tx.amount)}</td><td className="px-3 py-2 text-[8px] text-secondary">{tx.type}</td><td className="px-3 py-2 text-[8px] text-secondary">{tx.status} · {tx.risk} illustrative</td></tr>)}</tbody></table>{(selected ? selectedTransactions : scopedTransactions).length === 0 && <p className="p-6 text-center text-[9px] text-muted">No sample transactions match this selection.</p>}</div></section>
  </main>;
}

function Metric({ icon: Icon, label, value }: { icon: typeof Wallet; label: string; value: string }) { return <div className="rounded-lg border border-border bg-card/70 p-2.5"><p className="flex items-center gap-1 text-[8px] text-muted"><Icon size={10}/>{label}</p><p className="mt-1 text-[10px] font-semibold text-primary">{value}</p></div>; }
function idsForType(id: string, nodes: NetworkExplorerNode[]) { return nodes.some((node) => node.id === id); }
function walletPeersFor(id: string, records: typeof transactions) { return new Set(records.filter((tx) => tx.sender === id || tx.receiver === id).flatMap((tx) => [tx.sender, tx.receiver]).filter((peer) => peer.startsWith("WAL-") && peer !== id)); }
