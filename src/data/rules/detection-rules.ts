import type { AlertCategory, RiskLevel } from "@/types/domain";

export type RuleConditionOperator = "gte" | "gt" | "lt" | "within_minutes" | "within_hours" | "ratio_gte" | "exists";

/** Declarative demo rule catalog. This describes rule intent and parameters; it is not an evaluator or engine configuration. */
export type DetectionRuleCondition = {
  field: string;
  operator: RuleConditionOperator;
  value: number | string;
  description: string;
};

export type DetectionRuleDefinition = {
  id: string;
  key: string;
  name: string;
  description: string;
  category: AlertCategory;
  severity: RiskLevel;
  initialEnabled: boolean;
  conditions: DetectionRuleCondition[];
  exampleEvent: { summary: string; transactionIds: string[]; walletIds: string[]; intermediaryIds?: string[] };
};

export const detectionRules: DetectionRuleDefinition[] = [
  {
    id: "DR-001", key: "rapid_fund_movement", name: "Rapid fund movement",
    description: "Highlights an illustrative sequence where a wallet receives funds and has outgoing activity soon afterwards.",
    category: "Rapid fund movement", severity: "High", initialEnabled: true,
    conditions: [
      { field: "incoming_transfer_count", operator: "gte", value: 2, description: "At least 2 incoming transfers are present." },
      { field: "outgoing_transfer_after_incoming", operator: "within_minutes", value: 60, description: "An outgoing transfer is recorded within 60 minutes after the incoming activity." },
    ],
    exampleEvent: { summary: "WAL-1024 has several incoming transfer records followed by an outgoing transfer in the sample window.", transactionIds: ["TXN-902479", "TXN-902475", "TXN-902481"], walletIds: ["WAL-1024", "WAL-1045", "WAL-1077", "WAL-1088"] },
  },
  {
    id: "DR-002", key: "circular_transfers", name: "Circular transfers",
    description: "Surfaces a possible transfer path that returns to a previously visited wallet in the synthetic network.",
    category: "Circular transaction patterns", severity: "High", initialEnabled: false,
    conditions: [
      { field: "cycle_length", operator: "gte", value: 3, description: "A path contains at least 3 transfer edges before returning to a wallet." },
      { field: "cycle_window_hours", operator: "within_hours", value: 24, description: "The sample path occurs within a 24-hour illustrative window." },
    ],
    exampleEvent: { summary: "A synthetic graph path is displayed as a possible loop for manual inspection; the example is not proof that funds circulated.", transactionIds: ["TXN-902460", "TXN-902466"], walletIds: ["WAL-0872", "WAL-1024", "WAL-1102"] },
  },
  {
    id: "DR-003", key: "multiple_incoming_counterparties", name: "Multiple incoming counterparties",
    description: "Highlights a wallet receiving transfers from several distinct wallet IDs during a short sample period.",
    category: "Mule-wallet behaviour", severity: "Medium", initialEnabled: true,
    conditions: [
      { field: "distinct_incoming_wallets", operator: "gte", value: 3, description: "At least 3 distinct wallet IDs appear as incoming senders." },
      { field: "incoming_window_minutes", operator: "within_minutes", value: 120, description: "Incoming activity is reviewed across a 120-minute illustrative window." },
    ],
    exampleEvent: { summary: "WAL-1024 receives synthetic transactions from WAL-1045, WAL-1077, and WAL-0872.", transactionIds: ["TXN-902479", "TXN-902475", "TXN-902460"], walletIds: ["WAL-1024", "WAL-1045", "WAL-1077", "WAL-0872"] },
  },
  {
    id: "DR-004", key: "shared_intermediary", name: "Shared intermediary",
    description: "Surfaces an agent or merchant ID that appears as a counterparty across multiple synthetic wallet records.",
    category: "Shared intermediary", severity: "Medium", initialEnabled: true,
    conditions: [
      { field: "distinct_wallets_per_intermediary", operator: "gte", value: 2, description: "At least 2 distinct wallets connect to the same intermediary ID." },
      { field: "intermediary_id", operator: "exists", value: "AGT-* or MRC-*", description: "The shared node is represented as an agent or merchant in the fixture." },
    ],
    exampleEvent: { summary: "AGT-0041 appears on cash-in and cash-out records involving more than one synthetic wallet.", transactionIds: ["TXN-902477", "TXN-902473", "TXN-902471"], walletIds: ["WAL-1091", "WAL-1102"], intermediaryIds: ["AGT-0041"] },
  },
  {
    id: "DR-005", key: "transaction_splitting", name: "Transaction splitting",
    description: "Illustrates review of repeated smaller transfers whose combined value crosses a configurable example threshold.",
    category: "Transaction structuring", severity: "High", initialEnabled: false,
    conditions: [
      { field: "individual_amount_bdt", operator: "lt", value: 15000, description: "Individual transfer amounts are below the illustrative BDT 15,000 threshold." },
      { field: "aggregate_amount_bdt", operator: "gte", value: 30000, description: "Combined transfer value reaches at least the illustrative BDT 30,000 threshold." },
      { field: "aggregate_window_hours", operator: "within_hours", value: 24, description: "Transfers are grouped within an illustrative 24-hour period." },
    ],
    exampleEvent: { summary: "Three hypothetical sub-threshold transfers aggregate above the demo amount threshold; investigator review is required for context.", transactionIds: ["TXN-DEMO-SPLIT-01", "TXN-DEMO-SPLIT-02", "TXN-DEMO-SPLIT-03"], walletIds: ["WAL-DEMO-2001", "WAL-DEMO-2002"] },
  },
  {
    id: "DR-006", key: "unusual_transaction_volume", name: "Unusual transaction volume",
    description: "Compares a wallet's synthetic activity count or volume with a fixed illustrative baseline.",
    category: "Unusual transaction volume", severity: "Medium", initialEnabled: true,
    conditions: [
      { field: "transaction_count_vs_baseline", operator: "ratio_gte", value: 2, description: "Observed count is at least 2 times an illustrative baseline." },
      { field: "baseline_period_days", operator: "gte", value: 30, description: "The hypothetical baseline spans at least 30 days." },
    ],
    exampleEvent: { summary: "A synthetic wallet activity count is shown above an illustrative baseline for demonstration purposes.", transactionIds: ["TXN-902462", "TXN-902477", "TXN-902459"], walletIds: ["WAL-1091"] },
  },
];
