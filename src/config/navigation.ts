import {
  Activity,
  Building2,
  FileBarChart,
  Fingerprint,
  LayoutDashboard,
  Network,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  label: string;
  icon: LucideIcon;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

export const navigation: NavigationGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Monitoring",
    items: [
      { label: "Transactions", icon: Activity },
      { label: "Wallet Intelligence", icon: Wallet },
      { label: "Network Explorer", icon: Network },
      { label: "Fraud Alerts", icon: ShieldAlert },
    ],
  },
  {
    label: "Investigation",
    items: [
      { label: "Investigation Workspace", icon: Fingerprint },
      { label: "Case Management", icon: FileBarChart },
      { label: "AI Intelligence", icon: Zap },
      { label: "Agent & Merchant Intelligence", icon: Building2 },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Reports & Analytics", icon: FileBarChart },
      { label: "Data Management", icon: SlidersHorizontal },
      { label: "Settings & Audit Logs", icon: Users },
    ],
  },
];
