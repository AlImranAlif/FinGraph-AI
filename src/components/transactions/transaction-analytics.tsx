"use client";

import { useMemo, useState } from "react";
import { transactions } from "@/data/mock/transactions";
import { buildTransactionAnalytics } from "@/lib/transaction-analytics";
import { formatBDT, formatNumber } from "@/lib/format";
import type { TransactionDateRange } from "@/lib/transactions";
import type { TransactionType } from "@/types/domain";
import {
  Activity,
  BarChart3,
  Clock3,
  Percent,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const dateRanges: TransactionDateRange[] = ["All dates", "Last 24 hours", "Last 7 days", "Last 30 days"];
const transactionTypes: (TransactionType | "All Types")[] = [
  "All Types",
  "Send Money",
  "Cash Out",
  "Cash In",
  "Merchant Payment",
];

const tooltipStyle = {
  background: "#172438",
  border: "1px solid #27364B",
  borderRadius: 8,
  color: "#F1F5F9",
  fontSize: 11,
};

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="fg-card min-w-0 p-4 sm:p-5">
      <h3 className="text-xs font-semibold text-primary">{title}</h3>
      <p className="mt-1 text-[9px] leading-4 text-secondary">{subtitle}</p>
      <p className="sr-only">Chart description: {title}. {subtitle}. The chart presents illustrative synthetic transaction data; use its visible tooltip and legend for values.</p>
      {children}
    </section>
  );
}

function NoChartData({ message }: { message: string }) {
  return <div className="mt-4 flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border px-5 text-center text-[10px] leading-5 text-secondary">{message}</div>;
}

export function TransactionAnalytics() {
  const [dateRange, setDateRange] = useState<TransactionDateRange>("All dates");
  const [type, setType] = useState<TransactionType | "All Types">("All Types");
  const analytics = useMemo(
    () => buildTransactionAnalytics(transactions, { dateRange, type }),
    [dateRange, type],
  );
  const isEmpty = analytics.totalCount === 0;
  const hasCashInOut = analytics.incomingVolume > 0 || analytics.outgoingVolume > 0;
  const typesWithActivity = analytics.typeDistribution.filter((item) => item.count > 0);
  const hourlyHasActivity = analytics.hourlyActivity.some((item) => item.count > 0);

  const statCards = [
    { label: "Average transaction value", value: formatBDT(analytics.averageValue), note: "Across filtered sample records", icon: Wallet },
    { label: "Transaction frequency", value: analytics.frequencyPerDay.toFixed(1), note: "Records per calendar day in range", icon: Activity },
    { label: "Flagged transaction share", value: `${analytics.flaggedPercentage.toFixed(1)}%`, note: `${analytics.flaggedCount} flagged of ${analytics.totalCount} records`, icon: Percent },
    { label: "Filtered transaction volume", value: formatBDT(analytics.totalVolume), note: `${formatNumber(analytics.totalCount)} synthetic records`, icon: BarChart3 },
  ];

  return (
    <section aria-labelledby="transaction-analytics-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-border bg-secondary/45 p-4 sm:p-5">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-teal-300">Illustrative analytics</p>
          <h2 id="transaction-analytics-title" className="mt-1 text-base font-semibold text-primary">Transaction analytics</h2>
          <p className="mt-1 max-w-2xl text-[10px] leading-4 text-secondary">Charts and metrics are calculated from this page&apos;s local synthetic transaction records. Cash-in is treated as incoming and cash-out as outgoing; other transaction types remain in the type distribution.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="analytics-date-range">Analytics date range</label>
          <select id="analytics-date-range" aria-label="Analytics date range" value={dateRange} onChange={(event) => setDateRange(event.target.value as TransactionDateRange)} className="fg-select h-9 px-3 text-[10px] text-slate-300">
            {dateRanges.map((range) => <option key={range}>{range}</option>)}
          </select>
          <label className="sr-only" htmlFor="analytics-transaction-type">Analytics transaction type</label>
          <select id="analytics-transaction-type" aria-label="Analytics transaction type" value={type} onChange={(event) => setType(event.target.value as TransactionType | "All Types")} className="fg-select h-9 px-3 text-[10px] text-slate-300">
            {transactionTypes.map((transactionType) => <option key={transactionType}>{transactionType}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return <div key={card.label} className="fg-card p-4"><div className="flex items-center justify-between gap-2"><p className="text-[10px] font-medium text-secondary">{card.label}</p><Icon size={15} aria-hidden="true" className="shrink-0 text-teal-300" /></div><p className="mt-3 truncate text-xl font-bold text-primary">{card.value}</p><p className="mt-1 text-[9px] text-muted">{card.note}</p></div>;
        })}
      </div>

      {isEmpty ? (
        <div role="status" className="fg-card flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
          <BarChart3 size={22} aria-hidden="true" className="text-muted" />
          <h3 className="mt-3 text-sm font-semibold text-primary">No records in this analytics view</h3>
          <p className="mt-1 max-w-md text-[10px] leading-5 text-secondary">Try another date range or transaction type. Summary metrics and charts use the same filtered synthetic records.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel title="Transaction volume trends" subtitle={`Daily transaction value · ${dateRange} · BDT`}>
              <div className="mt-3 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyVolume} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={20} tickFormatter={(value: string) => value.slice(5)} />
                    <YAxis tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(day) => `Sample date ${day}`} formatter={(value) => [formatBDT(Number(value)), "Transaction volume"]} />
                    <Line type="monotone" dataKey="volume" name="Transaction volume" stroke="#2DD4BF" strokeWidth={2.5} dot={{ r: 3, fill: "#2DD4BF", strokeWidth: 0 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>

            <ChartPanel title="Incoming vs outgoing volume" subtitle="Cash-in (incoming) and cash-out (outgoing) amounts by day">
              {hasCashInOut ? <div className="mt-3 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailyActivity} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={20} tickFormatter={(value: string) => value.slice(5)} />
                    <YAxis tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(day) => `Sample date ${day}`} formatter={(value, name) => [formatBDT(Number(value)), name]} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94A3B8" }} />
                    <Bar dataKey="incoming" name="Cash-in · incoming" fill="#2DD4BF" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="outgoing" name="Cash-out · outgoing" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div> : <NoChartData message="No cash-in or cash-out records in this filtered view. Choose All Types, Cash In, or Cash Out to see directional volume." />}
            </ChartPanel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel title="Transaction type distribution" subtitle="Record count grouped by type">
              {typesWithActivity.length ? <div className="mt-3 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typesWithActivity} layout="vertical" margin={{ top: 4, right: 20, left: 12, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="type" width={112} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatNumber(Number(value)), "Transactions"]} />
                    <Bar dataKey="count" name="Record count" fill="#2DD4BF" radius={[0, 4, 4, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div> : <NoChartData message="No transaction types match these analytics filters." />}
            </ChartPanel>

            <ChartPanel title="Risk-level trends" subtitle="Daily sample-record counts by assigned risk label">
              <div className="mt-3 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.riskTrends} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={20} tickFormatter={(value: string) => value.slice(5)} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(day) => `Sample date ${day}`} formatter={(value, name) => [formatNumber(Number(value)), name]} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94A3B8" }} />
                    <Area type="monotone" dataKey="Low" stackId="risk" stroke="#2DD4BF" fill="#2DD4BF" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="Medium" stackId="risk" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="High" stackId="risk" stroke="#F97316" fill="#F97316" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="Critical" stackId="risk" stroke="#EF4444" fill="#EF4444" fillOpacity={0.18} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartPanel title="Hourly activity" subtitle="Transaction count grouped by hour of the recorded sample timestamp">
              {hourlyHasActivity ? <div className="mt-3 h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.hourlyActivity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="hour" interval={2} tick={{ fill: "#94A3B8", fontSize: 8 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(hour) => `Hour ${hour}`} formatter={(value, name) => [name === "Record count" ? formatNumber(Number(value)) : formatBDT(Number(value)), name]} />
                    <Bar dataKey="count" name="Record count" fill="#38BDF8" radius={[3, 3, 0, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div> : <NoChartData message="No hourly activity is available for the selected date and type." />}
            </ChartPanel>

            <ChartPanel title="Daily activity" subtitle="Number of transactions by sample date">
              {analytics.dailyActivity.length ? <div className="mt-3 h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyActivity} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="#27364B" strokeDasharray="3 4" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={20} tickFormatter={(value: string) => value.slice(5)} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(day) => `Sample date ${day}`} formatter={(value) => [formatNumber(Number(value)), "Transactions"]} />
                    <Line type="monotone" dataKey="count" name="Transaction count" stroke="#A78BFA" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div> : <NoChartData message="No daily activity is available for the selected date and type." />}
            </ChartPanel>
          </div>
        </>
      )}

      <p className="flex items-center gap-1.5 text-[9px] text-muted"><Clock3 size={11} aria-hidden="true" />Frequency uses calendar days in the selected sample period. Percentages and risk labels describe synthetic records only.</p>
    </section>
  );
}
