"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, CircleHelp, Network, Search, ShieldAlert, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { StatCard } from "@/components/ui/stat-card";
import { networkExplorerEdges, networkExplorerNodes, type NetworkExplorerEdge, type NetworkExplorerNode } from "@/data/mock/network-graph";
import { transactions } from "@/data/mock/transactions";
import { formatBDT, formatNumber } from "@/lib/format";
import type { RiskLevel } from "@/types/domain";
import { NetworkGraphCanvas, type HighlightMode } from "@/components/network/network-graph-canvas";
import { networkPatterns, networkPatternTransactions, type NetworkPatternId } from "@/data/mock/network-patterns";
import { getConnectedAlerts, getInvestigationPaths, getPreviousInvestigations, getSharedIntermediaries, type InvestigationPath } from "@/lib/network-intelligence";

type EntityTypeFilter = "All types" | NetworkExplorerNode["type"];
type RiskFilter = "All risk levels" | RiskLevel;
const riskLevels: RiskLevel[] = ["Critical", "High", "Medium", "Low"];
const entityTypes: NetworkExplorerNode["type"][] = ["wallet", "agent", "merchant"];

function findDirectedCycles(edges: NetworkExplorerEdge[]) {
  const adjacency = new Map<string, NetworkExplorerEdge[]>();
  for (const edge of edges) adjacency.set(edge.source, [...(adjacency.get(edge.source) ?? []), edge]);
  const cycles = new Map<string, NetworkExplorerEdge[]>();
  const starts = [...new Set(edges.flatMap((edge) => [edge.source, edge.target]))];
  for (const start of starts) {
    const walk = (current: string, pathNodes: string[], pathEdges: NetworkExplorerEdge[]) => {
      for (const edge of adjacency.get(current) ?? []) {
        if (edge.target === start && pathNodes.length >= 3) {
          const loop = [...pathEdges, edge];
          cycles.set(loop.map((item) => item.id).sort().join("|"), loop);
        } else if (pathNodes.length < 5 && !pathNodes.includes(edge.target)) {
          walk(edge.target, [...pathNodes, edge.target], [...pathEdges, edge]);
        }
      }
    };
    walk(start, [start], []);
  }
  return [...cycles.values()];
}

function EntityIcon({ type, size = 13 }: { type: NetworkExplorerNode["type"]; size?: number }) {
  if (type === "agent") return <Activity size={size} aria-hidden="true" />;
  if (type === "merchant") return <BriefcaseBusiness size={size} aria-hidden="true" />;
  return <Wallet size={size} aria-hidden="true" />;
}

function entityTypeLabel(type: NetworkExplorerNode["type"]) {
  return type === "wallet" ? "Wallet" : type === "agent" ? "Agent" : "Merchant";
}

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="rounded-xl border border-border bg-background/40 p-4">
    <div className="mb-3"><h3 className="text-xs font-semibold text-primary">{title}</h3>{description && <p className="mt-1 text-[9px] leading-4 text-secondary">{description}</p>}</div>
    {children}
  </section>;
}

export function NetworkExplorerPage({
  initialEntityId,
  onOpenWallet,
  onOpenAlert,
  onOpenTransaction,
  onOpenInvestigation,
}: {
  initialEntityId?: string | null;
  onOpenWallet: (walletId: string) => void;
  onOpenAlert: (alertId: string) => void;
  onOpenTransaction: (transactionId: string) => void;
  onOpenInvestigation: (entityId: string) => void;
}) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialEntityId ?? "WAL-1024");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<EntityTypeFilter>("All types");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("All risk levels");
  const [highlightMode, setHighlightMode] = useState<HighlightMode>("direct");
  const [selectedPatternId, setSelectedPatternId] = useState<NetworkPatternId | "">("");
  const [selectedPathId, setSelectedPathId] = useState("");
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [graphResetKey, setGraphResetKey] = useState(0);
  const directedCycles = useMemo(() => findDirectedCycles(networkExplorerEdges), []);
  const cycleEdges = useMemo(() => new Set(directedCycles.flat().map((edge) => edge.id)), [directedCycles]);
  const suspiciousEdgeIds = useMemo(() => new Set(networkExplorerEdges.filter((edge) => edge.isFlagged || edge.risk === "High" || edge.risk === "Critical").map((edge) => edge.id).concat([...cycleEdges])), [cycleEdges]);
  const suspiciousNodeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const edge of networkExplorerEdges) if (suspiciousEdgeIds.has(edge.id)) { ids.add(edge.source); ids.add(edge.target); }
    return ids;
  }, [suspiciousEdgeIds]);
  const selectedPattern = networkPatterns.find((pattern) => pattern.id === selectedPatternId) ?? null;
  const visibleNodeIds = useMemo(() => new Set(networkExplorerNodes
    .filter((node) => (typeFilter === "All types" || node.type === typeFilter) && (riskFilter === "All risk levels" || node.risk === riskFilter))
    .map((node) => node.id)), [riskFilter, typeFilter]);
  const hasActiveFilters = typeFilter !== "All types" || riskFilter !== "All risk levels";
  const selectedNode = networkExplorerNodes.find((node) => node.id === selectedNodeId) ?? null;
  const investigationPaths = useMemo(() => selectedNode ? getInvestigationPaths(selectedNode.id) : [], [selectedNode]);
  const selectedPath = investigationPaths.find((path) => path.id === selectedPathId) ?? null;
  const highlightedNodeIds = useMemo(() => new Set(selectedPath?.entityIds ?? selectedPattern?.entityIds ?? []), [selectedPath, selectedPattern]);
  const highlightedEdgeIds = useMemo(() => new Set(selectedPath?.steps.map((step) => step.edgeId) ?? selectedPattern?.steps.map((step) => step.edgeId) ?? []), [selectedPath, selectedPattern]);
  const matchingNodes = query.trim() ? networkExplorerNodes.filter((node) => node.id.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6) : [];
  const selectedRelationships = selectedNode ? networkExplorerEdges.filter((edge) => edge.source === selectedNode.id || edge.target === selectedNode.id) : [];
  const connectedEntities = selectedNode ? [...new Map(selectedRelationships.map((edge) => {
    const id = edge.source === selectedNode.id ? edge.target : edge.source;
    return [id, networkExplorerNodes.find((node) => node.id === id)];
  }).filter((entry): entry is [string, NetworkExplorerNode] => entry[1] !== undefined)).values()] : [];
  const sharedIntermediaries = selectedNode ? getSharedIntermediaries(selectedNode.id) : [];
  const connectedAlerts = selectedNode ? getConnectedAlerts(selectedNode.id, connectedEntities.map((node) => node.id)) : [];
  const previousInvestigations = selectedNode ? getPreviousInvestigations(selectedNode.id, connectedEntities.map((node) => node.id)) : [];
  const selectedTransactions = selectedNode ? selectedNode.transactionIds.map((id) => transactions.find((transaction) => transaction.id === id)).filter((item): item is (typeof transactions)[number] => item !== undefined).sort((a, b) => b.time.localeCompare(a.time)) : [];
  const nodeCycleCount = selectedNode ? directedCycles.filter((cycle) => cycle.some((edge) => edge.source === selectedNode.id || edge.target === selectedNode.id)).length : 0;

  const chooseNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setSelectedPathId("");
    if (highlightMode === "path") setHighlightMode("direct");
    setProfileExpanded(false);
  };

  const handleGraphNodeSelect = (nodeId: string | null) => {
    if (nodeId) {
      chooseNode(nodeId);
      return;
    }
    setSelectedNodeId(null);
    setSelectedPathId("");
    setProfileExpanded(false);
    if (highlightMode === "path") setHighlightMode("none");
  };

  const choosePattern = (patternId: NetworkPatternId | "") => {
    setSelectedPatternId(patternId);
    setSelectedPathId("");
    if (!patternId) return;
    const pattern = networkPatterns.find((item) => item.id === patternId);
    if (pattern) {
      setSelectedNodeId(pattern.entityIds[0] ?? null);
      setProfileExpanded(false);
      setHighlightMode("pattern");
    }
  };

  const clearPatternHighlight = () => {
    setSelectedPatternId("");
    setHighlightMode("none");
  };

  const chooseInvestigationPath = (path: InvestigationPath) => {
    setSelectedPathId(path.id);
    setSelectedPatternId("");
    setHighlightMode("path");
  };

  const clearSelectedPath = () => {
    setSelectedPathId("");
    setHighlightMode("none");
  };

  const resetGraph = () => {
    setSelectedPatternId("");
    setSelectedPathId("");
    setQuery("");
    setTypeFilter("All types");
    setRiskFilter("All risk levels");
    setSelectedNodeId(initialEntityId ?? "WAL-1024");
    setProfileExpanded(false);
    setHighlightMode("direct");
    setGraphResetKey((key) => key + 1);
  };

  const clearFilters = () => {
    setTypeFilter("All types");
    setRiskFilter("All risk levels");
  };

  return <main className="mx-auto max-w-[1720px] space-y-5 fg-page-padding">
    <PageHeader
      eyebrow={<><Network size={12} className="text-accent" /><span>Monitoring /</span><span className="text-accent">Network Explorer</span></>}
      title="Network Explorer"
      subtitle="Explore directed transaction relationships across the synthetic MFS sample."
      action={<span className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/[0.06] px-3 py-1.5 text-[9px] font-medium text-teal-200"><span className="size-1.5 rounded-full bg-teal-300" />Synthetic demo network</span>}
    />

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard title="Entities in sample" value={formatNumber(networkExplorerNodes.length)} subtitle="Wallets, agents and merchants" icon={Network} />
      <StatCard title="Directed relationships" value={formatNumber(networkExplorerEdges.length)} subtitle="Aggregated from transaction records" icon={Activity} />
      <StatCard title="Illustrative elevated paths" value={formatNumber(suspiciousEdgeIds.size)} subtitle="Flagged, high/critical labels or cycle edges" icon={ShieldAlert} />
      <StatCard title="Possible directed loops" value={formatNumber(directedCycles.length)} subtitle="Three to five entity hops in the sample" icon={CircleHelp} />
    </div>

    <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="min-w-0 space-y-3">
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-secondary/65 p-3 md:grid-cols-[minmax(240px,1fr)_190px_190px]">
          <div className="relative">
            <label htmlFor="network-entity-search" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Search entity ID</label>
            <div className="relative"><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input id="network-entity-search" className="fg-input pl-9 text-xs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="WAL-1024, AGT-0041..." autoComplete="off" /></div>
            {matchingNodes.length > 0 && <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-xl" role="listbox" aria-label="Matching entities">{matchingNodes.map((node) => <button type="button" role="option" aria-selected={selectedNodeId === node.id} key={node.id} onClick={() => chooseNode(node.id)} className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-white/5"><span className="flex items-center gap-2 font-mono text-[10px] text-primary"><EntityIcon type={node.type} />{node.id}</span><RiskBadge risk={node.risk} /></button>)}</div>}
            {query.trim() && matchingNodes.length === 0 && <p className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-card p-3 text-[10px] text-secondary">No entity ID matches “{query}”.</p>}
          </div>
          <div><label htmlFor="network-type-filter" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Entity type</label><select id="network-type-filter" className="fg-select text-xs" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as EntityTypeFilter)}><option>All types</option>{entityTypes.map((type) => <option key={type} value={type}>{entityTypeLabel(type)}s</option>)}</select></div>
          <div><label htmlFor="network-risk-filter" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Risk classification</label><select id="network-risk-filter" className="fg-select text-xs" value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}><option>All risk levels</option>{riskLevels.map((risk) => <option key={risk}>{risk}</option>)}</select></div>
          <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-3"><p aria-live="polite" className="text-[9px] text-secondary">{visibleNodeIds.size} of {networkExplorerNodes.length} entities match the current filters{selectedNode && !visibleNodeIds.has(selectedNode.id) ? " · selected entity pinned for context" : ""}</p><button type="button" onClick={clearFilters} disabled={!hasActiveFilters} title="Show every entity type and risk level" className="fg-button fg-button-ghost fg-button-sm disabled:cursor-not-allowed disabled:opacity-45">Clear filters</button></div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[9px] text-secondary">
            <span className="font-semibold uppercase tracking-wider text-muted">Graph legend</span>
            <span title="Wallet entity shape" className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-teal-300 bg-teal-900" />Wallet</span>
            <span title="Agent entity shape" className="inline-flex items-center gap-1.5"><span className="mx-0.5 size-2.5 rotate-45 border-2 border-blue-300 bg-blue-900" />Agent</span>
            <span title="Merchant entity shape" className="inline-flex items-center gap-1.5"><span className="size-3 border-2 border-amber-300 bg-amber-900 [clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)]" />Merchant</span>
            <span className="h-3 border-l border-border" aria-hidden="true" />
            {riskLevels.map((risk) => <span key={risk} className="inline-flex items-center gap-1.5" title={risk + " illustrative entity border and relationship color"}><span className={"size-3 rounded-full border-2 bg-transparent " + (risk === "Critical" ? "border-red-500" : risk === "High" ? "border-orange-400" : risk === "Medium" ? "border-amber-400" : "border-teal-400")} />{risk}</span>)}
            <span title="Flagged sample transaction relationship" className="inline-flex items-center gap-1.5"><span className="w-5 border-t border-dashed border-red-400" />Flagged edge</span>
          </div>
          <p className="text-[9px] text-muted">Edge width represents combined BDT volume · arrows show transfer direction</p>
        </div>

        <p className="flex items-start gap-2 rounded-lg border border-teal-400/15 bg-teal-400/[0.04] px-3 py-2.5 text-[10px] leading-4 text-secondary">
          <Network size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-teal-300" />
          <span><strong className="font-semibold text-primary">Explore the graph:</strong> click a node to update the intelligence panel; drag to reposition; use zoom, fit, and connection controls above. Select listed alerts or transactions to open their synthetic records.</span>
        </p>

        <NetworkGraphCanvas
          nodes={networkExplorerNodes}
          edges={networkExplorerEdges}
          visibleNodeIds={visibleNodeIds}
          selectedNodeId={selectedNodeId}
          suspiciousNodeIds={suspiciousNodeIds}
          suspiciousEdgeIds={suspiciousEdgeIds}
          highlightedNodeIds={highlightedNodeIds}
          highlightedEdgeIds={highlightedEdgeIds}
          highlightMode={highlightMode}
          onNodeSelect={handleGraphNodeSelect}
          onHighlightModeChange={setHighlightMode}
          onResetGraph={resetGraph}
          resetKey={graphResetKey}
        />
        <p className="px-1 text-[9px] leading-4 text-muted">High or Critical labels and directed cycles are simple review cues derived from synthetic records. They are not findings, predictions, or proof of fraud.</p>
      </section>

      <aside className="space-y-3 2xl:sticky 2xl:top-20">
        <Panel title="Pattern explorer" description="Select a predefined synthetic relationship pattern to highlight its path in the graph.">
          <label htmlFor="network-pattern-selector" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Illustrative pattern</label>
          <select id="network-pattern-selector" className="fg-select text-xs" value={selectedPatternId} onChange={(event) => choosePattern(event.target.value as NetworkPatternId | "")}>
            <option value="">Select a demo pattern</option>
            {networkPatterns.map((pattern) => <option key={pattern.id} value={pattern.id}>{pattern.label}</option>)}
          </select>
          {selectedPattern ? <div className="mt-3 space-y-3" aria-live="polite">
            <div className="rounded-lg border border-violet-400/20 bg-violet-400/[0.05] p-3">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-violet-200">Demo pattern · not a finding</p>
              <p className="mt-2 text-[10px] leading-5 text-secondary">{selectedPattern.explanation}</p>
              <p className="mt-2 border-t border-violet-300/10 pt-2 text-[9px] leading-4 text-muted"><span className="font-semibold text-secondary">Transparent rule:</span> {selectedPattern.demoRule}</p>
            </div>

            <div>
              <p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted">Highlighted directed path</p>
              <ol className="space-y-1.5">{selectedPattern.steps.map((step, index) => <li key={step.edgeId} className="rounded-lg border border-violet-400/15 bg-card p-2.5">
                <p className="text-[8px] uppercase tracking-wider text-violet-200">Step {index + 1}</p>
                <p className="mt-1 font-mono text-[9px] leading-4 text-primary">{step.source} <span className="text-violet-300">→</span> {step.target}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">{step.transactionIds.map((id) => <button type="button" key={id} onClick={() => onOpenTransaction(id)} className="rounded border border-border px-1.5 py-1 font-mono text-[8px] text-accent hover:border-accent/50 hover:underline">{id}</button>)}</div>
              </li>)}</ol>
            </div>

            <div><p className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted">Related entities</p><div className="flex flex-wrap gap-1.5">{selectedPattern.entityIds.map((entityId) => <button type="button" key={entityId} onClick={() => chooseNode(entityId)} className="rounded-md border border-border bg-card px-2 py-1 font-mono text-[8px] text-primary hover:border-violet-300/50">{entityId}</button>)}</div></div>

            <div><p className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted">Related transactions</p><div className="max-h-40 space-y-1 overflow-y-auto">{selectedPattern.transactionIds.map((id) => {
              const transaction = networkPatternTransactions.get(id);
              if (!transaction) return null;
              return <button type="button" key={id} onClick={() => onOpenTransaction(id)} className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-2 py-2 text-left hover:border-[#3B536B]"><span className="min-w-0"><span className="block font-mono text-[8px] text-accent">{transaction.id}</span><span className="mt-1 block truncate text-[8px] text-secondary">{transaction.sender} → {transaction.receiver}</span></span><span className="shrink-0 text-right"><span className="block text-[8px] text-primary">{formatBDT(transaction.amount)}</span><span className="mt-0.5 block text-[7px] text-muted">{transaction.time}</span></span></button>;
            })}</div></div>
          </div> : <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-[9px] leading-4 text-secondary">Choose a pattern to see its synthetic path, related entities, transactions, and display rule.</p>}
          <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
            <button type="button" disabled={!selectedPattern} onClick={clearPatternHighlight} className="fg-button fg-button-secondary fg-button-sm disabled:cursor-not-allowed disabled:opacity-45">Clear highlighting</button>
            <button type="button" onClick={resetGraph} className="fg-button fg-button-ghost fg-button-sm">Reset graph</button>
          </div>
        </Panel>
        <Panel title="Investigation path view" description="Select a related path to highlight its directed relationships and inspect the synthetic records behind each hop.">
          <label htmlFor="investigation-path-selector" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-muted">Related illustrative paths</label>
          {investigationPaths.length ? <>
            <select id="investigation-path-selector" className="fg-select text-xs" value={selectedPathId} onChange={(event) => {
              const path = investigationPaths.find((item) => item.id === event.target.value);
              if (path) chooseInvestigationPath(path);
            }}>
              <option value="">Choose a path to inspect</option>
              {investigationPaths.map((path) => <option key={path.id} value={path.id}>{path.title} · {path.entityIds[0]} → {path.entityIds[path.entityIds.length - 1]}</option>)}
            </select>
            <div className="mt-2 flex flex-wrap gap-1.5">{investigationPaths.slice(0, 5).map((path, index) => <button type="button" key={path.id} onClick={() => chooseInvestigationPath(path)} aria-pressed={selectedPathId === path.id} className={"rounded-md border px-2 py-1 text-[8px] " + (selectedPathId === path.id ? "border-violet-300/50 bg-violet-400/10 text-violet-200" : "border-border bg-card text-secondary hover:border-violet-300/30")}>Path {index + 1} · {path.hopCount} hops</button>)}</div>
          </> : <p className="rounded-lg border border-dashed border-border p-3 text-[9px] leading-4 text-secondary">No multi-hop path with an illustrative elevated transaction label is connected to this entity in the current sample.</p>}

          {selectedPath && <div className="mt-3 space-y-3" aria-live="polite">
            <div className="rounded-lg border border-violet-400/20 bg-violet-400/[0.05] p-3">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-violet-200">Selected relationship path · synthetic demo</p>
              <p className="mt-2 text-[9px] leading-5 text-secondary">This is a directed connection route across sample records. Edges may be from different dates; a connected path is not necessarily a single chronological fund journey.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-border bg-card p-2"><p className="text-[8px] text-muted">Source entity</p><button type="button" onClick={() => chooseNode(selectedPath.entityIds[0])} className="mt-1 font-mono text-[9px] text-accent hover:underline">{selectedPath.entityIds[0]}</button></div>
                <div className="rounded-md border border-border bg-card p-2"><p className="text-[8px] text-muted">Destination entity</p><button type="button" onClick={() => chooseNode(selectedPath.entityIds[selectedPath.entityIds.length - 1])} className="mt-1 font-mono text-[9px] text-accent hover:underline">{selectedPath.entityIds[selectedPath.entityIds.length - 1]}</button></div>
                <div className="rounded-md border border-border bg-card p-2"><p className="text-[8px] text-muted">Number of hops</p><p className="mt-1 text-[10px] font-semibold text-primary">{selectedPath.hopCount}</p></div>
                <div className="rounded-md border border-border bg-card p-2"><p className="text-[8px] text-muted">Total flow amount</p><p className="mt-1 truncate text-[10px] font-semibold text-primary">{formatBDT(selectedPath.totalFlowAmount)}</p></div>
              </div>
              <div className="mt-2"><p className="text-[8px] text-muted">Intermediate entities</p><div className="mt-1 flex flex-wrap items-center gap-1.5">{selectedPath.entityIds.slice(1, -1).length ? selectedPath.entityIds.slice(1, -1).map((entityId, index) => <span key={entityId + index} className="inline-flex items-center gap-1"><button type="button" onClick={() => chooseNode(entityId)} className="font-mono text-[8px] text-accent hover:underline">{entityId}</button>{index < selectedPath.entityIds.slice(1, -1).length - 1 && <span className="text-[8px] text-muted">→</span>}</span>) : <span className="text-[8px] text-muted">None · direct connection</span>}</div></div>
            </div>

            <ol className="space-y-2">{selectedPath.steps.map((step, index) => <li key={step.edgeId} className="rounded-lg border border-violet-400/15 bg-card p-2.5">
              <div className="flex items-center justify-between gap-2"><p className="text-[8px] font-semibold uppercase tracking-wider text-violet-200">Hop {index + 1}</p><span className="font-mono text-[8px] text-secondary">{step.transactions.length} transaction(s)</span></div>
              <p className="mt-1 font-mono text-[9px] leading-4 text-primary">{step.source} <span className="text-violet-300">→</span> {step.target}</p>
              {step.transactions.map((transaction) => <button type="button" key={transaction.id} onClick={() => onOpenTransaction(transaction.id)} className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-md border border-border bg-secondary/60 px-2 py-1.5 text-left hover:border-violet-300/30"><span className="font-mono text-[8px] text-accent">{transaction.id}</span><span className="text-[8px] text-primary">{formatBDT(transaction.amount)}</span><span className="text-[8px] text-muted">{transaction.time}</span></button>)}
            </li>)}</ol>

            <div><p className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted">Related entities</p><div className="flex flex-wrap gap-1.5">{[...new Set(selectedPath.entityIds)].map((entityId) => <button type="button" key={entityId} onClick={() => chooseNode(entityId)} className="rounded-md border border-border bg-card px-2 py-1 font-mono text-[8px] text-primary hover:border-violet-300/50">{entityId}</button>)}</div></div>
          </div>}
          <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
            <button type="button" disabled={!selectedPath} onClick={clearSelectedPath} className="fg-button fg-button-secondary fg-button-sm disabled:cursor-not-allowed disabled:opacity-45">Clear selected path</button>
          </div>
        </Panel>
        {selectedNode ? <>
          <section className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border bg-secondary/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={"flex size-9 shrink-0 items-center justify-center rounded-lg " + (selectedNode.type === "wallet" ? "bg-teal-400/10 text-teal-300" : selectedNode.type === "agent" ? "bg-blue-400/10 text-blue-300" : "bg-amber-400/10 text-amber-300")}><EntityIcon type={selectedNode.type} size={16} /></span>
                  <div className="min-w-0"><p className="text-[9px] uppercase tracking-wider text-muted">{entityTypeLabel(selectedNode.type)} intelligence</p><h2 className="mt-1 truncate font-mono text-sm font-semibold text-primary">{selectedNode.id}</h2></div>
                </div>
                <RiskBadge risk={selectedNode.risk} />
              </div>
              <p className="mt-3 text-[10px] leading-5 text-secondary">{selectedNode.label} · synthetic entity record. The risk label and score are illustrative demo fields.</p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border">
              <div title="Illustrative score from the wallet mock profile or a fixed mapping of the highest linked transaction label for non-wallet entities." className="bg-card p-3"><p className="text-[9px] text-muted">Illustrative risk score</p><p className="mt-1.5 text-lg font-semibold text-primary">{selectedNode.riskScore}<span className="text-[10px] text-secondary"> / 100</span></p></div>
              <div title="Number of shared transaction records involving this entity." className="bg-card p-3"><p className="text-[9px] text-muted">Transactions</p><p className="mt-1.5 text-lg font-semibold text-primary">{formatNumber(selectedNode.transactionCount)}</p></div>
              <div title="Distinct entities connected by at least one directed transaction." className="bg-card p-3"><p className="text-[9px] text-muted">Connected entities</p><p className="mt-1.5 text-lg font-semibold text-primary">{formatNumber(selectedNode.connectedEntityCount)}</p></div>
              <div title="Synthetic alert fixtures directly naming this entity or its direct connections." className="bg-card p-3"><p className="text-[9px] text-muted">Connected alerts</p><p className="mt-1.5 text-lg font-semibold text-primary">{formatNumber(connectedAlerts.length)}</p></div>
            </div>
            <div className="space-y-3 p-4">
              <div><div className="flex items-center justify-between gap-2 text-[10px]"><span className="inline-flex items-center gap-1.5 text-secondary"><ArrowDownLeft size={12} className="text-teal-300" />Incoming volume</span><strong className="text-primary">{formatBDT(selectedNode.incomingVolume)}</strong></div><div className="mt-1 h-1 rounded-full bg-border"><div className="h-full rounded-full bg-teal-400" style={{ width: (selectedNode.incomingVolume + selectedNode.outgoingVolume ? selectedNode.incomingVolume / (selectedNode.incomingVolume + selectedNode.outgoingVolume) * 100 : 0) + "%" }} /></div></div>
              <div><div className="flex items-center justify-between gap-2 text-[10px]"><span className="inline-flex items-center gap-1.5 text-secondary"><ArrowUpRight size={12} className="text-amber-300" />Outgoing volume</span><strong className="text-primary">{formatBDT(selectedNode.outgoingVolume)}</strong></div><div className="mt-1 h-1 rounded-full bg-border"><div className="h-full rounded-full bg-amber-400" style={{ width: (selectedNode.incomingVolume + selectedNode.outgoingVolume ? selectedNode.outgoingVolume / (selectedNode.incomingVolume + selectedNode.outgoingVolume) * 100 : 0) + "%" }} /></div></div>
              <p className="text-[9px] leading-4 text-muted">Directional totals sum linked synthetic transaction amounts. They are not account balances.</p>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border p-3">
              <button type="button" onClick={() => selectedNode.type === "wallet" ? onOpenWallet(selectedNode.id) : setProfileExpanded((value) => !value)} className="fg-button fg-button-secondary fg-button-sm">{profileExpanded && selectedNode.type !== "wallet" ? "Hide profile details" : "View entity profile"}</button>
              <button type="button" disabled={!selectedTransactions.length} onClick={() => selectedTransactions[0] && onOpenTransaction(selectedTransactions[0].id)} className="fg-button fg-button-secondary fg-button-sm disabled:cursor-not-allowed disabled:opacity-45">View related transactions</button>
              <button type="button" onClick={() => onOpenInvestigation(selectedNode.id)} className="fg-button fg-button-primary fg-button-sm"><BriefcaseBusiness size={12} />Open investigation</button>
            </div>
          </section>

          {profileExpanded && selectedNode.type !== "wallet" && <Panel title="Synthetic entity profile" description="Profile preview built from linked sample transactions.">
            <div className="space-y-2 text-[10px] text-secondary"><p>Type: <span className="text-primary">{entityTypeLabel(selectedNode.type)}</span></p><p>Risk explanation uses the highest illustrative risk label among {selectedNode.transactionCount} linked transaction record(s).</p><p>Connected entities: {connectedEntities.map((node) => node.id).join(", ") || "None"}</p><div className="border-t border-border pt-2"><p className="font-medium text-primary">Recent sample transactions</p>{selectedTransactions.slice(0, 4).map((transaction) => <button type="button" key={transaction.id} onClick={() => onOpenTransaction(transaction.id)} className="mt-2 flex w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-2 py-2 text-left hover:border-[#3B536B]"><span className="font-mono text-[9px] text-accent">{transaction.id}</span><span className="text-[9px] text-primary">{formatBDT(transaction.amount)}</span></button>)}</div></div>
          </Panel>}

          <Panel title="Detection explanations" description="Transparent descriptions of fixture labels and linked sample records; not model output.">
            <ul className="space-y-2">{selectedNode.detectionExplanations.map((explanation) => <li key={explanation} className="flex items-start gap-2 text-[9px] leading-4 text-secondary"><CircleHelp size={11} className="mt-0.5 shrink-0 text-accent" />{explanation}</li>)}
              {nodeCycleCount > 0 && <li className="flex items-start gap-2 text-[9px] leading-4 text-secondary"><CircleHelp size={11} className="mt-0.5 shrink-0 text-amber-300" />Appears in {nodeCycleCount} directed cycle(s) in the current synthetic graph; this rule does not establish suspicious intent.</li>}
              {!selectedNode.detectionExplanations.some((item) => item.includes("Flagged") || item.includes("High or Critical")) && nodeCycleCount === 0 && <li className="text-[9px] text-secondary">No linked flagged, high/critical-labelled, or cycle context in this sample.</li>}
            </ul>
          </Panel>

          <Panel title="Direct relationships" description="Select a connected entity to focus the graph and update this panel.">
            {connectedEntities.length ? <div className="max-h-48 space-y-1.5 overflow-y-auto">{connectedEntities.map((node) => {
              const relationship = selectedRelationships.find((edge) => edge.source === node.id || edge.target === node.id);
              const direction = relationship?.source === selectedNode.id ? "Outgoing" : "Incoming";
              return <button key={node.id} type="button" onClick={() => chooseNode(node.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-left hover:border-[#3B536B]"><span className="min-w-0"><span className="flex items-center gap-1.5 font-mono text-[9px] text-primary"><EntityIcon type={node.type} size={11} />{node.id}</span><span className="mt-1 block text-[8px] text-muted">{direction} · {relationship?.transactionCount ?? 0} txn · {formatBDT(relationship?.volume ?? 0)}</span></span><RiskBadge risk={node.risk} /></button>;
            })}</div> : <p className="text-[10px] text-secondary">No transaction relationships in the sample.</p>}
          </Panel>

          <Panel title="Shared intermediaries" description="Entities that connect two or more of this entity’s direct counterparties in the synthetic graph.">
            {sharedIntermediaries.length ? <div className="space-y-2">{sharedIntermediaries.slice(0, 6).map((shared) => <article key={shared.intermediaryId + shared.connectedEntityIds.join("-")} className="rounded-lg border border-border bg-card p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><button type="button" onClick={() => chooseNode(shared.intermediaryId)} className="font-mono text-[9px] font-semibold text-accent hover:underline">{shared.intermediaryId}</button><span className="text-[8px] text-muted">shared connection</span></div><p className="mt-1 text-[8px] leading-4 text-secondary">{shared.connectedEntityIds.join(" · ")}</p></article>)}</div> : <p className="text-[10px] text-secondary">No shared intermediary was found among direct connections in this sample.</p>}
          </Panel>

          <Panel title="Incoming and outgoing transactions" description="Transaction-level sample records involving the selected entity; open a record for its details.">
            {selectedTransactions.length ? <div className="max-h-72 space-y-1.5 overflow-y-auto">{selectedTransactions.map((transaction) => {
              const incoming = transaction.receiver === selectedNode.id;
              const counterpartyId = incoming ? transaction.sender : transaction.receiver;
              return <button type="button" key={transaction.id} onClick={() => onOpenTransaction(transaction.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5 text-left hover:border-[#3B536B]"><span className="min-w-0"><span className="flex items-center gap-1.5 text-[8px] text-secondary">{incoming ? <ArrowDownLeft size={10} className="text-teal-300" /> : <ArrowUpRight size={10} className="text-amber-300" />}{incoming ? "Incoming" : "Outgoing"} · <span className="font-mono">{counterpartyId}</span></span><span className="mt-1 block font-mono text-[8px] text-accent">{transaction.id} · {transaction.time}</span></span><span className="shrink-0 text-right"><span className="block text-[9px] text-primary">{formatBDT(transaction.amount)}</span><RiskBadge risk={transaction.risk} /></span></button>;
            })}</div> : <p className="text-[10px] text-secondary">No transaction records involve this entity in the current sample.</p>}
          </Panel>

          <Panel title="Connected alerts" description="Alerts naming this entity or one of its direct wallet connections.">
            {connectedAlerts.length ? <div className="space-y-1.5">{connectedAlerts.map((alert) => <button type="button" key={alert.id} onClick={() => onOpenAlert(alert.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5 text-left hover:border-[#3B536B]"><span className="min-w-0"><span className="block font-mono text-[9px] text-accent">{alert.id}</span><span className="mt-1 block truncate text-[9px] text-primary">{alert.title}</span><span className="mt-1 block text-[8px] text-muted">{alert.viaEntity ? "Connected via " + alert.viaEntity : "Directly linked"}</span></span><RiskBadge risk={alert.risk} /></button>)}</div> : <p className="text-[10px] text-secondary">No synthetic alert fixture is directly or indirectly linked to this entity.</p>}
          </Panel>

          <Panel title="Previous investigations" description="Synthetic case records that name this entity or one of its direct wallet connections.">
            {previousInvestigations.length ? <div className="space-y-1.5">{previousInvestigations.map((record) => <article key={record.id} className="rounded-lg border border-border bg-card p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[9px] text-accent">{record.id}</p><p className="mt-1 text-[9px] font-medium text-primary">{record.title}</p></div><RiskBadge risk={record.priority} /></div><p className="mt-1 text-[8px] text-secondary">Status: {record.status}{record.viaEntity ? " · connected via " + record.viaEntity : " · directly linked"}</p></article>)}</div> : <p className="text-[10px] text-secondary">No synthetic investigation record is linked to this entity or its direct wallet connections.</p>}
          </Panel>
          <p className="px-1 text-[9px] leading-4 text-muted">Risk classifications, alert records, transaction labels, and possible paths are synthetic decision-support examples only.</p>
        </> : <Panel title="Entity intelligence" description="Select a graph node to inspect its synthetic profile."><p className="text-[10px] text-secondary">No entity selected.</p></Panel>}
      </aside>
    </div>
  </main>;
}
