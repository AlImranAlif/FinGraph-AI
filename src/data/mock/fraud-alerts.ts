import { alerts } from "@/data/mock/dashboard";
import { cases } from "@/data/mock/cases";
import type { AlertCategory, AlertRecord, RiskLevel } from "@/types/domain";

export const alertCategories = [
  "Rapid fund movement",
  "Mule-wallet behaviour",
  "Circular transaction patterns",
  "Transaction structuring",
  "Shared intermediary",
  "Unusual transaction volume",
  "Suspicious network clusters",
] as const;

export type { AlertCategory } from "@/types/domain";
export type ManagedAlertStatus = "New" | "Assigned" | "Under Review" | "Escalated" | "Resolved" | "Dismissed";
export const managedAlertStatuses: ManagedAlertStatus[] = ["New", "Assigned", "Under Review", "Escalated", "Resolved", "Dismissed"];
export const allowedAlertStatusTransitions: Record<ManagedAlertStatus, ManagedAlertStatus[]> = {
  New: ["Assigned", "Under Review", "Dismissed"],
  Assigned: ["Under Review", "Escalated", "Dismissed"],
  "Under Review": ["Assigned", "Escalated", "Resolved", "Dismissed"],
  Escalated: ["Under Review", "Resolved", "Dismissed"],
  Resolved: [],
  Dismissed: [],
};

export type AlertReviewNote = { id: string; at: string; author: string; text: string };
export type AlertActivityEvent = { id: string; at: string; actor: string; action: string; details: string };

export type FraudAlertRecord = AlertRecord & {
  category: AlertCategory;
  detectedAt: string;
  assignedInvestigator: string;
  status: ManagedAlertStatus;
  resolutionExplanation: string | null;
  linkedCaseId: string | null;
  assessment?: string;
  reviewNotes?: AlertReviewNote[];
  activityHistory?: AlertActivityEvent[];
  latestUpdatedAt?: string;
};

const metadata: Record<string, Pick<FraudAlertRecord, "category" | "detectedAt" | "assignedInvestigator" | "status">> = {
  "ALT-2048": { category: "Rapid fund movement", detectedAt: "2026-12-04 14:35:00", assignedInvestigator: "Demo Investigator", status: "Under Review" },
  "ALT-2047": { category: "Circular transaction patterns", detectedAt: "2026-12-04 13:20:00", assignedInvestigator: "A. Rahman", status: "Under Review" },
  "ALT-2046": { category: "Unusual transaction volume", detectedAt: "2026-12-04 12:55:00", assignedInvestigator: "Unassigned", status: "New" },
  "ALT-2045": { category: "Shared intermediary", detectedAt: "2026-12-03 16:10:00", assignedInvestigator: "N. Chowdhury", status: "Under Review" },
};

const additionalAlerts: (AlertRecord & Pick<FraudAlertRecord, "category" | "detectedAt" | "assignedInvestigator" | "status">)[] = [
  {
    id: "ALT-2044",
    title: "Connected wallet activity for review",
    description: "Several linked synthetic transfers carry elevated illustrative risk labels.",
    wallet: "WAL-1088",
    risk: "High",
    time: "Dec 3, 11:40",
    score: 68,
    category: "Mule-wallet behaviour",
    detectedAt: "2026-12-03 11:40:00",
    assignedInvestigator: "Unassigned",
    status: "New",
  },
  {
    id: "ALT-2043",
    title: "Repeated lower-value sample transfers",
    description: "Two transfers below an illustrative BDT 15,000 threshold share a source and recipient. They are about a month apart; no short-interval pattern is inferred.",
    wallet: "WAL-1091",
    risk: "Medium",
    time: "Dec 3, 09:15",
    score: 52,
    category: "Transaction structuring",
    detectedAt: "2026-12-03 09:15:00",
    assignedInvestigator: "S. Karim",
    status: "New",
  },
  {
    id: "ALT-2042",
    title: "Connected network cluster for review",
    description: "A synthetic wallet group contains multiple linked high/critical-labelled relationships.",
    wallet: "WAL-1102",
    risk: "Critical",
    time: "Dec 2, 18:20",
    score: 79,
    category: "Suspicious network clusters",
    detectedAt: "2026-12-02 18:20:00",
    assignedInvestigator: "Demo Investigator",
    status: "Under Review",
  },
];

const linkedCases = new Map(cases.flatMap((record) => record.relatedAlertIds.map((alertId) => [alertId, record.id] as const)));

export const fraudAlertRecords: FraudAlertRecord[] = [
  ...alerts.map((alert) => ({
    ...alert,
    ...metadata[alert.id],
    resolutionExplanation: null,
    linkedCaseId: linkedCases.get(alert.id) ?? null,
    activityHistory: [{ id: `${alert.id}-created`, at: metadata[alert.id].detectedAt, actor: "Demo system", action: "Alert created", details: "Synthetic alert fixture loaded for local review." }],
    reviewNotes: [],
    latestUpdatedAt: metadata[alert.id].detectedAt,
  })),
  ...additionalAlerts.map((alert) => ({
    ...alert,
    resolutionExplanation: null,
    linkedCaseId: linkedCases.get(alert.id) ?? null,
    activityHistory: [{ id: `${alert.id}-created`, at: alert.detectedAt, actor: "Demo system", action: "Alert created", details: "Synthetic alert fixture loaded for local review." }],
    reviewNotes: [],
    latestUpdatedAt: alert.detectedAt,
  })),
].sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));

export const alertInvestigators = ["Unassigned", "Demo Investigator", "A. Rahman", "N. Chowdhury", "S. Karim"] as const;
export const alertRiskLevels: RiskLevel[] = ["Critical", "High", "Medium", "Low"];
