import { transactions } from "@/data/mock/transactions";
import type { RiskLevel, TransactionRecord } from "@/types/domain";

export type MerchantDemoRecord = {
  id: string;
  displayName: string;
  category: string;
  location: string;
  risk: RiskLevel;
  incomingPaymentVolume: number;
  transactionCount: number;
  uniqueCustomerWallets: number;
  averageTransactionAmount: number;
  lastActivity: string;
  customerWalletIds: string[];
  transactions: TransactionRecord[];
};

const merchantDirectory: { id: string; displayName: string; category: string; location: string; risk: RiskLevel }[] = [
  { id: "MRC-0182", displayName: "Demo Merchant 182", category: "Convenience retail", location: "Dhanmondi, Dhaka", risk: "Medium" },
  { id: "MRC-0246", displayName: "Demo Merchant 246", category: "Food and beverage", location: "Panchlaish, Chattogram", risk: "Low" },
  { id: "MRC-0315", displayName: "Demo Merchant 315", category: "Household goods", location: "Boalia, Rajshahi", risk: "Low" },
];

export const merchantDemoRecords: MerchantDemoRecord[] = merchantDirectory.map((merchant) => {
  const merchantTransactions = transactions.filter((transaction) => transaction.sender === merchant.id || transaction.receiver === merchant.id).sort((a, b) => b.time.localeCompare(a.time));
  const customerWalletIds = [...new Set(merchantTransactions.flatMap((transaction) => [transaction.sender, transaction.receiver]).filter((id) => id !== merchant.id && id.startsWith("WAL-")))].sort();
  const incomingPaymentVolume = merchantTransactions.filter((transaction) => transaction.receiver === merchant.id && transaction.type === "Merchant Payment").reduce((sum, transaction) => sum + transaction.amount, 0);
  return {
    ...merchant,
    incomingPaymentVolume,
    transactionCount: merchantTransactions.length,
    uniqueCustomerWallets: customerWalletIds.length,
    averageTransactionAmount: merchantTransactions.length ? Math.round(merchantTransactions.reduce((sum, transaction) => sum + transaction.amount, 0) / merchantTransactions.length) : 0,
    lastActivity: merchantTransactions[0]?.time ?? "No activity",
    customerWalletIds,
    transactions: merchantTransactions,
  };
});
