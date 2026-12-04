import type { RiskLevel, TransactionRecord, TransactionType } from "@/types/domain";
import { filterTransactions, type TransactionDateRange } from "@/lib/transactions";

export type TransactionAnalyticsFilters = {
  dateRange: TransactionDateRange;
  type: TransactionType | "All Types";
};

const riskLevels: RiskLevel[] = ["Low", "Medium", "High", "Critical"];
const types: TransactionType[] = ["Send Money", "Cash Out", "Cash In", "Merchant Payment"];

export function buildTransactionAnalytics(
  records: TransactionRecord[],
  filters: TransactionAnalyticsFilters,
) {
  const filteredRecords = filterTransactions(records, {
    query: "",
    dateRange: filters.dateRange,
    type: filters.type,
    risk: "All Risk Levels",
    status: "All Statuses",
    minAmount: "",
    maxAmount: "",
  });

  const byDay = new Map<string, {
    day: string;
    count: number;
    volume: number;
    incoming: number;
    outgoing: number;
    Low: number;
    Medium: number;
    High: number;
    Critical: number;
  }>();
  const byHour = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    count: 0,
    volume: 0,
  }));
  const typeCounts = Object.fromEntries(types.map((type) => [type, { count: 0, volume: 0 }])) as Record<TransactionType, { count: number; volume: number }>;
  let totalVolume = 0;
  let incomingVolume = 0;
  let outgoingVolume = 0;
  let flaggedCount = 0;

  filteredRecords.forEach((record) => {
    const day = record.time.slice(0, 10);
    const hour = Number(record.time.slice(11, 13));
    const daily = byDay.get(day) ?? {
      day,
      count: 0,
      volume: 0,
      incoming: 0,
      outgoing: 0,
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0,
    };
    daily.count += 1;
    daily.volume += record.amount;
    daily[record.risk] += 1;
    if (record.type === "Cash In") {
      daily.incoming += record.amount;
      incomingVolume += record.amount;
    }
    if (record.type === "Cash Out") {
      daily.outgoing += record.amount;
      outgoingVolume += record.amount;
    }
    byDay.set(day, daily);

    if (Number.isInteger(hour) && hour >= 0 && hour < 24) {
      byHour[hour].count += 1;
      byHour[hour].volume += record.amount;
    }
    typeCounts[record.type].count += 1;
    typeCounts[record.type].volume += record.amount;
    totalVolume += record.amount;
    if (record.status === "Flagged") flaggedCount += 1;
  });

  const dailyActivity = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  const dailyVolume = dailyActivity.map(({ day, volume }) => ({ day, volume }));
  const riskTrends = dailyActivity.map(({ day, Low, Medium, High, Critical }) => ({ day, Low, Medium, High, Critical }));
  const activeDays = dailyActivity.length;
  const dates = filteredRecords.map((record) => record.time.slice(0, 10)).sort();
  const calendarDays = dates.length
    ? Math.max(1, Math.round((Date.parse(`${dates[dates.length - 1]}T00:00:00Z`) - Date.parse(`${dates[0]}T00:00:00Z`)) / 86_400_000) + 1)
    : 0;
  const periodDays = filters.dateRange === "All dates"
    ? calendarDays
    : filters.dateRange === "Last 24 hours"
      ? 1
      : filters.dateRange === "Last 7 days"
        ? 7
        : 30;

  return {
    records: filteredRecords,
    totalCount: filteredRecords.length,
    totalVolume,
    averageValue: filteredRecords.length ? totalVolume / filteredRecords.length : 0,
    frequencyPerDay: periodDays ? filteredRecords.length / periodDays : 0,
    flaggedCount,
    flaggedPercentage: filteredRecords.length ? flaggedCount / filteredRecords.length * 100 : 0,
    incomingVolume,
    outgoingVolume,
    activeDays,
    dailyVolume,
    dailyActivity,
    hourlyActivity: byHour,
    typeDistribution: types.map((type) => ({ type, ...typeCounts[type] })),
    riskTrends,
    riskLevels,
  };
}
