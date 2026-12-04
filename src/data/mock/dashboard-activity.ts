import { transactions } from "@/data/mock/transactions";
import type { RiskLevel, TransactionType } from "@/types/domain";

export type DashboardTransaction = {
  id: string;
  day: string;
  risk: RiskLevel;
  type: TransactionType;
  amount: number;
};

const baseDay = Date.UTC(2026, 11, 4);
const riskLevels: RiskLevel[] = ["Low", "Medium", "High", "Critical"];
const transactionTypes: TransactionType[] = [
  "Send Money",
  "Cash Out",
  "Cash In",
  "Merchant Payment",
];

function isoDay(dayOffset: number) {
  return new Date(baseDay - dayOffset * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

const recentRecords: DashboardTransaction[] = transactions.map((record) => ({
  id: record.id,
  day: record.time.slice(0, 10),
  risk: record.risk,
  type: record.type,
  amount: record.amount,
}));

const historicalRecords = Array.from({ length: 30 }, (_, dayOffset) => {
  const day = isoDay(dayOffset);
  const targetCount = 16 + ((dayOffset * 7) % 13);
  const alreadyPresent = recentRecords.filter((record) => record.day === day).length;

  return Array.from(
    { length: Math.max(0, targetCount - alreadyPresent) },
    (_, index): DashboardTransaction => ({
      id: `DEMO-${day.replaceAll("-", "").slice(4)}-${String(index + 1).padStart(3, "0")}`,
      day,
      risk: riskLevels[(dayOffset * 3 + index * 5) % riskLevels.length],
      type: transactionTypes[(dayOffset + index * 3) % transactionTypes.length],
      amount: 900 + ((dayOffset * 347 + index * 1_129) % 34_000),
    }),
  );
}).flat();

/** Deterministic dashboard-only historical records plus the shared recent transactions. */
export const dashboardActivity: DashboardTransaction[] = [
  ...historicalRecords,
  ...recentRecords,
];
