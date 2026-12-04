import type {
  AlertRecord,
  DashboardActivityPoint,
  DashboardNetworkSummary,
  DashboardRiskDistribution,
} from "@/types/domain";

export const volumeData: DashboardActivityPoint[] = [
  { day: "Mon", transactions: 4200, suspicious: 340 },
  { day: "Tue", transactions: 5100, suspicious: 410 },
  { day: "Wed", transactions: 4700, suspicious: 290 },
  { day: "Thu", transactions: 6200, suspicious: 530 },
  { day: "Fri", transactions: 5800, suspicious: 460 },
  { day: "Sat", transactions: 7100, suspicious: 620 },
  { day: "Sun", transactions: 6500, suspicious: 490 },
  { day: "Mon", transactions: 7800, suspicious: 710 },
  { day: "Tue", transactions: 6900, suspicious: 580 },
  { day: "Wed", transactions: 8400, suspicious: 760 },
  { day: "Thu", transactions: 7900, suspicious: 650 },
  { day: "Fri", transactions: 9200, suspicious: 820 },
];

export const riskData: DashboardRiskDistribution[] = [
  { name: "Low risk", value: 62, color: "#2DD4BF" },
  { name: "Medium", value: 24, color: "#F59E0B" },
  { name: "High risk", value: 14, color: "#F87171" },
];

export const alerts: AlertRecord[] = [
  {
    id: "ALT-2048",
    title: "Rapid fund movement",
    description: "12 incoming wallets · 3 outgoing wallets",
    wallet: "WAL-1024",
    risk: "Critical",
    time: "2 min ago",
    score: 96,
  },
  {
    id: "ALT-2047",
    title: "Circular transaction pattern",
    description: "Possible 4-wallet transaction loop",
    wallet: "WAL-0872",
    risk: "High",
    time: "8 min ago",
    score: 89,
  },
  {
    id: "ALT-2046",
    title: "Unusual transaction volume",
    description: "Activity exceeds historical baseline",
    wallet: "WAL-2219",
    risk: "High",
    time: "14 min ago",
    score: 84,
  },
  {
    id: "ALT-2045",
    title: "Shared intermediary detected",
    description: "Common agent across 3 wallet clusters",
    wallet: "WAL-0641",
    risk: "Medium",
    time: "21 min ago",
    score: 72,
  },
];

export const networks: DashboardNetworkSummary[] = [
  { id: "NET-001", wallets: 28, volume: "৳ 8.4M", risk: "Critical", score: 98 },
  { id: "NET-002", wallets: 16, volume: "৳ 3.2M", risk: "High", score: 91 },
  { id: "NET-003", wallets: 11, volume: "৳ 1.8M", risk: "High", score: 86 },
];
