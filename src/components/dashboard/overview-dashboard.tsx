"use client";

import { useMemo, useState } from "react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { alerts, networks } from "@/data/mock/dashboard";
import { dashboardActivity } from "@/data/mock/dashboard-activity";
import { cases } from "@/data/mock/cases";
import { formatBDT, formatNumber, formatUserDate } from "@/lib/format";
import type { DemoRecordReference, RiskLevel } from "@/types/domain";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CircleAlert,
  Clock3,
  Network,
  RefreshCw,
  ShieldAlert,
  Wallet,
  Play,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
  Low: "#2DD4BF",
  Medium: "#F59E0B",
  High: "#F97316",
  Critical: "#EF4444",
};

const chartTooltipStyle = {
  background: "#172438",
  border: "1px solid #27364B",
  borderRadius: 8,
  color: "#F1F5F9",
  fontSize: 11,
};

type OverviewDashboardProps = {
  search: string;
  onNavigate: (page: string, selection?: DemoRecordReference) => void;
  onStartGuidedJourney: () => void;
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

export function OverviewDashboard({ search, onNavigate, onStartGuidedJourney }: OverviewDashboardProps) {
  const [dateRange, setDateRange] = useState("7 days");
  const [riskFilter, setRiskFilter] = useState<(typeof riskOptions)[number]>("All risks");

  const selectedDayCount = dateRange === "24 hours" ? 1 : dateRange === "30 days" ? 30 : 7;
  const scopedRecords = useMemo(() => {
    const daySet = new Set(
      dashboardActivity
        .map((record) => record.day)
        .sort()
        .slice(-selectedDayCount),
    );
    return dashboardActivity.filter(
      (record) =>
        daySet.has(record.day) &&
        (riskFilter === "All risks" || record.risk === riskFilter),
    );
  }, [riskFilter, selectedDayCount]);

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
    const grouped = new Map<string, { day: string; volume: number; suspicious: number }>();
    scopedRecords.forEach((record) => {
      const point = grouped.get(record.day) ?? {
        day: record.day,
        volume: 0,
        suspicious: 0,
      };
      point.volume += record.amount;
      if (record.risk === "High" || record.risk === "Critical") point.suspicious += 1;
      grouped.set(record.day, point);
    });
    return [...grouped.values()].sort((a, b) => a.day.localeCompare(b.day));
  }, [scopedRecords]);

  const riskDistribution = (Object.entries(summary.risk) as [RiskLevel, number][])
    .map(([name, value]) => ({ name, value, color: riskColors[name] }))
    .filter((item) => item.value > 0);
  const typeDistribution = Object.entries(summary.types)
    .map(([name, value]) => ({ name, value }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const filteredAlerts = useMemo(
    () =>
      alerts
        .filter((alert) => alert.risk === "Critical" || alert.risk === "High")
        .filter((alert) => riskFilter === "All risks" || alert.risk === riskFilter)
        .filter((alert) =>
          `${alert.id} ${alert.title} ${alert.description} ${alert.wallet} ${alert.risk}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )
        .sort((a, b) => b.score - a.score)
        .slice(0, 5),
    [riskFilter, search],
  );

  const filteredNetworks = networks.filter(
    (network) => riskFilter === "All risks" || network.risk === riskFilter,
  );
  const filteredCases = cases.filter(
    (record) => record.status !== "Resolved" &&
      (riskFilter === "All risks" || record.priority === riskFilter),
  );
  const openInvestigationCount = filteredCases.length;
  const highRiskNetworkCount = filteredNetworks.filter(
    (network) => network.risk === "High" || network.risk === "Critical",
  ).length;

  const kpis = [
    {
      label: "Transactions analyzed",
      value: formatNumber(summary.transactionCount),
      note: `Synthetic records · ${dateRange}`,
      icon: Activity,
      color: "text-sky-300",
      bg: "bg-sky-400/10",
      destination: "Transactions",
    },
    {
      label: "Suspicious transactions",
      value: formatNumber(summary.suspiciousCount),
      note: "High and critical sample risk labels",
      icon: ShieldAlert,
      color: "text-amber-300",
      bg: "bg-amber-400/10",
      destination: "Fraud Alerts",
    },
    {
      label: "High-risk networks",
      value: formatNumber(highRiskNetworkCount),
      note: "Synthetic network summaries",
      icon: Network,
      color: "text-red-300",
      bg: "bg-red-400/10",
      destination: "Network Explorer",
    },
    {
      label: "Open investigations",
      value: formatNumber(openInvestigationCount),
      note: "Open and in-review demo cases",
      icon: BriefcaseBusiness,
      color: "text-teal-300",
      bg: "bg-teal-400/10",
      destination: "Case Management",
    },
    {
      label: "Total transaction volume",
      value: formatBDT(summary.volume),
      note: "Synthetic sample record amounts",
      icon: Wallet,
      color: "text-violet-300",
      bg: "bg-violet-400/10",
      destination: "Transactions",
    },
  ];

  const topNetworks = [...filteredNetworks]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const recentCases = [...filteredCases]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const resetView = () => {
    setDateRange("7 days");
    setRiskFilter("All risks");
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-400">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
            Synthetic intelligence overview
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-[28px]">
            Overview Dashboard
          </h1>
          <p className="mt-2 text-xs text-secondary">
            Illustrative MFS activity for interface demonstration. This is not live monitoring.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onStartGuidedJourney} className="fg-button fg-button-primary h-9 text-[10px]">
            <Play size={13} aria-hidden="true" />Start guided sample
          </button>
          <button type="button" onClick={() => onNavigate("Network Explorer")} className="fg-button fg-button-secondary h-9 text-[10px]">
            <Network size={13} aria-hidden="true" />Explore network
          </button>
          <label className="sr-only" htmlFor="dashboard-date-range">Date range</label>
          <select
            id="dashboard-date-range"
            aria-label="Dashboard date range"
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value)}
            className="fg-select h-9 px-3 text-[11px] text-slate-300"
          >
            <option>24 hours</option>
            <option>7 days</option>
            <option>30 days</option>
          </select>
          <label className="sr-only" htmlFor="dashboard-risk-filter">Risk filter</label>
          <select
            id="dashboard-risk-filter"
            aria-label="Dashboard risk filter"
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value as (typeof riskOptions)[number])}
            className="fg-select h-9 px-3 text-[11px] text-slate-300"
          >
            {riskOptions.map((risk) => <option key={risk}>{risk}</option>)}
          </select>
          <button type="button" onClick={resetView} className="fg-button fg-button-secondary h-9 text-[11px]">
            <RefreshCw size={13} aria-hidden="true" />
            Reset view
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
              className="fg-card p-4 text-left transition hover:border-[#3B536B] focus-visible:outline-offset-2"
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Transaction volume over time" subtitle={`Total synthetic transaction value · ${dateRange}`} />
          <div role="img" aria-label={`Transaction volume by date. Illustrative synthetic data. ${dailyTrend.map((item) => `${item.day}: ${formatBDT(item.volume)}`).join("; ")}`} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#26364B" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={24} tickFormatter={(value: string) => value.slice(5)} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                <Tooltip contentStyle={chartTooltipStyle} labelFormatter={(value) => `Demo date ${value}`} formatter={(value) => [formatBDT(Number(value)), "Volume"]} />
                <Line type="monotone" dataKey="volume" name="Transaction volume" stroke="#2DD4BF" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#2DD4BF", stroke: "#0B1220", strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[9px] text-muted">Amounts are aggregated from synthetic dashboard records.</p>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Suspicious activity trend" subtitle="High and critical sample risk labels by day" />
          <div role="img" aria-label={`High and critical illustrative sample records by date. ${dailyTrend.map((item) => `${item.day}: ${item.suspicious}`).join("; ")}`} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#26364B" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={24} tickFormatter={(value: string) => value.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} labelFormatter={(value) => `Demo date ${value}`} formatter={(value) => [formatNumber(Number(value)), "Sample records"]} />
                <Line type="monotone" dataKey="suspicious" name="High and critical" stroke="#F59E0B" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#F59E0B", stroke: "#0B1220", strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[9px] text-muted">Risk labels are illustrative and do not establish fraud.</p>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Risk distribution" subtitle="Filtered synthetic transaction records" />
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
            </div>
          </div>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Transaction type distribution" subtitle="Counts from the same filtered sample records" />
          <div role="img" aria-label={`Transaction type counts. ${typeDistribution.map((item) => `${item.name}: ${item.value}`).join("; ") || "No data"}`} className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeDistribution} layout="vertical" margin={{ top: 3, right: 14, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="#26364B" strokeDasharray="3 4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={105} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => [formatNumber(Number(value)), "Transactions"]} />
                <Bar dataKey="value" name="Transactions" fill="#2DD4BF" radius={[0, 4, 4, 0]} maxBarSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {!typeDistribution.length && <p className="text-center text-xs text-secondary">No transaction types in this filtered view.</p>}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <section className="fg-card overflow-hidden">
          <div className="p-4 sm:p-5">
            <SectionHeading
              title="Recent high-priority alerts"
              subtitle="Synthetic alerts for investigator review"
              action={<button type="button" onClick={() => onNavigate("Fraud Alerts")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">View alerts <ArrowRight size={12} /></button>}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="fg-table min-w-[620px]">
              <thead className="fg-table-header border-y"><tr className="text-[9px] uppercase tracking-wider text-secondary"><th className="px-4 py-3 text-left">Alert</th><th className="px-3 py-3 text-left">Wallet</th><th className="px-3 py-3 text-left">Risk</th><th className="px-3 py-3 text-left">Score</th><th className="px-3 py-3 text-left">Detected</th></tr></thead>
              <tbody>
                {filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="fg-table-row">
                    <td className="px-4 py-3"><button type="button" onClick={() => onNavigate("Fraud Alerts", { type: "alert", id: alert.id })} className="text-left"><span className="block text-[11px] font-semibold text-primary hover:text-accent">{alert.title}</span><span className="mt-1 block text-[9px] text-muted">{alert.id}</span></button></td>
                    <td className="px-3 py-3 font-mono text-[10px] text-secondary">{alert.wallet}</td>
                    <td className="px-3 py-3"><RiskBadge risk={alert.risk} /></td>
                    <td className="px-3 py-3 text-[10px] font-semibold text-primary">{alert.score}<span className="font-normal text-muted"> / 100</span></td>
                    <td className="px-3 py-3 text-[10px] text-secondary">{formatUserDate(alert.time, true)}</td>
                  </tr>
                ))}
                {!filteredAlerts.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-xs text-secondary">No synthetic alerts match the current search and risk filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-4 py-3 text-[9px] text-muted">Illustrative alert scores are not proof of fraud.</p>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading
            title="Top suspicious network summaries"
            subtitle="Synthetic connected-entity examples"
            action={<button type="button" onClick={() => onNavigate("Network Explorer")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">Explore <ArrowRight size={12} /></button>}
          />
          <div className="space-y-3">
            {topNetworks.map((network) => (
              <button key={network.id} type="button" onClick={() => onNavigate("Network Explorer")} className="w-full rounded-lg border border-border bg-background/50 p-3 text-left transition hover:border-[#3B536B]">
                <div className="flex items-center justify-between gap-2"><span className="font-mono text-[10px] font-semibold text-primary">{network.id}</span><RiskBadge risk={network.risk} /></div>
                <div className="mt-3 flex items-center justify-between gap-3 text-[10px]"><span className="text-secondary">{network.wallets} connected wallets</span><span className="font-semibold text-primary">Illustrative score {network.score}/100</span></div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-red-400" style={{ width: `${network.score}%` }} /></div>
              </button>
            ))}
            {!topNetworks.length && <p className="rounded-lg border border-border p-5 text-center text-xs text-secondary">No network summaries match this risk filter.</p>}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-teal-400/10 bg-teal-400/[0.04] p-3"><CircleAlert size={14} className="mt-0.5 shrink-0 text-teal-300" /><p className="text-[9px] leading-4 text-secondary">Network scores are illustrative signals for human review, not conclusions about account holders.</p></div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Recent investigation activity" subtitle="Latest updates in synthetic demo cases" action={<button type="button" onClick={() => onNavigate("Case Management")} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">Open cases <ArrowRight size={12} /></button>} />
          <div className="space-y-1">
            {recentCases.map((record) => (
              <button key={record.id} type="button" onClick={() => onNavigate("Case Management", { type: "case", id: record.id })} className="flex w-full items-start gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-white/[0.035]">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-400/10 text-teal-300"><Clock3 size={13} /></span>
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-primary"><span>{record.title}</span><span className="font-mono text-[9px] text-muted">{record.id}</span></span><span className="mt-1 block text-[10px] leading-4 text-secondary">{record.status} · assigned to {record.assignedTo} · updated {formatUserDate(record.updatedAt, true)}</span></span>
                <RiskBadge risk={record.priority} />
              </button>
            ))}
            {!recentCases.length && <p className="py-5 text-center text-xs text-secondary">No open cases match this risk filter.</p>}
          </div>
        </section>

        <section className="fg-card p-4 sm:p-5">
          <SectionHeading title="Detection activity summary" subtitle="Rule-like demo signals calculated from synthetic records" />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-background/45 p-3"><p className="text-[9px] text-secondary">Sample records reviewed</p><p className="mt-2 text-xl font-bold text-primary">{formatNumber(summary.transactionCount)}</p></div>
            <div className="rounded-lg border border-border bg-background/45 p-3"><p className="text-[9px] text-secondary">High / critical labels</p><p className="mt-2 text-xl font-bold text-amber-300">{formatNumber(summary.suspiciousCount)}</p></div>
            <div className="rounded-lg border border-border bg-background/45 p-3"><p className="text-[9px] text-secondary">Illustrative label share</p><p className="mt-2 text-xl font-bold text-primary">{summary.transactionCount ? Math.round(summary.suspiciousCount / summary.transactionCount * 100) : 0}%</p></div>
            <div className="rounded-lg border border-border bg-background/45 p-3"><p className="text-[9px] text-secondary">Open demo cases</p><p className="mt-2 text-xl font-bold text-primary">{formatNumber(openInvestigationCount)}</p></div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3"><ArrowUpRight size={14} className="mt-0.5 shrink-0 text-warning" /><p className="text-[9px] leading-4 text-secondary">These counts describe only this local sample. They are not model performance or real-world detection outcomes.</p></div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[9px] text-muted">
        <span>FinGraph AI · static frontend demonstration</span>
        <span className="inline-flex items-center gap-1.5"><RefreshCw size={11} />All dashboard figures use synthetic demo data</span>
      </div>
    </div>
  );
}
