import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import type { RiskLevel, TransactionRecord } from "@/types/domain";

export type AgentDemoRecord = {
  id: string;
  displayName: string;
  location: string;
  risk: RiskLevel;
  transactionVolume: number;
  transactionCount: number;
  uniqueWalletsServed: number;
  cashInVolume: number;
  cashOutVolume: number;
  lastActivity: string;
  walletIds: string[];
  transactions: TransactionRecord[];
};

const directory: { id: string; displayName: string; location: string; risk: RiskLevel }[] = [
  { id: "AGT-0041", displayName: "Demo Agent 041", location: "Mirpur, Dhaka", risk: "High" },
  { id: "AGT-0073", displayName: "Demo Agent 073", location: "Kotwali, Chattogram", risk: "Medium" },
  { id: "AGT-0118", displayName: "Demo Agent 118", location: "Zindabazar, Sylhet", risk: "Low" },
];

export const agentDemoRecords: AgentDemoRecord[] = directory.map((agent) => {
  const relatedTransactions = transactions.filter((transaction) => transaction.sender === agent.id || transaction.receiver === agent.id).sort((a, b) => b.time.localeCompare(a.time));
  const walletIds = [...new Set(relatedTransactions.flatMap((transaction) => [transaction.sender, transaction.receiver]).filter((id) => id !== agent.id && id.startsWith("WAL-")))].sort();
  return {
    ...agent,
    transactionVolume: relatedTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
    transactionCount: relatedTransactions.length,
    uniqueWalletsServed: walletIds.length,
    cashInVolume: relatedTransactions.filter((transaction) => transaction.type === "Cash In").reduce((sum, transaction) => sum + transaction.amount, 0),
    cashOutVolume: relatedTransactions.filter((transaction) => transaction.type === "Cash Out").reduce((sum, transaction) => sum + transaction.amount, 0),
    lastActivity: relatedTransactions[0]?.time ?? "No activity",
    walletIds,
    transactions: relatedTransactions,
  };
});

export const agentLocations = [...new Set(agentDemoRecords.map((agent) => agent.location))];
