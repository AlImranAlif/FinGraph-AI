import { cases } from "@/data/mock/cases";
import { alerts } from "@/data/mock/dashboard";
import { networkExplorerEdges, networkExplorerNodes } from "@/data/mock/network-graph";
import { networkPatterns, networkPatternTransactions } from "@/data/mock/network-patterns";
import type { TransactionRecord } from "@/types/domain";

export type InvestigationPathStep = {
  edgeId: string;
  source: string;
  target: string;
  transactions: TransactionRecord[];
};

export type InvestigationPath = {
  id: string;
  title: string;
  entityIds: string[];
  steps: InvestigationPathStep[];
  transactionIds: string[];
  totalFlowAmount: number;
  hopCount: number;
};

export type SharedIntermediary = {
  intermediaryId: string;
  connectedEntityIds: [string, string];
};

export function getInvestigationPaths(entityId: string): InvestigationPath[] {
  const nodes = new Set(networkExplorerEdges.flatMap((edge) => [edge.source, edge.target]));
  const adjacency = new Map<string, typeof networkExplorerEdges>();
  for (const edge of networkExplorerEdges) adjacency.set(edge.source, [...(adjacency.get(edge.source) ?? []), edge]);
  const candidates = new Map<string, InvestigationPath>();

  const addPath = (edgePath: typeof networkExplorerEdges) => {
    const entityIds = [edgePath[0].source, ...edgePath.map((edge) => edge.target)];
    if (edgePath.length < 2 || edgePath.length > 4 || !entityIds.includes(entityId)) return;
    const steps = edgePath.map((edge) => ({
      edgeId: edge.id,
      source: edge.source,
      target: edge.target,
      transactions: edge.transactionIds.map((id) => networkPatternTransactions.get(id)).filter((item): item is TransactionRecord => item !== undefined).sort((a, b) => a.time.localeCompare(b.time)),
    }));
    const transactionIds = steps.flatMap((step) => step.transactions.map((transaction) => transaction.id));
    const isIllustrativeSignal = steps.some((step) => step.transactions.some((transaction) => transaction.status === "Flagged" || transaction.risk === "High" || transaction.risk === "Critical"));
    if (!isIllustrativeSignal) return;
    const id = edgePath.map((edge) => edge.id).join("|");
    const totalFlowAmount = steps.reduce((sum, step) => sum + step.transactions.reduce((stepSum, transaction) => stepSum + transaction.amount, 0), 0);
    candidates.set(id, { id, title: "Relationship path · " + edgePath.length + " hops", entityIds, steps, transactionIds, totalFlowAmount, hopCount: edgePath.length });
  };

  const walk = (current: string, entityPath: string[], edgePath: typeof networkExplorerEdges) => {
    if (edgePath.length === 4) return;
    for (const edge of adjacency.get(current) ?? []) {
      if (entityPath.includes(edge.target)) continue;
      const nextEntities = [...entityPath, edge.target];
      const nextEdges = [...edgePath, edge];
      if (nextEntities.includes(entityId)) addPath(nextEdges);
      walk(edge.target, nextEntities, nextEdges);
    }
  };
  for (const start of nodes) walk(start, [start], []);

  for (const pattern of networkPatterns) {
    if (!pattern.entityIds.includes(entityId) || pattern.steps.length < 2) continue;
    addPath(pattern.steps.map((step) => networkExplorerEdges.find((edge) => edge.id === step.edgeId)).filter((edge): edge is (typeof networkExplorerEdges)[number] => edge !== undefined));
    const key = pattern.steps.map((step) => step.edgeId).join("|");
    const current = candidates.get(key);
    if (current) candidates.set(key, { ...current, title: pattern.label + " · " + current.hopCount + " hops" });
  }

  return [...candidates.values()]
    .sort((a, b) => b.hopCount - a.hopCount || b.totalFlowAmount - a.totalFlowAmount)
    .slice(0, 24);
}

export function getSharedIntermediaries(entityId: string): SharedIntermediary[] {
  const adjacency = new Map<string, Set<string>>();
  const types = new Map(networkExplorerNodes.map((node) => [node.id, node.type]));
  for (const edge of networkExplorerEdges) {
    adjacency.set(edge.source, new Set([...(adjacency.get(edge.source) ?? []), edge.target]));
    adjacency.set(edge.target, new Set([...(adjacency.get(edge.target) ?? []), edge.source]));
  }
  const direct = [...(adjacency.get(entityId) ?? [])];
  const results = new Map<string, SharedIntermediary>();
  for (let leftIndex = 0; leftIndex < direct.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < direct.length; rightIndex += 1) {
      const left = direct[leftIndex];
      const right = direct[rightIndex];
      for (const intermediaryId of adjacency.get(left) ?? []) {
        if (intermediaryId === entityId || intermediaryId === right || types.get(intermediaryId) === "merchant" || !(adjacency.get(right)?.has(intermediaryId))) continue;
        const key = [intermediaryId, left, right].sort().join("|");
        results.set(key, { intermediaryId, connectedEntityIds: [left, right] });
      }
    }
  }
  return [...results.values()];
}

export function getConnectedAlerts(entityId: string, connectedEntityIds: string[]) {
  const relevantIds = new Set([entityId, ...connectedEntityIds]);
  return alerts.flatMap((alert) => {
    if (!relevantIds.has(alert.wallet)) return [];
    return [{ ...alert, viaEntity: alert.wallet === entityId ? null : alert.wallet }];
  });
}

export function getPreviousInvestigations(entityId: string, connectedEntityIds: string[]) {
  const relevantIds = new Set([entityId, ...connectedEntityIds]);
  return cases.flatMap((record) => {
    const relatedEntity = record.relatedEntityIds.find((id) => relevantIds.has(id));
    return relatedEntity ? [{ ...record, viaEntity: relatedEntity === entityId ? null : relatedEntity }] : [];
  });
}


