import {
  Activity,
  Building2,
  Bell,
  ClipboardList,
  FileBarChart,
  Fingerprint,
  LayoutDashboard,
  ListFilter,
  Network,
  ShieldAlert,
  SlidersHorizontal,
  Store,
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
      { label: "Detection Rules", icon: ListFilter },
      { label: "Agent Intelligence", icon: Building2 },
      { label: "Merchant Intelligence", icon: Store },
      { label: "Agent & Merchant Network", icon: Network },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Reports & Analytics", icon: FileBarChart },
      { label: "Data Management", icon: SlidersHorizontal },
      { label: "Settings & Audit Logs", icon: Users },
      { label: "Notifications", icon: Bell },
      { label: "Audit Logs", icon: ClipboardList },
      { label: "Team & Roles", icon: Users },
    ],
  },
];
