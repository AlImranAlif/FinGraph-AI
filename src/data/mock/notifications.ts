import type { DemoRecordReference, RiskLevel } from "@/types/domain";

export type DemoNotification = {
  id: string;
  title: string;
  detail: string;
  targetPage: string;
  target: DemoRecordReference;
  risk: RiskLevel;
  read: boolean;
};

export const demoNotifications: DemoNotification[] = [
  {
    id: "NTF-01",
    title: "Rapid fund movement",
    detail: "ALT-2048 · WAL-1024 · 2 min ago",
    targetPage: "Fraud Alerts",
    target: { type: "alert", id: "ALT-2048" },
    risk: "Critical",
    read: false,
  },
  {
    id: "NTF-02",
    title: "Investigation updated",
    detail: "CASE-031 · New evidence added · 18 min ago",
    targetPage: "Case Management",
    target: { type: "case", id: "CASE-031" },
    risk: "High",
    read: false,
  },
  {
    id: "NTF-03",
    title: "Circular pattern review assigned",
    detail: "CASE-032 · Demo Investigator · 34 min ago",
    targetPage: "Case Management",
    target: { type: "case", id: "CASE-032" },
    risk: "Medium",
    read: true,
  },
];
