import { transactions } from "@/data/mock/transactions";
import type { RiskLevel, TransactionType } from "@/types/domain";

export type DashboardTransaction = {
  id: string;
  day: string;
  risk: RiskLevel;
  type: TransactionType;
  amount: number;
};

/** Dashboard time series are projected from the same shared records used in Transactions and entity profiles. */
export const dashboardActivity: DashboardTransaction[] = transactions.map((record) => ({
  id: record.id,
  day: record.time.slice(0, 10),
  risk: record.risk,
  type: record.type,
  amount: record.amount,
}));
