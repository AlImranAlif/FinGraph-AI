import { alerts } from "@/data/mock/dashboard";
import { cases } from "@/data/mock/cases";
import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import type { RiskLevel, WalletIntelligenceRecord, WalletType } from "@/types/domain";

const walletTypes: Record<string, WalletType> = {
  "WAL-1024": "Personal",
  "WAL-1088": "Personal",
  "WAL-1102": "Personal",
  "WAL-1045": "Personal",
  "WAL-1012": "Personal",
  "WAL-1091": "Agent-linked",
  "WAL-1056": "Merchant-linked",
  "WAL-1077": "Personal",
  "WAL-1033": "Personal",
  "WAL-1018": "Personal",
  "WAL-1062": "Merchant-linked",
  "WAL-0872": "Personal",
  "WAL-2219": "Business",
  "WAL-0641": "Agent-linked",
};

const createdAt: Record<string, string> = {
  "WAL-1024": "2024-03-12",
  "WAL-1088": "2024-07-08",
  "WAL-1102": "2025-01-19",
  "WAL-1045": "2024-11-05",
  "WAL-1012": "2025-04-22",
  "WAL-1091": "2024-09-14",
  "WAL-1056": "2025-06-03",
  "WAL-1077": "2024-12-17",
  "WAL-1033": "2025-02-11",
  "WAL-1018": "2025-08-26",
  "WAL-1062": "2024-10-02",
  "WAL-0872": "2024-01-29",
  "WAL-2219": "2025-03-07",
  "WAL-0641": "2024-05-18",
};

const scoreBase: Record<RiskLevel, number> = {
  Low: 14,
  Medium: 42,
  High: 66,
  Critical: 85,
};

function simulatedRiskScore(id: string, risk: RiskLevel) {
  const suffix = Number(id.slice(-2)) || 0;
  const range = risk === "Critical" ? 15 : risk === "High" ? 19 : risk === "Medium" ? 22 : 25;
  return scoreBase[risk] + suffix % range;
}

export const walletIntelligenceRecords: WalletIntelligenceRecord[] = wallets.map((wallet) => {
  const activity = transactions.filter((transaction) =>
    transaction.sender === wallet.id || transaction.receiver === wallet.id,
  );
  const counterparties = new Set(
    activity.map((transaction) => transaction.sender === wallet.id ? transaction.receiver : transaction.sender),
  );
  const relatedAlerts = alerts.filter((alert) => alert.wallet === wallet.id);
  const relatedCases = cases.filter((record) =>
    !["Resolved", "Closed"].includes(record.status) && record.relatedEntityIds.includes(wallet.id),
  );
  const timestamps = activity.map((record) => record.time).sort();

  return {
    id: wallet.id,
    displayName: wallet.displayName,
    maskedPhone: wallet.maskedPhone,
    risk: wallet.risk,
    status: wallet.status,
    walletType: walletTypes[wallet.id] ?? "Personal",
    createdAt: createdAt[wallet.id] ?? "2025-01-01",
    riskScore: simulatedRiskScore(wallet.id, wallet.risk),
    totalSent: activity
      .filter((transaction) => transaction.sender === wallet.id)
      .reduce((sum, transaction) => sum + transaction.amount, 0),
    totalReceived: activity
      .filter((transaction) => transaction.receiver === wallet.id)
      .reduce((sum, transaction) => sum + transaction.amount, 0),
    transactionCount: activity.length,
    counterpartyIds: [...counterparties].sort(),
    firstActivity: timestamps[0] ?? null,
    lastActivity: timestamps[timestamps.length - 1] ?? null,
    investigationStatus: relatedCases.length
      ? "Open investigation"
      : relatedAlerts.length
        ? "Alert review"
        : "No active review",
  };
});
