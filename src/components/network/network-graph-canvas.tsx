"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape, { type Core, type Layouts } from "cytoscape";
import { Eye, EyeOff, LocateFixed, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import type { NetworkExplorerEdge, NetworkExplorerNode } from "@/data/mock/network-graph";

export type HighlightMode = "direct" | "suspicious" | "pattern" | "path" | "none";
const EMPTY_IDS = new Set<string>();
const COSE_LAYOUT_OPTIONS = {
  name: "cose" as const,
  animate: false,
  fit: true,
  padding: 46,
  nodeRepulsion: 12000,
  idealEdgeLength: 145,
  edgeElasticity: 80,
  gravity: 0.18,
  randomize: false,
};

export function NetworkGraphCanvas({
  nodes,
  edges,
  visibleNodeIds,
  selectedNodeId,
  suspiciousNodeIds,
  suspiciousEdgeIds,
  highlightedNodeIds,
  highlightedEdgeIds,
  highlightMode,
  onNodeSelect,
  onHighlightModeChange,
  onResetGraph,
  resetKey,
  compact = false,
}: {
  nodes: NetworkExplorerNode[];
  edges: NetworkExplorerEdge[];
  visibleNodeIds: Set<string>;
  selectedNodeId: string | null;
  suspiciousNodeIds: Set<string>;
  suspiciousEdgeIds: Set<string>;
  highlightedNodeIds: Set<string>;
  highlightedEdgeIds: Set<string>;
  highlightMode: HighlightMode;
  onNodeSelect: (nodeId: string | null) => void;
  onHighlightModeChange: (mode: HighlightMode) => void;
  onResetGraph: () => void;
  resetKey: number;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const activeLayoutRef = useRef<Layouts | null>(null);
  const onNodeSelectRef = useRef(onNodeSelect);
  const [expandedState, setExpandedState] = useState<{ key: number; ids: Set<string> }>({ key: 0, ids: EMPTY_IDS });
  const expandedIds = expandedState.key === resetKey ? expandedState.ids : EMPTY_IDS;
  const [edgeHint, setEdgeHint] = useState("");
  const [graphReady, setGraphReady] = useState(false);
  const [containerSizeReady, setContainerSizeReady] = useState(false);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const initialPositions = useMemo(() => new Map(nodes.map((node, index) => {
    const angle = (index / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    const radius = Math.max(220, nodes.length * 15);
    return [node.id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }] as const;
  })), [nodes]);
  const elements = useMemo(() => {
    const maxVolume = Math.max(1, ...edges.map((edge) => edge.volume));
    const maxCount = Math.max(1, ...nodes.map((node) => node.transactionCount));
    const nodeElements = nodes.map((node) => ({
      data: { id: node.id, label: node.id, type: node.type, risk: node.risk, riskScore: node.riskScore, transactionCount: node.transactionCount, size: 30 + node.transactionCount / maxCount * 18 },
      classes: "risk-" + node.risk.toLowerCase(),
      position: initialPositions.get(node.id),
    }));
    const edgeElements = edges.map((edge) => ({
      data: { id: edge.id, source: edge.source, target: edge.target, volume: edge.volume, transactionCount: edge.transactionCount, risk: edge.risk, flagged: edge.isFlagged, lineWidth: 1.5 + edge.volume / maxVolume * 5.5 },
      classes: ["risk-" + edge.risk.toLowerCase(), edge.isFlagged ? "is-flagged" : ""].filter(Boolean).join(" "),
    }));
    return [...nodeElements, ...edgeElements];
  }, [edges, initialPositions, nodes]);

  useEffect(() => {
    onNodeSelectRef.current = onNodeSelect;
  }, [onNodeSelect]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const checkSize = () => {
      if (container.clientWidth > 0 && container.clientHeight > 0) setContainerSizeReady(true);
    };
    const initialSizeFrame = requestAnimationFrame(checkSize);
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(checkSize);
      observer.observe(container);
      return () => { cancelAnimationFrame(initialSizeFrame); observer.disconnect(); };
    }
    window.addEventListener("resize", checkSize);
    return () => { cancelAnimationFrame(initialSizeFrame); window.removeEventListener("resize", checkSize); };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !containerSizeReady || cyRef.current) return;
    if (!nodes.length) {
      const readyFrame = requestAnimationFrame(() => setGraphReady(true));
      return () => cancelAnimationFrame(readyFrame);
    }
    let disposed = false;
    const cy = cytoscape({
      container,
      elements,
      minZoom: 0.25,
      maxZoom: 2.8,
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      style: [
        { selector: "node", style: { label: "data(label)", width: "data(size)", height: "data(size)", "background-color": "#0f766e", "border-width": 2, "border-color": "#64748b", color: "#f1f5f9", "font-size": 10, "font-weight": 700, "text-outline-color": "#0b1220", "text-outline-width": 2, "text-background-color": "#0b1220", "text-background-opacity": 0.9, "text-background-padding": "2px", "text-background-shape": "roundrectangle", "text-valign": "bottom", "text-margin-y": 7, "overlay-opacity": 0, "text-wrap": "none", "min-zoomed-font-size": 7 } },
        { selector: "node[type = 'wallet']", style: { shape: "ellipse", "background-color": "#0f766e" } },
        { selector: "node[type = 'agent']", style: { shape: "diamond", "background-color": "#2563eb" } },
        { selector: "node[type = 'merchant']", style: { shape: "hexagon", "background-color": "#a16207" } },
        { selector: ".risk-low", style: { "border-color": "#2dd4bf" } },
        { selector: ".risk-medium", style: { "border-color": "#f59e0b" } },
        { selector: ".risk-high", style: { "border-color": "#fb923c", "border-width": 3 } },
        { selector: ".risk-critical", style: { "border-color": "#ef4444", "border-width": 4 } },
        { selector: "edge", style: { width: "data(lineWidth)", "line-color": "#52647a", "target-arrow-color": "#64748b", "target-arrow-shape": "triangle", "arrow-scale": 0.8, "curve-style": "bezier", "control-point-step-size": 48, opacity: 0.48, "line-cap": "round" } },
        { selector: "edge.risk-low", style: { "line-color": "#2dd4bf", opacity: 0.38 } },
        { selector: "edge.risk-medium", style: { "line-color": "#f59e0b", opacity: 0.58 } },
        { selector: "edge.risk-high", style: { "line-color": "#f59e0b", opacity: 0.78 } },
        { selector: "edge.risk-critical", style: { "line-color": "#ef4444", opacity: 0.9 } },
        { selector: "edge.is-flagged", style: { "line-style": "dashed" } },
        { selector: ".dimmed", style: { opacity: 0.12 } },
        { selector: "node.labels-hidden", style: { "text-opacity": 0 } },
        { selector: "node.selected-node", style: { "border-color": "#f1f5f9", "border-width": 5, "overlay-color": "#2dd4bf", "overlay-opacity": 0.16, "overlay-padding": 9, "z-index": 20 } },
        { selector: "node.neighbor-node", style: { "border-color": "#2dd4bf", "border-width": 4, "z-index": 10 } },
        { selector: "edge.direct-edge", style: { "line-color": "#2dd4bf", "target-arrow-color": "#2dd4bf", opacity: 1, "z-index": 10 } },
        { selector: "node.suspicious-node", style: { "border-color": "#fb7185", "border-width": 4, "z-index": 10 } },
        { selector: "edge.suspicious-edge", style: { "line-color": "#fb7185", "target-arrow-color": "#fb7185", opacity: 1, "z-index": 10 } },
        { selector: "node.pattern-node", style: { "border-color": "#c4b5fd", "border-width": 5, "overlay-color": "#8b5cf6", "overlay-opacity": 0.2, "overlay-padding": 9, "z-index": 15 } },
        { selector: "edge.pattern-edge", style: { "line-color": "#a78bfa", "target-arrow-color": "#c4b5fd", opacity: 1, "z-index": 15 } },
        { selector: ":selected", style: { "overlay-opacity": 0.18 } },
      ],
      // Start from supplied positions; run the force layout below so cleanup can stop it.
      layout: { name: "preset", fit: true, padding: 46 },
    });
    cyRef.current = cy;
    cy.on("tap", "node", (event) => onNodeSelectRef.current(event.target.id()));
    cy.on("tap", (event) => {
      if (event.target === cy) onNodeSelectRef.current(null);
    });
    cy.on("mouseover", "node", (event) => {
      const node = nodes.find((item) => item.id === event.target.id());
      if (node) setEdgeHint(node.id + " | " + node.type + " | " + node.risk + " illustrative risk | " + node.transactionCount + " sample transactions");
    });
    cy.on("mouseover", "edge", (event) => {
      const edge = edges.find((item) => item.id === event.target.id());
      if (edge) setEdgeHint(edge.source + " → " + edge.target + " · " + edge.transactionCount + " transaction(s) · " + new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(edge.volume));
    });
    cy.on("mouseout", "node", () => setEdgeHint(""));
    cy.on("mouseout", "edge", () => setEdgeHint(""));
    const resizeFrame = { id: 0 };
    const resizeGraph = () => {
      if (resizeFrame.id) cancelAnimationFrame(resizeFrame.id);
      resizeFrame.id = requestAnimationFrame(() => { resizeFrame.id = 0; if (!disposed && cyRef.current === cy) cy.resize(); });
    };
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resizeGraph);
    resizeObserver?.observe(container);
    if (!resizeObserver) window.addEventListener("resize", resizeGraph);
    let readyTimer = 0;
    readyTimer = window.setTimeout(() => {
      if (!disposed && cyRef.current === cy) setGraphReady(true);
    }, 900);
    const layout = cy.layout(COSE_LAYOUT_OPTIONS);
    activeLayoutRef.current = layout;
    layout.one("layoutstop", () => {
      if (!disposed && cyRef.current === cy) setGraphReady(true);
      if (activeLayoutRef.current === layout) activeLayoutRef.current = null;
    });
    layout.run();
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener("resize", resizeGraph);
      if (resizeFrame.id) cancelAnimationFrame(resizeFrame.id);
      window.clearTimeout(readyTimer);
      if (activeLayoutRef.current) {
        activeLayoutRef.current.stop();
        activeLayoutRef.current = null;
      }
      cy.stop(true);
      cy.destroy();
      if (cyRef.current === cy) cyRef.current = null;
    };
  }, [containerSizeReady, edges, elements, nodes]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const expandedVisible = new Set([...visibleNodeIds, ...expandedIds, ...highlightedNodeIds]);
    if (selectedNodeId && nodes.some((node) => node.id === selectedNodeId)) expandedVisible.add(selectedNodeId);
    cy.nodes().forEach((node) => { node.style("display", expandedVisible.has(node.id()) ? "element" : "none"); });
    cy.edges().forEach((edge) => { edge.style("display", expandedVisible.has(edge.source().id()) && expandedVisible.has(edge.target().id()) ? "element" : "none"); });
  }, [expandedIds, highlightedNodeIds, nodes, selectedNodeId, visibleNodeIds]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.elements().removeClass("selected-node neighbor-node direct-edge suspicious-node suspicious-edge pattern-node pattern-edge dimmed");
    if (highlightMode === "direct" && selectedNodeId) {
      const selected = cy.getElementById(selectedNodeId);
      selected.addClass("selected-node");
      selected.closedNeighborhood().addClass("neighbor-node");
      selected.connectedEdges().addClass("direct-edge");
      cy.elements().not(selected.closedNeighborhood().union(selected.connectedEdges())).addClass("dimmed");
    } else if (highlightMode === "suspicious") {
      cy.nodes().forEach((node) => { if (suspiciousNodeIds.has(node.id())) node.addClass("suspicious-node"); });
      cy.edges().forEach((edge) => { if (suspiciousEdgeIds.has(edge.id())) edge.addClass("suspicious-edge"); });
      cy.elements().not(cy.nodes(".suspicious-node").union(cy.edges(".suspicious-edge"))).addClass("dimmed");
      if (selectedNodeId) cy.getElementById(selectedNodeId).addClass("selected-node");
    } else if (highlightMode === "pattern" || highlightMode === "path") {
      cy.nodes().forEach((node) => { if (highlightedNodeIds.has(node.id())) node.addClass("pattern-node"); });
      cy.edges().forEach((edge) => { if (highlightedEdgeIds.has(edge.id())) edge.addClass("pattern-edge"); });
      cy.elements().not(cy.nodes(".pattern-node").union(cy.edges(".pattern-edge"))).addClass("dimmed");
      if (selectedNodeId) cy.getElementById(selectedNodeId).addClass("selected-node");
    } else if (selectedNodeId) {
      cy.getElementById(selectedNodeId).addClass("selected-node");
    }
  }, [highlightMode, highlightedEdgeIds, highlightedNodeIds, selectedNodeId, suspiciousEdgeIds, suspiciousNodeIds]);

  useEffect(() => {
    cyRef.current?.nodes().toggleClass("labels-hidden", !labelsVisible);
  }, [labelsVisible]);

  useEffect(() => {
    if (!selectedNodeId || !cyRef.current) return;
    const node = cyRef.current.getElementById(selectedNodeId);
    if (node.length) {
      if (reducedMotion) cyRef.current.center(node);
      else cyRef.current.animate({ center: { eles: node }, zoom: Math.max(cyRef.current.zoom(), 1.05) }, { duration: 320 });
    }
  }, [reducedMotion, selectedNodeId]);

  useEffect(() => {
    if (!resetKey || !cyRef.current) return;
    const cy = cyRef.current;
    activeLayoutRef.current?.stop();
    activeLayoutRef.current = null;
    cy.stop(true);
    nodes.forEach((node) => {
      const position = initialPositions.get(node.id);
      if (position) cy.getElementById(node.id).position(position);
    });
    const layout = cy.layout(COSE_LAYOUT_OPTIONS);
    activeLayoutRef.current = layout;
    layout.one("layoutstop", () => {
      if (cyRef.current === cy && activeLayoutRef.current === layout) activeLayoutRef.current = null;
    });
    layout.run();
  }, [initialPositions, nodes, resetKey]);

  const selectedHiddenNeighbors = selectedNodeId ? new Set(edges.filter((edge) => (edge.source === selectedNodeId || edge.target === selectedNodeId) && !visibleNodeIds.has(edge.source === selectedNodeId ? edge.target : edge.source) && !expandedIds.has(edge.source === selectedNodeId ? edge.target : edge.source) && !highlightedNodeIds.has(edge.source === selectedNodeId ? edge.target : edge.source)).map((edge) => edge.source === selectedNodeId ? edge.target : edge.source)).size : 0;
  const zoom = (amount: number) => cyRef.current?.zoom({ level: cyRef.current.zoom() * amount, renderedPosition: { x: cyRef.current.width() / 2, y: cyRef.current.height() / 2 } });
  const fit = () => {
    const cy = cyRef.current;
    const visibleElements = cy?.elements().filter((element) => element.style("display") !== "none");
    if (cy && visibleElements?.length) cy.fit(visibleElements, 46);
  };
  const reset = () => {
    onResetGraph();
  };
  const expandConnections = () => {
    if (!selectedNodeId) return;
    const next = new Set(expandedIds);
    edges.filter((edge) => edge.source === selectedNodeId || edge.target === selectedNodeId).forEach((edge) => next.add(edge.source === selectedNodeId ? edge.target : edge.source));
    setExpandedState({ key: resetKey, ids: next });
  };

  const pinnedNodeIds = selectedNodeId && nodes.some((node) => node.id === selectedNodeId) ? [selectedNodeId] : [];
  const visibleIds = new Set([...visibleNodeIds, ...expandedIds, ...highlightedNodeIds, ...pinnedNodeIds]);
  const visibleRelationshipCount = edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)).length;

  return <div className="fg-network-stage overflow-hidden rounded-xl border border-teal-400/20 bg-[#0a111e] shadow-[0_12px_36px_rgb(2_8_23/20%)]">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/70 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => zoom(1.2)} aria-label="Zoom in" title="Zoom in" className="fg-icon-button h-8 w-8"><Plus size={14} /></button>
        <button type="button" onClick={() => zoom(1 / 1.2)} aria-label="Zoom out" title="Zoom out" className="fg-icon-button h-8 w-8"><Minus size={14} /></button>
        <button type="button" onClick={fit} title="Fit all visible entities to the graph viewport" className="fg-button fg-button-secondary fg-button-sm"><Maximize2 size={12} />Fit graph</button>
        {!compact && <>
          <button type="button" onClick={reset} title="Restore default filters, selection, and stable graph layout" className="fg-button fg-button-secondary fg-button-sm"><RotateCcw size={12} />Reset graph</button>
          <button type="button" onClick={() => onHighlightModeChange(highlightMode === "direct" ? "none" : "direct")} aria-pressed={highlightMode === "direct"} title="Highlight the selected entity and its direct transaction relationships" className={"fg-button fg-button-sm " + (highlightMode === "direct" ? "fg-button-primary" : "fg-button-secondary")}><LocateFixed size={12} />Direct connections</button>
          <button type="button" onClick={() => onHighlightModeChange(highlightMode === "suspicious" ? "none" : "suspicious")} aria-pressed={highlightMode === "suspicious"} title="Highlight flagged or high/critical-labelled sample relationships" className={"fg-button fg-button-sm " + (highlightMode === "suspicious" ? "fg-button-primary" : "fg-button-secondary")}>Highlight sample paths</button>
          <button type="button" onClick={() => setLabelsVisible((value) => !value)} aria-pressed={labelsVisible} title={labelsVisible ? "Hide entity labels" : "Show entity labels"} className="fg-button fg-button-secondary fg-button-sm">{labelsVisible ? <Eye size={12} /> : <EyeOff size={12} />}{labelsVisible ? "Labels on" : "Labels off"}</button>
        </>}
      </div>
      {!compact && <button type="button" onClick={expandConnections} disabled={!selectedHiddenNeighbors} title="Reveal filtered-out entities directly connected to the selected entity" className="fg-button fg-button-ghost fg-button-sm disabled:cursor-not-allowed disabled:opacity-45">Expand connections{selectedHiddenNeighbors ? " · " + selectedHiddenNeighbors : ""}</button>}
    </div>
    <div className="relative">
      <div ref={containerRef} className={compact ? "h-[260px] w-full touch-none sm:h-[300px]" : "h-[420px] w-full touch-none sm:h-[540px] xl:h-[620px]"} role="img" aria-label="Synthetic transaction relationship graph. Use graph controls above for keyboard accessible navigation; nodes can be explored with a pointer." />
      {nodes.length === 0 && <div role="status" className="absolute inset-0 flex items-center justify-center bg-[#0a111e]/95 p-5 text-center"><div className="max-w-sm"><p className="text-sm font-semibold text-primary">No network relationships available</p><p className="mt-2 text-[10px] leading-5 text-secondary">The current synthetic dataset contains no entities to display.</p></div></div>}
      {nodes.length > 0 && !graphReady && <div role="status" className="absolute inset-0 flex items-center justify-center bg-[#0a111e]/90 text-xs text-secondary"><span className="mr-2 size-2 animate-pulse rounded-full bg-accent" />Preparing synthetic network graph...</div>}
      {nodes.length > 0 && graphReady && visibleNodeIds.size === 0 && <div role="status" className="absolute left-3 right-3 top-3 rounded-lg border border-border bg-card/95 p-3 text-center shadow-lg"><p className="text-[10px] font-semibold text-primary">No entities match these filters</p><p className="mt-1 text-[9px] leading-4 text-secondary">The selected entity may remain visible for context. Clear or change filters to show matching records.</p></div>}
      {edgeHint && <div role="tooltip" className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-md border border-border bg-card/95 px-3 py-2 text-[9px] text-primary shadow-lg">{edgeHint}</div>}
    </div>
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2 text-[9px] text-secondary">
      <span aria-live="polite">Drag nodes · scroll to zoom · drag background to pan · select an entity for intelligence</span>
      <span>{visibleIds.size} visible / {nodes.length} entities · {visibleRelationshipCount} / {edges.length} relationships</span>
    </div>
  </div>;
}
