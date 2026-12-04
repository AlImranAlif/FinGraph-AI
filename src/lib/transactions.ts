import type { RiskLevel, TransactionRecord, TransactionStatus, TransactionType } from "@/types/domain";

export type TransactionDateRange = "All dates" | "Last 24 hours" | "Last 7 days" | "Last 30 days";
export type TransactionSortKey = "amount" | "time" | "risk";
export type TransactionSortDirection = "asc" | "desc";

export type TransactionFilters = {
  query: string;
  dateRange: TransactionDateRange;
  type: TransactionType | "All Types";
  risk: RiskLevel | "All Risk Levels";
  status: TransactionStatus | "All Statuses";
  minAmount: string;
  maxAmount: string;
};

const riskOrder: Record<RiskLevel, number> = {
  Low: 0,
  Medium: 1,
  High: 2,
  Critical: 3,
};

export function filterTransactions(
  records: TransactionRecord[],
  filters: TransactionFilters,
): TransactionRecord[] {
  const latestTimestamp = Math.max(...records.map((record) => new Date(record.time).getTime()), 0);
  const dateWindow = {
    "All dates": Number.POSITIVE_INFINITY,
    "Last 24 hours": 24 * 60 * 60 * 1000,
    "Last 7 days": 7 * 24 * 60 * 60 * 1000,
    "Last 30 days": 30 * 24 * 60 * 60 * 1000,
  }[filters.dateRange];
  const query = filters.query.trim().toLowerCase();
  const minAmount = filters.minAmount.trim() === "" ? Number.NEGATIVE_INFINITY : Number(filters.minAmount);
  const maxAmount = filters.maxAmount.trim() === "" ? Number.POSITIVE_INFINITY : Number(filters.maxAmount);

  return records.filter((record) => {
    const timestamp = new Date(record.time).getTime();
    const matchesSearch = !query || [record.id, record.sender, record.receiver]
      .some((value) => value.toLowerCase().includes(query));
    const matchesDate = latestTimestamp - timestamp <= dateWindow;
    const matchesType = filters.type === "All Types" || record.type === filters.type;
    const matchesRisk = filters.risk === "All Risk Levels" || record.risk === filters.risk;
    const matchesStatus = filters.status === "All Statuses" || record.status === filters.status;
    const matchesAmount = record.amount >= minAmount && record.amount <= maxAmount;

    return matchesSearch && matchesDate && matchesType && matchesRisk && matchesStatus && matchesAmount;
  });
}

export function sortTransactions(
  records: TransactionRecord[],
  sortBy: TransactionSortKey,
  direction: TransactionSortDirection,
): TransactionRecord[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...records].sort((a, b) => {
    const comparison = sortBy === "amount"
      ? a.amount - b.amount
      : sortBy === "risk"
        ? riskOrder[a.risk] - riskOrder[b.risk]
        : new Date(a.time).getTime() - new Date(b.time).getTime();
    return comparison * sign || a.id.localeCompare(b.id);
  });
}

export function paginateTransactions(
  records: TransactionRecord[],
  page: number,
  pageSize: number,
) {
  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    currentPage,
    totalPages,
    records: records.slice(start, start + pageSize),
    firstIndex: records.length === 0 ? 0 : start + 1,
    lastIndex: Math.min(start + pageSize, records.length),
  };
}

export function getRelatedTransactions(
  records: TransactionRecord[],
  selected: TransactionRecord,
  limit = 4,
): TransactionRecord[] {
  const entities = new Set([selected.sender, selected.receiver]);
  return records
    .filter((record) => record.id !== selected.id && (entities.has(record.sender) || entities.has(record.receiver)))
    .slice(0, limit);
}

export function summarizeEntityActivity(records: TransactionRecord[], entityId: string) {
  const sent = records.filter((record) => record.sender === entityId);
  const received = records.filter((record) => record.receiver === entityId);
  const counterparties = new Set([
    ...sent.map((record) => record.receiver),
    ...received.map((record) => record.sender),
  ]);
  return {
    sentCount: sent.length,
    sentVolume: sent.reduce((total, record) => total + record.amount, 0),
    receivedCount: received.length,
    receivedVolume: received.reduce((total, record) => total + record.amount, 0),
    flaggedCount: [...sent, ...received].filter((record) => record.status === "Flagged").length,
    counterpartyCount: counterparties.size,
  };
}

export function transactionsToCSV(records: TransactionRecord[]): string {
  const headers = ["Transaction ID", "Sender", "Receiver", "Amount (BDT)", "Type", "Timestamp", "Risk", "Status", "Detection reason"];
  const rows = records.map((record) => [
    record.id,
    record.sender,
    record.receiver,
    record.amount,
    record.type,
    record.time,
    record.risk,
    record.status,
    record.reason,
  ]);
  return [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}
