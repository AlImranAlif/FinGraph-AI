
"use client";
import TransactionsPage from "@/components/transactions/transactions-page";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Building2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Download,
  FileBarChart,
  Filter,
  Fingerprint,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const navigation = [
  {
    label: "Overview",
    icon: LayoutDashboard,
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
      { label: "Agent & Merchant", icon: Building2 },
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

const volumeData = [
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

const riskData = [
  { name: "Low risk", value: 62, color: "#2DD4BF" },
  { name: "Medium", value: 24, color: "#F59E0B" },
  { name: "High risk", value: 14, color: "#F87171" },
];

const alerts = [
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

const networks = [
  { id: "NET-001", wallets: 28, volume: "৳ 8.4M", risk: "Critical", score: 98 },
  { id: "NET-002", wallets: 16, volume: "৳ 3.2M", risk: "High", score: 91 },
  { id: "NET-003", wallets: 11, volume: "৳ 1.8M", risk: "High", score: 86 },
];

const formatNumber = (value: number) => new Intl.NumberFormat("en-US").format(value);

function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold text-slate-100">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function RiskBadge({ risk }: { risk: string }) {
  const styles: Record<string, string> = {
    Critical: "border-red-500/25 bg-red-500/10 text-red-300",
    High: "border-orange-500/25 bg-orange-500/10 text-orange-300",
    Medium: "border-amber-500/25 bg-amber-500/10 text-amber-300",
    Low: "border-teal-500/25 bg-teal-500/10 text-teal-300",
  };

  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-semibold ${styles[risk] ?? styles.Low}`}
    >
      {risk}
    </span>
  );
}

export default function Home() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("7 days");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) =>
        `${alert.id} ${alert.title} ${alert.wallet} ${alert.risk}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [search],
  );

  const isDashboard = activePage === "Dashboard";

  return (
    <main className="min-h-screen bg-[#0B1220] text-slate-100">
      <div className="flex min-h-screen">
        {sidebarOpen && (
          <button
            aria-label="Close navigation"
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col border-r border-[#243247] bg-[#0E1929] transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[76px] items-center justify-between border-b border-[#243247] px-6">
            <button
              onClick={() => setActivePage("Dashboard")}
              className="flex items-center gap-3 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-teal-300/20">
                <Network size={21} />
              </div>
              <div>
                <div className="text-[17px] font-bold tracking-tight text-white">
                  FinGraph<span className="text-teal-400">.</span>
                </div>
                <div className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Financial Intelligence
                </div>
              </div>
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-slate-500 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={19} />
            </button>
          </div>

          <div className="mx-4 mt-5 rounded-lg border border-teal-400/15 bg-teal-400/[0.06] px-3 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-400 shadow-[0_0_10px_#2DD4BF]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-teal-300">
                Demo environment
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-4 text-slate-500">
              Synthetic MFS intelligence data
            </p>
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6">
            {navigation.map((group) => (
              <div key={group.label}>
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.label;
                    return (
                      <button
                        key={item.label}
                        onClick={() => {
                          setActivePage(item.label);
                          setSidebarOpen(false);
                        }}
                        className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[12px] transition ${
                          active
                            ? "bg-teal-400/10 font-semibold text-teal-300 ring-1 ring-inset ring-teal-400/15"
                            : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
                        }`}
                      >
                        <Icon
                          size={16}
                          className={
                            active
                              ? "text-teal-300"
                              : "text-slate-500 group-hover:text-slate-300"
                          }
                        />
                        <span>{item.label}</span>
                        {item.label === "Fraud Alerts" && (
                          <span className="ml-auto rounded-md bg-red-400/10 px-1.5 py-0.5 text-[9px] font-bold text-red-300">
                            12
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-[#243247] p-4">
            <div className="flex items-center gap-3 rounded-lg px-2 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25394C] text-xs font-bold text-teal-200">
                DI
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-200">
                  Demo Investigator
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Financial Analyst
                </p>
              </div>
              <MoreHorizontal size={17} className="text-slate-500" />
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#243247] bg-[#0B1220]/95 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
                className="rounded-lg border border-[#29384C] p-2 text-slate-400 lg:hidden"
              >
                <Menu size={18} />
              </button>
              <div className="hidden items-center gap-2 text-[11px] text-slate-500 sm:flex">
                <span>Workspace</span>
                <span>/</span>
              </div>
              <h1 className="truncate text-sm font-semibold text-slate-100">
                {activePage}
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <div className="relative hidden md:block">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search alerts, wallets..."
                  className="h-9 w-56 rounded-lg border border-[#29384C] bg-[#111C2E] pl-9 pr-3 text-[11px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-teal-400/50"
                />
              </div>
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  aria-label="Notifications"
                  className="relative rounded-lg border border-[#29384C] p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                >
                  <Bell size={17} />
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-400 ring-2 ring-[#0B1220]" />
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-[#29384C] bg-[#142237] p-4 shadow-2xl">
                    <p className="text-xs font-semibold text-white">
                      Notifications
                    </p>
                    <p className="mt-2 text-[11px] leading-5 text-slate-400">
                      3 high-priority alerts need review in this demo dataset.
                    </p>
                    <button
                      onClick={() => {
                        setActivePage("Fraud Alerts");
                        setNotificationsOpen(false);
                      }}
                      className="mt-3 text-[11px] font-semibold text-teal-300 hover:text-teal-200"
                    >
                      Review alerts →
                    </button>
                  </div>
                )}
              </div>
              <div className="hidden h-8 w-px bg-[#29384C] sm:block" />
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25394C] text-[10px] font-bold text-teal-200">
                  DI
                </div>
                <div className="hidden sm:block">
                  <p className="text-[11px] font-semibold text-slate-200">
                    Demo Investigator
                  </p>
                  <p className="text-[9px] text-slate-500">Administrator</p>
                </div>
                <ChevronDown size={13} className="hidden text-slate-500 sm:block" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] p-4 sm:p-7">
            {isDashboard ? (
              <>
                <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                      Intelligence overview
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
                      Good evening, Investigator
                    </h2>
                    <p className="mt-2 text-xs text-slate-500">
                      Here&apos;s what&apos;s happening across your monitored network.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={period}
                      onChange={(event) => setPeriod(event.target.value)}
                      className="h-9 rounded-lg border border-[#29384C] bg-[#111C2E] px-3 text-[11px] text-slate-300 outline-none focus:border-teal-400/50"
                    >
                      <option>24 hours</option>
                      <option>7 days</option>
                      <option>30 days</option>
                    </select>
                    <button
                      onClick={() => window.print()}
                      className="flex h-9 items-center gap-2 rounded-lg border border-[#29384C] bg-[#111C2E] px-3 text-[11px] font-medium text-slate-300 transition hover:border-teal-400/40 hover:text-white"
                    >
                      <Download size={14} />
                      <span className="hidden sm:inline">Export</span>
                    </button>
                  </div>
                </div>

                <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Transactions analyzed",
                      value: "2.48M",
                      change: "+12.8%",
                      note: "vs. previous period",
                      icon: Activity,
                      color: "text-sky-300",
                      bg: "bg-sky-400/10",
                      trend: "up",
                    },
                    {
                      label: "Suspicious transactions",
                      value: "18,429",
                      change: "+8.4%",
                      note: "vs. previous period",
                      icon: ShieldAlert,
                      color: "text-amber-300",
                      bg: "bg-amber-400/10",
                      trend: "up",
                    },
                    {
                      label: "High-risk networks",
                      value: "126",
                      change: "+5.2%",
                      note: "vs. previous period",
                      icon: Network,
                      color: "text-red-300",
                      bg: "bg-red-400/10",
                      trend: "up",
                    },
                    {
                      label: "Open investigations",
                      value: "43",
                      change: "-3.1%",
                      note: "vs. previous period",
                      icon: Fingerprint,
                      color: "text-teal-300",
                      bg: "bg-teal-400/10",
                      trend: "down",
                    },
                  ].map((metric) => {
                    const Icon = metric.icon;
                    return (
                      <div
                        key={metric.label}
                        className="rounded-xl border border-[#26364B] bg-[#111C2E] p-4 transition hover:border-[#3B536B]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-slate-400">
                            {metric.label}
                          </span>
                          <div className={`rounded-lg p-2 ${metric.bg} ${metric.color}`}>
                            <Icon size={17} />
                          </div>
                        </div>
                        <div className="mt-4 flex items-end justify-between gap-2">
                          <p className="text-[25px] font-bold tracking-tight text-white">
                            {metric.value}
                          </p>
                          <span
                            className={`mb-1 flex items-center gap-1 text-[10px] font-semibold ${
                              metric.trend === "up" ? "text-teal-300" : "text-teal-300"
                            }`}
                          >
                            {metric.trend === "up" ? (
                              <ArrowUpRight size={13} />
                            ) : (
                              <ArrowDownRight size={13} />
                            )}
                            {metric.change}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-600">
                          {metric.note}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
                  <section className="rounded-xl border border-[#26364B] bg-[#111C2E] p-4 sm:p-5">
                    <SectionTitle
                      title="Transaction activity"
                      subtitle={`Transaction volume and suspicious activity · ${period}`}
                      action={
                        <button className="flex items-center gap-1.5 text-[10px] text-slate-500 hover:text-slate-200">
                          <Filter size={13} />
                          Filters
                        </button>
                      }
                    />
                    <div className="mb-4 flex flex-wrap gap-4">
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-teal-400" />
                        Transactions
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        Suspicious activity
                      </div>
                    </div>
                    <div className="h-[245px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={volumeData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.22} />
                              <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="suspiciousFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.16} />
                              <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="#26364B" strokeDasharray="3 4" vertical={false} />
                          <XAxis dataKey="day" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value / 1000}k`} />
                          <Tooltip
                            contentStyle={{
                              background: "#17263A",
                              border: "1px solid #34465D",
                              borderRadius: 8,
                              color: "#E2E8F0",
                              fontSize: 11,
                            }}
                            labelStyle={{ color: "#94A3B8" }}
                          />
                          <Area type="monotone" dataKey="transactions" stroke="#2DD4BF" strokeWidth={2} fill="url(#volumeFill)" />
                          <Area type="monotone" dataKey="suspicious" stroke="#F59E0B" strokeWidth={2} fill="url(#suspiciousFill)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="rounded-xl border border-[#26364B] bg-[#111C2E] p-4 sm:p-5">
                    <SectionTitle
                      title="Risk distribution"
                      subtitle="Monitored transaction classification"
                    />
                    <div className="relative h-[190px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={riskData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={57}
                            outerRadius={79}
                            paddingAngle={4}
                            stroke="none"
                          >
                            {riskData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              background: "#17263A",
                              border: "1px solid #34465D",
                              borderRadius: 8,
                              color: "#E2E8F0",
                              fontSize: 11,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[25px] font-bold text-white">2.48M</span>
                        <span className="text-[9px] text-slate-500">Total volume</span>
                      </div>
                    </div>
                    <div className="mt-2 space-y-3">
                      {riskData.map((item) => (
                        <div key={item.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                            <span className="text-[11px] text-slate-400">{item.name}</span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-200">
                            {item.value}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.85fr)]">
                  <section className="overflow-hidden rounded-xl border border-[#26364B] bg-[#111C2E]">
                    <div className="p-4 sm:p-5">
                      <SectionTitle
                        title="Recent fraud alerts"
                        subtitle="Suspicious activity requiring investigator attention"
                        action={
                          <button
                            onClick={() => setActivePage("Fraud Alerts")}
                            className="text-[10px] font-semibold text-teal-300 hover:text-teal-200"
                          >
                            View all alerts →
                          </button>
                        }
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[590px] text-left">
                        <thead className="border-y border-[#26364B] bg-[#0E1929]">
                          <tr className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                            <th className="px-5 py-3">Alert</th>
                            <th className="px-4 py-3">Wallet</th>
                            <th className="px-4 py-3">Risk</th>
                            <th className="px-4 py-3">Score</th>
                            <th className="px-4 py-3">Detected</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAlerts.map((alert) => (
                            <tr key={alert.id} className="border-b border-[#26364B]/70 last:border-0 hover:bg-white/[0.025]">
                              <td className="px-5 py-3.5">
                                <p className="text-[11px] font-semibold text-slate-200">{alert.title}</p>
                                <p className="mt-1 text-[9px] text-slate-500">{alert.id}</p>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[10px] text-slate-400">{alert.wallet}</td>
                              <td className="px-4 py-3.5"><RiskBadge risk={alert.risk} /></td>
                              <td className="px-4 py-3.5">
                                <span className="text-[11px] font-semibold text-slate-200">{alert.score}</span>
                                <span className="text-[9px] text-slate-600">/100</span>
                              </td>
                              <td className="px-4 py-3.5 text-[10px] text-slate-500">{alert.time}</td>
                            </tr>
                          ))}
                          {filteredAlerts.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                                No matching alerts found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="border-t border-[#26364B] px-5 py-3">
                      <p className="text-[9px] text-slate-600">
                        Showing {filteredAlerts.length} of {alerts.length} illustrative alerts
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-[#26364B] bg-[#111C2E] p-4 sm:p-5">
                    <SectionTitle
                      title="High-risk networks"
                      subtitle="Suspicious connected wallet clusters"
                      action={
                        <button
                          onClick={() => setActivePage("Network Explorer")}
                          className="text-[10px] font-semibold text-teal-300 hover:text-teal-200"
                        >
                          Explore →
                        </button>
                      }
                    />
                    <div className="space-y-3">
                      {networks.map((network) => (
                        <div key={network.id} className="rounded-lg border border-[#29394E] bg-[#0E1929] p-3.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold text-slate-300">{network.id}</span>
                            <RiskBadge risk={network.risk} />
                          </div>
                          <div className="mt-3 flex items-center justify-between text-[10px]">
                            <span className="text-slate-500">{network.wallets} connected wallets</span>
                            <span className="font-semibold text-slate-200">{network.volume}</span>
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#26364B]">
                              <div className="h-full rounded-full bg-red-400" style={{ width: `${network.score}%` }} />
                            </div>
                            <span className="text-[9px] font-semibold text-red-300">{network.score}/100</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-teal-400/10 bg-teal-400/[0.04] p-3">
                      <ShieldCheck size={16} className="shrink-0 text-teal-300" />
                      <p className="text-[10px] leading-4 text-slate-400">
                        Network scores are illustrative indicators for human review, not proof of fraud.
                      </p>
                    </div>
                  </section>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#243247] pt-4">
                  <p className="text-[9px] text-slate-600">
                    FinGraph AI · Financial intelligence demonstration
                  </p>
                  <p className="flex items-center gap-1.5 text-[9px] text-slate-600">
                    <Clock3 size={11} />
                    All figures are synthetic demo data
                  </p>
                </div>
              </>
            ) : activePage === "Transactions" ? (
              <TransactionsPage />
            ) : (
              <div className="flex min-h-[65vh] items-center justify-center">
                <div className="max-w-md rounded-2xl border border-[#26364B] bg-[#111C2E] p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
                    <Network size={23} />
                  </div>
                  <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300">
                    FinGraph AI module
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-white">{activePage}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    This module is part of the planned FinGraph AI frontend. We&apos;ll implement its interface and synthetic-data interactions in the next development milestones.
                  </p>
                  <button
                    onClick={() => setActivePage("Dashboard")}
                    className="mt-6 rounded-lg bg-teal-400 px-4 py-2.5 text-xs font-bold text-[#07151C] transition hover:bg-teal-300"
                  >
                    Return to dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
