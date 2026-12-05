export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type TransactionType =
  | "Send Money"
  | "Cash Out"
  | "Cash In"
  | "Merchant Payment";

export type TransactionStatus = "Completed" | "Pending" | "Flagged";

export type DemoRecordType = "transaction" | "wallet" | "alert" | "case" | "agent" | "merchant";

export type DemoRecordReference = {
  type: DemoRecordType;
  id: string;
};

export type TransactionRecord = {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  type: TransactionType;
  time: string;
  risk: RiskLevel;
  status: TransactionStatus;
  reason: string;
};

export type WalletProfile = {
  id: string;
  displayName: string;
  maskedPhone: string;
  risk: RiskLevel;
  status: "Active" | "Under Review" | "Inactive";
  totalSent: number;
  totalReceived: number;
  transactionCount: number;
  lastActivity: string;
};

export type WalletType = "Personal" | "Agent-linked" | "Merchant-linked" | "Business";

export type WalletInvestigationStatus =
  | "Open investigation"
  | "Alert review"
  | "No active review";

export type WalletIntelligenceRecord = Omit<
  WalletProfile,
  "totalSent" | "totalReceived" | "transactionCount" | "lastActivity"
> & {
  walletType: WalletType;
  createdAt: string;
  riskScore: number;
  totalSent: number;
  totalReceived: number;
  transactionCount: number;
  counterpartyIds: string[];
  firstActivity: string | null;
  lastActivity: string | null;
  investigationStatus: WalletInvestigationStatus;
};

export type AlertRecord = {
  id: string;
  title: string;
  description: string;
  wallet: string;
  risk: RiskLevel;
  time: string;
  score: number;
};

export type AlertCategory =
  | "Rapid fund movement"
  | "Mule-wallet behaviour"
  | "Circular transaction patterns"
  | "Transaction structuring"
  | "Shared intermediary"
  | "Unusual transaction volume"
  | "Suspicious network clusters";

export type CaseStatus = "New" | "Assigned" | "Under Investigation" | "Escalated" | "Resolved" | "Closed";

export type CaseNote = { id: string; text: string; author: string; at: string };
export type CaseActivityEvent = { id: string; at: string; actor: string; action: string; details: string };

export type CaseRecord = {
  id: string;
  title: string;
  summary: string;
  status: CaseStatus;
  priority: RiskLevel;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
  relatedAlertIds: string[];
  relatedEntityIds: string[];
  notes?: CaseNote[];
  activityHistory?: CaseActivityEvent[];
};

export type AgentProfile = {
  id: string;
  name: string;
  location: string;
  risk: RiskLevel;
  status: "Active" | "Under Review" | "Inactive";
  transactionCount: number;
  lastActivity: string;
};

export type MerchantProfile = {
  id: string;
  name: string;
  category: string;
  location: string;
  risk: RiskLevel;
  status: "Active" | "Under Review" | "Inactive";
  transactionCount: number;
  lastActivity: string;
};

export type NetworkWalletEntity = {
  id: string;
  type: "wallet";
  label: string;
  risk: RiskLevel;
};

export type NetworkAgentEntity = {
  id: string;
  type: "agent";
  label: string;
  risk: RiskLevel;
};

export type NetworkMerchantEntity = {
  id: string;
  type: "merchant";
  label: string;
  risk: RiskLevel;
};

export type NetworkEntity =
  | NetworkWalletEntity
  | NetworkAgentEntity
  | NetworkMerchantEntity;

export type NetworkRelationship = {
  id: string;
  source: string;
  target: string;
  transactionId: string;
  amount: number;
  time: string;
  risk: RiskLevel;
};

export type DashboardRiskDistribution = {
  name: string;
  value: number;
  color: string;
};

export type DashboardActivityPoint = {
  day: string;
  transactions: number;
  suspicious: number;
};

export type DashboardNetworkSummary = {
  id: string;
  wallets: number;
  volume: string;
  risk: RiskLevel;
  score: number;
};
