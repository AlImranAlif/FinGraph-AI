"use client";

import { useMemo, useState } from "react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { NetworkGraphCanvas, type HighlightMode } from "@/components/network/network-graph-canvas";
import { dashboardActivity } from "@/data/mock/dashboard-activity";
import { networkExplorerEdges, networkExplorerNodes } from "@/data/mock/network-graph";
import { walletIntelligenceRecords } from "@/data/mock/wallet-intelligence";
import { demoAuditEvents } from "@/data/mock/audit-logs";
import { transactions } from "@/data/mock/transactions";
import { getSharedIntermediaries } from "@/lib/network-intelligence";
import type { FraudAlertRecord } from "@/data/mock/fraud-alerts";
import { formatBDT, formatNumber, formatUserDate } from "@/lib/format";
import type { CaseRecord, DemoRecordReference, RiskLevel } from "@/types/domain";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  BriefcaseBusiness,
  CircleAlert,
  Clock3,
  Network,
  RotateCcw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const riskOptions: (RiskLevel | "All risks")[] = [
  "All risks",
  "Critical",
  "High",
  "Medium",
  "Low",
];

const riskColors: Record<RiskLevel, string> = {
  Low: "#16856B",
  Medium: "#D99020",
  High: "#B97816",
  Critical: "#D64545",
};

const chartTooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 6,
  color: "var(--foreground)",
  fontSize: 11,
};

type OverviewDashboardProps = {
  search: string;
  alerts: FraudAlertRecord[];
  cases: CaseRecord[];
  onNavigate: (page: string, selection?: DemoRecordReference) => void;
};

function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        <p className="mt-1 text-[10px] leading-4 text-secondary">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function OverviewDashboard({ search, alerts, cases, onNavigate }: OverviewDashboardProps) {
  const [dateRange, setDateRange] = useState("7D");
  const [riskFilter, setRiskFilter] = useState<(typeof riskOptions)[number]>("All risks");
  const [selectedGraphEntityId, setSelectedGraphEntityId] = useState("WAL-1024");
  const [graphResetKey, setGraphResetKey] = useState(0);
  const [graphHighlightMode, setGraphHighlightMode] = useState<HighlightMode>("direct");

  const selectedDayCount = dateRange === "24H" ? 1 : dateRange === "30D" ? 30 : dateRange === "90D" ? 90 : 7;
  const selectedDays = useMemo(() => new Set(
    [...new Set(dashboardActivity.map((record) => record.day))].sort().slice(-selectedDayCount),
  ), [selectedDayCount]);
  const scopedRecords = useMemo(() => {
    return dashboardActivity.filter(
      (record) =>
        selectedDays.has(record.day) &&
        (riskFilter === "All risks" || record.risk === riskFilter),
    );
  }, [riskFilter, selectedDays]);

  const summary = useMemo(() => {
    const totals = scopedRecords.reduce(
      (result, record) => {
        result.volume += record.amount;
        result.risk[record.risk] += 1;
        result.types[record.type] += 1;
        return result;
      },
      {
        volume: 0,
        risk: { Low: 0, Medium: 0, High: 0, Critical: 0 },
        types: {
          "Send Money": 0,
          "Cash Out": 0,
          "Cash In": 0,
          "Merchant Payment": 0,
        },
      },
    );
    return {
      ...totals,
      transactionCount: scopedRecords.length,
      suspiciousCount: totals.risk.High + totals.risk.Critical,
    };
  }, [scopedRecords]);

  const dailyTrend = useMemo(() => {
    const grouped = new Map<string, { day: string; volume: number; suspicious: number; normal: number }>();
    scopedRecords.forEach((record) => {
      const point = grouped.get(record.day) ?? {
        day: record.day,
        volume: 0,
        suspicious: 0,
        normal: 0,
      };
      point.volume += record.amount;
      if (record.risk === "High" || record.risk === "Critical") point.suspicious += 1;
      else point.normal += 1;
      grouped.set(record.day, point);
    });
    return [...grouped.values()].sort((a, b) => a.day.localeCompare(b.day));
  }, [scopedRecords]);

  const riskDistribution = (Object.entries(summary.risk) as [RiskLevel, number][])
    .map(([name, value]) => ({ name, value, color: riskColors[name] }))
    .filter((item) => item.value > 0);
  const typeVolumeDistribution = Object.keys(summary.types).map((name) => ({
    name,
    value: scopedRecords.filter((record) => record.type === name).reduce((sum, record) => sum + record.amount, 0),
  })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value);

  const filteredAlerts = useMemo(
    () =>
      alerts
        .filter((alert) => selectedDays.has(alert.detectedAt.slice(0, 10)))
        .filter((alert) => riskFilter === "All risks" || alert.risk === riskFilter)
        .filter((alert) =>
          `${alert.id} ${alert.title} ${alert.description} ${alert.category} ${alert.wallet} ${alert.risk} ${alert.status}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
        .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
        .slice(0, 5),
    [alerts, riskFilter, search, selectedDays],
  );

  const filteredCases = cases.filter(
    (record) => record.status !== "Resolved" && record.status !== "Closed" &&
      (riskFilter === "All risks" || record.priority === riskFilter),
  );
  const openInvestigationCount = filteredCases.length;
  const adjacency = new Map<string, Set<string>>();
  networkExplorerEdges.forEach((edge) => {
    adjacency.set(edge.source, (adjacency.get(edge.source) ?? new Set()).add(edge.target));
    adjacency.set(edge.target, (adjacency.get(edge.target) ?? new Set()).add(edge.source));
  });
  const graphClusters: (typeof networkExplorerNodes)[] = [];
  const visited = new Set<string>();
  networkExplorerNodes.forEach((node) => {
    if (visited.has(node.id)) return;
    const stack = [node.id];
    const clusterIds = new Set<string>();
    while (stack.length) {
      const id = stack.pop()!;
      if (visited.has(id)) continue;
      visited.add(id);
      clusterIds.add(id);
      (adjacency.get(id) ?? new Set()).forEach((next) => { if (!visited.has(next)) stack.push(next); });
    }
    graphClusters.push(networkExplorerNodes.filter((entity) => clusterIds.has(entity.id)));
  });
  const filteredClusters = graphClusters.filter((cluster) => cluster.some((entity) =>
    (riskFilter === "All risks" || entity.risk === riskFilter) && (entity.risk === "High" || entity.risk === "Critical"),
  ));
  const highRiskNetworkCount = filteredClusters.length;
  const connectedWalletCount = networkExplorerNodes.filter((node) => node.type === "wallet").length;
  const sharedIntermediaryCount = new Set(networkExplorerNodes.flatMap((node) => getSharedIntermediaries(node.id).map((item) => item.intermediaryId))).size;
  const highRiskAgentCount = networkExplorerNodes.filter((node) => node.type === "agent" && (node.risk === "High" || node.risk === "Critical") && (riskFilter === "All risks" || node.risk === riskFilter)).length;
  const suspiciousMerchantCount = networkExplorerNodes.filter((node) => node.type === "merchant" && (node.risk === "High" || node.risk === "Critical") && (riskFilter === "All risks" || node.risk === riskFilter)).length;

  const kpis = [
    {
      label: "Transactions analyzed",
      value: formatNumber(summary.transactionCount),
      note: `Synthetic records · ${dateRange}`,
      icon: Activity,
      color: "text-blue-600",
      bg: "bg-blue-500/10",
      destination: "Transactions",
    },
    {
      label: "Suspicious transactions",
      value: formatNumber(summary.suspiciousCount),
      note: "High and critical sample risk labels",
      icon: ShieldAlert,
      color: "text-amber-500",
      bg: "bg-amber-400/10",
      destination: "Fraud Alerts",
    },
    {
      label: "High-risk networks",
      value: formatNumber(highRiskNetworkCount),
      note: "Connected components with elevated sample labels",
      icon: Network,
      color: "text-red-500",
      bg: "bg-red-400/10",
      destination: "Network Explorer",
    },
    {
      label: "Open investigations",
      value: formatNumber(openInvestigationCount),
      note: "Open and in-review demo cases",
      icon: BriefcaseBusiness,
      color: "text-emerald-600",
      bg: "bg-emerald-500/10",
      destination: "Case Management",
    },
    {
      label: "Total transaction volume",
      value: formatBDT(summary.volume),
      note: "Synthetic sample record amounts",
      icon: Wallet,
      color: "text-blue-600",
      bg: "bg-blue-500/10",
      destination: "Transactions",
    },
  ];

  const focalWalletId = "WAL-1024";
  const focalEdges = useMemo(() => networkExplorerEdges.filter((edge) => edge.source === focalWalletId || edge.target === focalWalletId), [focalWalletId]);
  const focalNodeIds = useMemo(() => new Set([focalWalletId, ...focalEdges.flatMap((edge) => [edge.source, edge.target])]), [focalEdges]);
  const focalNodes = useMemo(() => networkExplorerNodes.filter((node) => focalNodeIds.has(node.id)), [focalNodeIds]);
  const visibleGraphNodeIds = useMemo(() => new Set(focalNodes.map((node) => node.id)), [focalNodes]);
  const suspiciousFocalEdgeIds = useMemo(() => new Set(focalEdges.filter((edge) => edge.isFlagged || edge.risk === "High" || edge.risk === "Critical").map((edge) => edge.id)), [focalEdges]);
  const suspiciousFocalNodeIds = useMemo(() => new Set(focalEdges.filter((edge) => suspiciousFocalEdgeIds.has(edge.id)).flatMap((edge) => [edge.source, edge.target])), [focalEdges, suspiciousFocalEdgeIds]);
  const emptyGraphIds = useMemo(() => new Set<string>(), []);
  const selectedGraphEntity = focalNodes.find((node) => node.id === selectedGraphEntityId) ?? focalNodes.find((node) => node.id === focalWalletId) ?? null;
  const highRiskWallets = [...walletIntelligenceRecords]
    .filter((wallet) => (wallet.risk === "High" || wallet.risk === "Critical") && (riskFilter === "All risks" || wallet.risk === riskFilter))
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5);
  const cashInVolume = scopedRecords.filter((record) => record.type === "Cash In").reduce((sum, record) => sum + record.amount, 0);
  const cashOutVolume = scopedRecords.filter((record) => record.type === "Cash Out").reduce((sum, record) => sum + record.amount, 0);
  const suspiciousVolume = scopedRecords.filter((record) => record.risk === "High" || record.risk === "Critical").reduce((sum, record) => sum + record.amount, 0);
  const scopedTransactionIds = new Set(scopedRecords.map((record) => record.id));
  const scopedTransactions = transactions.filter((transaction) => scopedTransactionIds.has(transaction.id));
  const walletInflow = scopedTransactions.filter((transaction) => transaction.receiver.startsWith("WAL-")).reduce((sum, transaction) => sum + transaction.amount, 0);
  const walletOutflow = scopedTransactions.filter((transaction) => transaction.sender.startsWith("WAL-")).reduce((sum, transaction) => sum + transaction.amount, 0);
  const entityTypeCounts = ["wallet", "agent", "merchant"].map((type) => ({ type, count: networkExplorerNodes.filter((node) => node.type === type).length }));
  const recentSystemActivity = [...demoAuditEvents].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5);
  const latestActivityAt = recentSystemActivity[0]?.timestamp ?? "2026-12-04";
  const recentCases = [...filteredCases]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const resetView = () => {
    setDateRange("7D");
    setRiskFilter("All risks");
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Synthetic intelligence overview
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-[28px]">
            Financial Intelligence Overview
          </h1>
          <p className="mt-2 text-xs text-secondary">
            Monitor suspicious synthetic activity, identify connected entities, and review emerging risk networks.
          </p>
          <p className="mt-2 text-[9px] text-muted">Last updated {formatUserDate(latestActivityAt, true)} · synthetic frontend demo</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigate("Network Explorer")} className="fg-button fg-button-secondary h-9 text-[10px]">
            <Network size={13} aria-hidden="true" />Explore network
          </button>
          <label className="sr-only" htmlFor="dashboard-date-range">Date range</label>
          <select
            id="dashboard-date-range"
            aria-label="Dashboard date range"
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value)}
            className="fg-select h-9 px-3 text-[11px]"
          >
            <option value="24H">24H</option>
            <option value="7D">7D</option>
            <option value="30D">30D</option>
            <option value="90D">90D</option>
          </select>
          <label className="sr-only" htmlFor="dashboard-risk-filter">Risk filter</label>
          <select
            id="dashboard-risk-filter"
            aria-label="Dashboard risk filter"
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value as (typeof riskOptions)[number])}
            className="fg-select h-9 px-3 text-[11px]"
          >
            {riskOptions.map((risk) => <option key={risk}>{risk}</option>)}
          </select>
          <button type="button" onClick={resetView} className="fg-button fg-button-secondary h-9 text-[11px]">
            <RotateCcw size={13} aria-hidden="true" />
            Reset filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((metric) => {
          const Icon = metric.icon;
          return (
            <button
              key={metric.label}
              type="button"
              onClick={() => onNavigate(metric.destination)}
              className="fg-card p-3.5 text-left transition hover:border-accent/40 focus-visible:outline-offset-2 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-secondary">{metric.label}</span>
                <span className={`rounded-lg p-2 ${metric.bg} ${metric.color}`}><Icon size={16} aria-hidden="true" /></span>
              </div>
              <p className="mt-4 truncate text-[22px] font-bold tracking-tight text-primary">{metric.value}</p>
              <p className="mt-1 min-h-7 text-[9px] leading-4 text-muted">{metric.note}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-semibold text-teal-300">Open module <ArrowRight size={11} aria-hidden="true" /></span>
            </button>
          );
        })}
      </div>

      <section className="fg-card p-4 sm:p-5">
        <SectionHeading title="Transaction activity" subtitle={`Daily volume and transaction counts · synthetic demo data · ${dateRange}`} />
        {dailyTrend.length ? <div role="img" aria-label={`Synthetic transaction volume and normal versus suspicious transaction count by date. ${dailyTrend.map((item) => `${item.day}: volume ${formatBDT(item.volume)}, low and medium labels ${item.normal}, high and critical labels ${item.suspicious}`).join("; ")}`} className="h-[280px] w-full sm:h-[330px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#667085", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={24} tickFormatter={(value: string) => value.slice(5)} />
              <YAxis yAxisId="count" allowDecimals={false} tick={{ fill: "#667085", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="volume" orientation="right" tick={{ fill: "#667085", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
              <Tooltip contentStyle={chartTooltipStyle} labelFormatter={(value) => `Demo date ${value}`} formatter={(value, name) => [name === "Transaction volume" ? formatBDT(Number(value)) : formatNumber(Number(value)), name]} />
              <Legend wrapperStyle={{ fontSize: 10, color: "#667085" }} />
              <Bar yAxisId="count" dataKey="normal" name="Low / medium labels" stackId="activity" fill="#16856B" maxBarSize={18} />
              <Bar yAxisId="count" dataKey="suspicious" name="High / critical labels" stackId="activity" fill="#D99020" maxBarSize={18} radius={[3, 3, 0, 0]} />
              <Line yAxisId="volume" type="monotone" dataKey="volume" name="Transaction volume" stroke="#2563EB" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <div role="status" className="flex h-[280px] items-center justify-center rounded-lg border border-border text-xs text-secondary">No synthetic transactions match the selected period and risk filter.</div>}
        <p className="mt-2 text-[9px] text-muted">High / critical labels are review cues only; they do not prove wrongdoing.</p>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Risk distribution" subtitle="Filtered synthetic transaction records; labels do not establish wrongdoing" />
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(180px,0.8fr)_1fr]">
            <div aria-hidden="true" className="relative h-[205px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskDistribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={78} paddingAngle={3} stroke="none">
                    {riskDistribution.map((item) => <Cell key={item.name} fill={item.color} />)}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} formatter={(value, name) => [formatNumber(Number(value)), name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-primary">{formatNumber(summary.transactionCount)}</span>
                <span className="text-[9px] text-secondary">records</span>
              </div>
            </div>
            <div className="space-y-3 px-2">
              {riskDistribution.length ? riskDistribution.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: item.color }} /><span className="text-[11px] text-secondary">{item.name}</span></div>
                  <span className="text-[11px] font-semibold text-primary">{formatNumber(item.value)} <span className="font-normal text-muted">({summary.transactionCount ? Math.round(item.value / summary.transactionCount * 100) : 0}%)</span></span>
                </div>
              )) : <p className="text-xs text-secondary">No risk records in this filtered view.</p>}
              <div className="border-t border-border pt-3">
                <p className="mb-2 text-[9px] font-semibold uppercase tracking-wide text-secondary">High-risk wallet indicators</p>
                {networkExplorerNodes.filter((node) => node.type === "wallet" && (node.risk === "High" || node.risk === "Critical") && (riskFilter === "All risks" || node.risk === riskFilter)).slice(0, 3).map((node) => (
                  <button key={node.id} type="button" onClick={() => onNavigate("Wallet Intelligence", { type: "wallet", id: node.id })} className="flex w-full items-center justify-between gap-2 rounded-md py-1.5 text-left text-[10px] hover:text-accent"><span className="font-mono">{node.id}</span><span className="text-secondary">{node.connectedEntityCount} links · {node.risk}</span></button>
                ))}
                {!networkExplorerNodes.some((node) => node.type === "wallet" && (node.risk === "High" || node.risk === "Critical") && (riskFilter === "All risks" || node.risk === riskFilter)) && <p className="text-[9px] text-muted">No high-risk wallet indicators match this risk filter.</p>}
              </div>
            </div>
          </div>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Transaction flow insights" subtitle="Synthetic value by activity type for the selected period" />
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-background/40 p-2.5"><p className="flex items-center gap-1 text-[9px] text-secondary"><ArrowDownLeft size={11} className="text-teal-300" />Wallet inflow</p><p className="mt-1 text-xs font-semibold text-primary">{formatBDT(walletInflow)}</p></div>
            <div className="rounded-lg border border-border bg-background/40 p-2.5"><p className="flex items-center gap-1 text-[9px] text-secondary"><ArrowUpRight size={11} className="text-amber-300" />Wallet outflow</p><p className="mt-1 text-xs font-semibold text-primary">{formatBDT(walletOutflow)}</p></div>
            <div className="rounded-lg border border-border bg-background/40 p-2.5"><p className="flex items-center gap-1 text-[9px] text-secondary"><ArrowDownLeft size={11} className="text-teal-300" />Cash-in</p><p className="mt-1 text-xs font-semibold text-primary">{formatBDT(cashInVolume)}</p></div>
            <div className="rounded-lg border border-border bg-background/40 p-2.5"><p className="flex items-center gap-1 text-[9px] text-secondary"><ArrowUpRight size={11} className="text-amber-300" />Cash-out</p><p className="mt-1 text-xs font-semibold text-primary">{formatBDT(cashOutVolume)}</p></div>
            <div className="rounded-lg border border-border bg-background/40 p-2.5"><p className="text-[9px] text-secondary">High / critical value</p><p className="mt-1 text-xs font-semibold text-primary">{formatBDT(suspiciousVolume)}</p></div>
          </div>
          <div role="img" aria-label={`Transaction value by type. ${typeVolumeDistribution.map((item) => `${item.name}: ${formatBDT(item.value)}`).join("; ") || "No data"}`} className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeVolumeDistribution} layout="vertical" margin={{ top: 3, right: 14, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: "#667085", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                <YAxis type="category" dataKey="name" width={105} tick={{ fill: "#667085", fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [formatBDT(Number(value)), "Synthetic value"]} />
                <Bar dataKey="value" name="Transaction value" fill="#2563EB" radius={[0, 4, 4, 0]} maxBarSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {!typeVolumeDistribution.length && <p className="text-center text-xs text-secondary">No transaction types match this period and risk filter.</p>}
          <p className="mt-2 text-[9px] text-muted">Direction and type totals describe this local sample, not a live payment channel.</p>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <section className="fg-card overflow-hidden">
          <div className="p-4 sm:p-5">
              <SectionHeading
              title="Recent fraud alerts"
              subtitle="Synthetic alerts and current review status"
              action={<button type="button" onClick={() => onNavigate("Fraud Alerts")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">View alerts <ArrowRight size={12} /></button>}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="fg-table min-w-[860px]">
              <thead className="fg-table-header border-y"><tr className="text-[9px] uppercase tracking-wider text-secondary"><th className="px-4 py-3 text-left">Alert ID</th><th className="px-3 py-3 text-left">Category</th><th className="px-3 py-3 text-left">Related entity</th><th className="px-3 py-3 text-left">Risk</th><th className="px-3 py-3 text-left">Status</th><th className="px-3 py-3 text-left">Detected</th><th className="px-3 py-3 text-left">Action</th></tr></thead>
              <tbody>
                {filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="fg-table-row">
                    <td className="px-4 py-3"><button type="button" onClick={() => onNavigate("Fraud Alerts", { type: "alert", id: alert.id })} className="text-left"><span className="block text-[11px] font-semibold text-primary hover:text-accent">{alert.id}</span><span className="mt-1 block text-[9px] text-muted">{alert.title}</span></button></td>
                    <td className="px-3 py-3 text-[10px] text-secondary">{alert.category}</td>
                    <td className="px-3 py-3"><button type="button" onClick={() => onNavigate("Wallet Intelligence", { type: "wallet", id: alert.wallet })} className="font-mono text-[10px] text-accent hover:underline">{alert.wallet}</button></td>
                    <td className="px-3 py-3"><RiskBadge risk={alert.risk} /></td>
                    <td className="px-3 py-3 text-[10px] text-secondary">{alert.status}</td>
                    <td className="px-3 py-3 text-[10px] text-secondary">{formatUserDate(alert.detectedAt, true)}</td>
                    <td className="px-3 py-3"><div className="flex gap-1.5"><button type="button" onClick={() => onNavigate("Fraud Alerts", { type: "alert", id: alert.id })} className="text-[9px] font-semibold text-accent hover:underline">View alert</button>{alert.linkedCaseId && <button type="button" onClick={() => onNavigate("Investigation Workspace", { type: "case", id: alert.linkedCaseId! })} className="text-[9px] font-semibold text-accent hover:underline">Investigation</button>}</div></td>
                  </tr>
                ))}
                {!filteredAlerts.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-xs text-secondary">No synthetic alerts match the current search and risk filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-4 py-3 text-[9px] text-muted">Synthetic risk labels are review cues only and do not establish wrongdoing.</p>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading
            title="Suspicious network overview"
            subtitle="Connected transaction relationships from the shared network graph"
            action={<button type="button" onClick={() => onNavigate("Network Explorer", { type: "wallet", id: focalWalletId })} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">Explore full network <ArrowRight size={12} /></button>}
          />
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ label: "Wallets", value: connectedWalletCount }, { label: "Shared intermediaries", value: sharedIntermediaryCount }, { label: "High-risk agents", value: highRiskAgentCount }, { label: "Elevated merchants", value: suspiciousMerchantCount }].map((metric) => <div key={metric.label} className="rounded-lg border border-border bg-background/40 p-2.5"><p className="text-[9px] text-secondary">{metric.label}</p><p className="mt-1 text-sm font-semibold text-primary">{formatNumber(metric.value)}</p></div>)}
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[9px] text-secondary" aria-label="Relationship graph entity counts">Entity mix: {entityTypeCounts.map((item) => <button key={item.type} type="button" onClick={() => onNavigate(item.type === "wallet" ? "Wallet Intelligence" : item.type === "agent" ? "Agent Intelligence" : "Merchant Intelligence")} className="rounded border border-border px-2 py-1 capitalize hover:border-accent hover:text-accent">{item.type}s {formatNumber(item.count)}</button>)}</div>
          {focalNodes.length ? <NetworkGraphCanvas
            nodes={focalNodes}
            edges={focalEdges}
            visibleNodeIds={visibleGraphNodeIds}
            selectedNodeId={selectedGraphEntityId}
            suspiciousNodeIds={suspiciousFocalNodeIds}
            suspiciousEdgeIds={suspiciousFocalEdgeIds}
            highlightedNodeIds={emptyGraphIds}
            highlightedEdgeIds={emptyGraphIds}
            highlightMode={graphHighlightMode}
            onNodeSelect={(nodeId) => setSelectedGraphEntityId(nodeId ?? focalWalletId)}
            onHighlightModeChange={setGraphHighlightMode}
            onResetGraph={() => { setSelectedGraphEntityId(focalWalletId); setGraphResetKey((key) => key + 1); }}
            resetKey={graphResetKey}
            compact
          /> : <p role="status" className="rounded-lg border border-border p-5 text-center text-xs text-secondary">No connected synthetic entities are available in the graph.</p>}
          {focalNodes.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Select a connected graph entity"><span className="mr-1 text-[9px] text-muted">Select entity:</span>{focalNodes.map((node) => <button key={node.id} type="button" aria-pressed={selectedGraphEntity?.id === node.id} onClick={() => setSelectedGraphEntityId(node.id)} className={`rounded border px-2 py-1 font-mono text-[9px] ${selectedGraphEntity?.id === node.id ? "border-accent/50 text-accent" : "border-border text-secondary hover:text-primary"}`}>{node.id}</button>)}</div>}
          {selectedGraphEntity && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/40 p-3"><span><span className="font-mono text-[10px] font-semibold text-primary">{selectedGraphEntity.id}</span><span className="ml-2 text-[9px] text-secondary">{selectedGraphEntity.type} · {selectedGraphEntity.transactionCount} sample transactions · {selectedGraphEntity.connectedEntityCount} connected entities</span></span><button type="button" onClick={() => onNavigate(selectedGraphEntity.type === "wallet" ? "Wallet Intelligence" : selectedGraphEntity.type === "agent" ? "Agent Intelligence" : "Merchant Intelligence", { type: selectedGraphEntity.type, id: selectedGraphEntity.id })} className="fg-button fg-button-secondary fg-button-sm text-[9px]">Open profile</button></div>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[9px] text-secondary" aria-label="Relationship graph entity totals">{entityTypeCounts.map((item) => <span key={item.type} className="rounded border border-border px-2 py-1 capitalize">{item.type}s {formatNumber(item.count)}</span>)}</div>
          <p className="mt-3 flex items-start gap-2 text-[9px] leading-4 text-muted"><CircleAlert size={12} className="mt-0.5 shrink-0 text-warning" />High-risk labels and flagged links are synthetic review cues, not findings or proof of fraud.</p>
        </section>
      </div>

      <section className="fg-card overflow-hidden">
        <div className="p-4 sm:p-5"><SectionHeading title="High-risk wallets" subtitle="Ranked synthetic wallet profiles · risk score is illustrative and requires human review" action={<button type="button" onClick={() => onNavigate("Wallet Intelligence")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">All wallets <ArrowRight size={12} /></button>} /></div>
        <div className="overflow-x-auto"><table className="fg-table min-w-[780px]"><thead className="fg-table-header border-y"><tr className="text-[9px] uppercase tracking-wider text-secondary"><th className="px-4 py-3 text-left">Wallet</th><th className="px-3 py-3 text-left">Illustrative risk score</th><th className="px-3 py-3 text-left">Transactions</th><th className="px-3 py-3 text-left">Connected entities</th><th className="px-3 py-3 text-left">Review indicator</th><th className="px-3 py-3 text-left">Action</th></tr></thead><tbody>
          {highRiskWallets.map((wallet) => <tr key={wallet.id} className="fg-table-row"><td className="px-4 py-3"><button type="button" onClick={() => onNavigate("Wallet Intelligence", { type: "wallet", id: wallet.id })} className="font-mono text-[10px] font-semibold text-accent hover:underline">{wallet.id}</button></td><td className="px-3 py-3"><span className="text-[10px] font-semibold text-primary">{wallet.riskScore}/100</span><span className="ml-2"><RiskBadge risk={wallet.risk} /></span></td><td className="px-3 py-3 text-[10px] text-secondary">{formatNumber(wallet.transactionCount)}</td><td className="px-3 py-3 text-[10px] text-secondary">{formatNumber(wallet.counterpartyIds.length)}</td><td className="px-3 py-3 text-[10px] text-secondary">{wallet.investigationStatus}</td><td className="px-3 py-3"><button type="button" onClick={() => onNavigate("Wallet Intelligence", { type: "wallet", id: wallet.id })} className="fg-button fg-button-secondary fg-button-sm text-[9px]">View profile</button></td></tr>)}
          {!highRiskWallets.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-xs text-secondary">No high-risk wallet profiles are available in the synthetic dataset.</td></tr>}
        </tbody></table></div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Recent investigations" subtitle="Active demo cases and current ownership" action={<button type="button" onClick={() => onNavigate("Case Management")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">All cases <ArrowRight size={12} /></button>} />
          <div className="space-y-1">
            {recentCases.map((record) => (
              <div key={record.id} className="fg-list-row flex flex-wrap items-start gap-3 rounded-lg px-2 py-3 transition hover:bg-white/[0.035]">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-400/10 text-teal-300"><Clock3 size={13} /></span>
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-primary"><span>{record.title}</span><span className="font-mono text-[9px] text-muted">{record.id}</span><RiskBadge risk={record.priority} /></span><span className="mt-1 block text-[10px] leading-4 text-secondary">{record.status} · assigned to {record.assignedTo} · updated {formatUserDate(record.updatedAt, true)}</span></span>
                <div className="flex gap-2"><button type="button" onClick={() => onNavigate("Case Management", { type: "case", id: record.id })} className="fg-button fg-button-secondary fg-button-sm text-[9px]">Case details</button><button type="button" onClick={() => onNavigate("Investigation Workspace", { type: "case", id: record.id })} className="fg-button fg-button-ghost fg-button-sm text-[9px]">Workspace</button></div>
              </div>
            ))}
            {!recentCases.length && <p className="py-5 text-center text-xs text-secondary">No active cases match this risk filter.</p>}
          </div>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Recent system activity" subtitle="Illustrative local demo log events" action={<button type="button" onClick={() => onNavigate("Audit Logs")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">Audit logs <ArrowRight size={12} /></button>} />
          <div className="space-y-1">{recentSystemActivity.map((event) => <button key={event.id} type="button" onClick={() => onNavigate(event.module)} className="fg-list-row flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-white/[0.035]"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-300" /><span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold text-primary">{event.action}</span><span className="mt-0.5 block text-[9px] text-secondary">{event.module} · {event.relatedEntity}</span></span><time className="shrink-0 text-[9px] text-muted">{formatUserDate(event.timestamp, true)}</time></button>)}
            {!recentSystemActivity.length && <p className="py-5 text-center text-xs text-secondary">No synthetic system activity is available.</p>}
          </div>
          <p className="mt-3 border-t border-border pt-3 text-[9px] text-muted">These are illustrative demo events, not tamper-proof audit records.</p>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[9px] text-muted">
        <span>FinGraph AI · static frontend demonstration</span>
        <span>All dashboard figures use synthetic demo data</span>
      </div>
    </div>
  );
}
