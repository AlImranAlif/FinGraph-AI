import { alerts } from "@/data/mock/dashboard";
import { transactions } from "@/data/mock/transactions";
import { walletIntelligenceRecords } from "@/data/mock/wallet-intelligence";
import type { NetworkEntity, NetworkRelationship, RiskLevel, WalletIntelligenceRecord } from "@/types/domain";

export type NetworkExplorerNode = NetworkEntity & {
  riskScore: number;
  transactionCount: number;
  connectedEntityCount: number;
  incomingVolume: number;
  outgoingVolume: number;
  relatedAlertIds: string[];
  detectionExplanations: string[];
  transactionIds: string[];
};

export type NetworkExplorerEdge = NetworkRelationship & {
  transactionCount: number;
  volume: number;
  transactionIds: string[];
  isFlagged: boolean;
};

const riskRank: Record<RiskLevel, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };
const sampleScores: Record<RiskLevel, number> = { Low: 18, Medium: 46, High: 72, Critical: 91 };
const walletProfiles = new Map(walletIntelligenceRecords.map((wallet) => [wallet.id, wallet]));

function entityType(id: string): NetworkEntity["type"] {
  if (id.startsWith("AGT-")) return "agent";
  if (id.startsWith("MRC-")) return "merchant";
  return "wallet";
}

function getWalletRisk(wallet: WalletIntelligenceRecord | undefined, relatedRisk: RiskLevel[]): RiskLevel {
  if (wallet) return wallet.risk;
  return relatedRisk.reduce((highest, risk) => riskRank[risk] > riskRank[highest] ? risk : highest, "Low" as RiskLevel);
}

const entityIds = [...new Set(transactions.flatMap((transaction) => [transaction.sender, transaction.receiver]))].sort();

export const networkExplorerNodes: NetworkExplorerNode[] = entityIds.map((id) => {
  const type = entityType(id);
  const related = transactions.filter((transaction) => transaction.sender === id || transaction.receiver === id);
  const wallet = walletProfiles.get(id);
  const risk = getWalletRisk(wallet, related.map((transaction) => transaction.risk));
  const relatedAlerts = alerts.filter((alert) => alert.wallet === id);
  const explanations = [
    wallet ? "Illustrative " + wallet.risk.toLowerCase() + " label from the synthetic wallet profile fixture." : "Illustrative " + risk.toLowerCase() + " label derived from the highest risk label on linked synthetic transactions.",
    related.some((transaction) => transaction.status === "Flagged") ? "At least one linked sample transaction has Flagged status." : "",
    related.some((transaction) => transaction.risk === "High" || transaction.risk === "Critical") ? "At least one linked sample transaction carries a High or Critical illustrative label." : "",
    relatedAlerts.length ? relatedAlerts.length + " synthetic alert record" + (relatedAlerts.length === 1 ? " is" : "s are") + " linked to this wallet ID." : "",
  ].filter(Boolean);
  return {
    id,
    type,
    label: wallet?.displayName ?? (type === "agent" ? "Agent " + id : "Merchant " + id),
    risk,
    riskScore: wallet?.riskScore ?? sampleScores[risk],
    transactionCount: related.length,
    connectedEntityCount: new Set(related.map((transaction) => transaction.sender === id ? transaction.receiver : transaction.sender)).size,
    incomingVolume: related.filter((transaction) => transaction.receiver === id).reduce((sum, transaction) => sum + transaction.amount, 0),
    outgoingVolume: related.filter((transaction) => transaction.sender === id).reduce((sum, transaction) => sum + transaction.amount, 0),
    relatedAlertIds: relatedAlerts.map((alert) => alert.id),
    detectionExplanations: explanations,
    transactionIds: related.map((transaction) => transaction.id),
  };
});

const groupedRelationships = new Map<string, typeof transactions>();
for (const transaction of transactions) {
  const key = transaction.sender + "→" + transaction.receiver;
  groupedRelationships.set(key, [...(groupedRelationships.get(key) ?? []), transaction]);
}

const toRisk = (related: typeof transactions): RiskLevel =>
  related.reduce((highest, transaction) => riskRank[transaction.risk] > riskRank[highest] ? transaction.risk : highest, "Low" as RiskLevel);

export const networkExplorerEdges: NetworkExplorerEdge[] = [...groupedRelationships.entries()].map(([key, related]) => {
  const [source, target] = key.split("→");
  return {
    id: "edge-" + source + "-" + target,
    source,
    target,
    transactionId: related[0].id,
    transactionIds: related.map((transaction) => transaction.id),
    transactionCount: related.length,
    amount: related.reduce((sum, transaction) => sum + transaction.amount, 0),
    volume: related.reduce((sum, transaction) => sum + transaction.amount, 0),
    time: related.map((transaction) => transaction.time).sort().at(-1) ?? "",
    risk: toRisk(related),
    isFlagged: related.some((transaction) => transaction.status === "Flagged"),
  };
});
