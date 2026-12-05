
"use client";

import { useEffect, useMemo, useState } from "react";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { StatCard } from "@/components/ui/stat-card";
import { TransactionDetailsDrawer } from "@/components/transactions/transaction-details-drawer";
import { TransactionAnalytics } from "@/components/transactions/transaction-analytics";
import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import { formatBDT, formatUserDate } from "@/lib/format";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";
import {
  filterTransactions,
  paginateTransactions,
  sortTransactions,
  transactionsToCSV,
  type TransactionDateRange,
  type TransactionSortDirection,
  type TransactionSortKey,
} from "@/lib/transactions";
import type { RiskLevel, TransactionRecord, TransactionStatus, TransactionType } from "@/types/domain";
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ArrowDownAZ,
  ArrowUpAZ,
  Search,
  ShieldAlert,
  Wallet,
} from "lucide-react";

function StatusBadge({
  value,
}: {
  value: TransactionStatus;
}) {
  const styles: Record<TransactionStatus, string> = {
    Flagged: "fg-badge-status-flagged",
    Completed: "fg-badge-status-completed",
    Pending: "fg-badge-status-pending",
  };

  return (
    <span
      className={`fg-badge rounded-full px-2.5 py-1 text-xs font-medium ${styles[value]}`}
    >
      {value}
    </span>
  );
}

export default function TransactionsPage({
  selectedTransactionId,
  onSelectedTransactionChange,
  onOpenWallet,
  onOpenAlert,
  onOpenInvestigation,
}: {
  selectedTransactionId?: string | null;
  onSelectedTransactionChange?: (id: string | null) => void;
  onOpenWallet?: (walletId: string) => void;
  onOpenAlert?: (alertId: string) => void;
  onOpenInvestigation?: (caseId?: string) => void;
} = {}) {
  const { settings, setSettings } = useUserPreferences();
  const [query, setQuery] = useState("");
  const [dateRange, setDateRange] = useState<TransactionDateRange>("All dates");
  const [risk, setRisk] = useState<RiskLevel | "All Risk Levels">("All Risk Levels");
  const [type, setType] = useState<TransactionType | "All Types">("All Types");
  const [status, setStatus] = useState<TransactionStatus | "All Statuses">("All Statuses");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [sortBy, setSortBy] = useState<TransactionSortKey>("time");
  const [sortDirection, setSortDirection] = useState<TransactionSortDirection>("desc");
  const [page, setPage] = useState(1);
  const pageSize = Number(settings.preferences.pageSize);
  const [isLoading, setIsLoading] = useState(true);
  const [locallySelected, setLocallySelected] = useState<TransactionRecord | null>(null);
  const selected = selectedTransactionId
    ? transactions.find((item) => item.id === selectedTransactionId) ?? null
    : locallySelected;

  const closeDetails = () => {
    setLocallySelected(null);
    onSelectedTransactionChange?.(null);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 160);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredTransactions = useMemo(() => filterTransactions(transactions, {
    query,
    dateRange,
    type,
    risk,
    status,
    minAmount,
    maxAmount,
  }), [query, dateRange, type, risk, status, minAmount, maxAmount]);
  const sortedTransactions = useMemo(
    () => sortTransactions(filteredTransactions, sortBy, sortDirection),
    [filteredTransactions, sortBy, sortDirection],
  );
  const { records: visibleTransactions, currentPage, totalPages, firstIndex, lastIndex } =
    paginateTransactions(sortedTransactions, page, pageSize);
  const totalVolume = filteredTransactions.reduce((total, transaction) => total + transaction.amount, 0);
  const flaggedCount = filteredTransactions.filter((transaction) => transaction.status === "Flagged").length;
  const entityCount = new Set(filteredTransactions.flatMap((transaction) => [transaction.sender, transaction.receiver])).size;

  const exportCSV = () => {
    const blob = new Blob([transactionsToCSV(sortedTransactions)], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fingraph-transactions.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetFilters = () => {
    setQuery("");
    setDateRange("All dates");
    setRisk("All Risk Levels");
    setType("All Types");
    setStatus("All Statuses");
    setMinAmount("");
    setMaxAmount("");
    setPage(1);
  };

  const openTransaction = (transaction: TransactionRecord) => {
    setLocallySelected(transaction);
    onSelectedTransactionChange?.(transaction.id);
  };

  const toggleSort = (key: TransactionSortKey) => {
    if (sortBy === key) setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDirection(key === "time" ? "desc" : "asc");
    }
    setPage(1);
  };

  const renderEntity = (entityId: string) => {
    const isWallet = wallets.some((wallet) => wallet.id === entityId);
    return isWallet && onOpenWallet ? (
      <button type="button" onClick={() => onOpenWallet(entityId)} className="font-mono text-[10px] text-teal-300 underline-offset-2 hover:underline">{entityId}</button>
    ) : <span className="font-mono text-[10px] text-slate-400">{entityId}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <PageHeader
        eyebrow={
          <>
            <span>Monitoring</span>
            <span>/</span>
            <span className="text-[#2DD4BF]">Transactions</span>
          </>
        }
        title="Transaction Monitoring"
        subtitle="Monitor transaction activity and review suspicious transfers."
        action={
          <button
            type="button"
            onClick={exportCSV}
            disabled={sortedTransactions.length === 0}
            className="fg-button fg-button-secondary min-h-10 px-4 text-sm text-accent"
          >
            <Download size={16} />
            Export CSV
          </button>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Transactions Analyzed"
          value={String(filteredTransactions.length)}
          subtitle="Filtered synthetic records"
          icon={ArrowLeftRight}
        />

        <StatCard
          title="Flagged Transactions"
          value={String(flaggedCount)}
          subtitle="Flagged records in current results"
          icon={ShieldAlert}
        />

        <StatCard
          title="Total Transaction Volume"
          value={formatBDT(totalVolume)}
          subtitle="Across current filtered results"
          icon={Activity}
        />

        <StatCard
          title="Wallets & Entities"
          value={String(entityCount)}
          subtitle="Unique IDs in current filtered results"
          icon={Wallet}
        />
      </div>

      <TransactionAnalytics />

      {/* Filters */}
      <FilterBar
        title="Transaction Records"
        resultCount={filteredTransactions.length}
        onReset={resetFilters}
        resetLabel="Clear all filters"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              aria-label="Search transaction ID, sender wallet, or receiver wallet"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Transaction ID or wallet..."
              className="fg-input py-2.5 pl-9 pr-3 text-sm text-slate-200"
            />
          </div>

          <select
            aria-label="Filter by risk level"
            value={risk}
            onChange={(event) => {
              setRisk(event.target.value as RiskLevel | "All Risk Levels");
              setPage(1);
            }}
            className="fg-select px-3 py-2.5 text-sm text-slate-300"
          >
            <option>All Risk Levels</option>
            <option>Critical</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>

          <select
            aria-label="Filter by transaction type"
            value={type}
            onChange={(event) => {
              setType(event.target.value as TransactionType | "All Types");
              setPage(1);
            }}
            className="fg-select px-3 py-2.5 text-sm text-slate-300"
          >
            <option>All Types</option>
            <option>Send Money</option>
            <option>Cash Out</option>
            <option>Cash In</option>
            <option>Merchant Payment</option>
          </select>

          <select
            aria-label="Filter by transaction status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as TransactionStatus | "All Statuses");
              setPage(1);
            }}
            className="fg-select px-3 py-2.5 text-sm text-slate-300"
          >
            <option>All Statuses</option>
            <option>Flagged</option>
            <option>Completed</option>
            <option>Pending</option>
          </select>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <select
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(event) => { setDateRange(event.target.value as TransactionDateRange); setPage(1); }}
            className="fg-select px-3 py-2.5 text-sm text-slate-300"
          >
            <option>All dates</option>
            <option>Last 24 hours</option>
            <option>Last 7 days</option>
            <option>Last 30 days</option>
          </select>

          <label className="sr-only" htmlFor="transaction-min-amount">Minimum amount in BDT</label>
          <input
            id="transaction-min-amount"
            aria-label="Minimum amount in BDT"
            type="number"
            min="0"
            step="100"
            inputMode="numeric"
            value={minAmount}
            onChange={(event) => { setMinAmount(event.target.value); setPage(1); }}
            placeholder="Min amount (BDT)"
            className="fg-input px-3 py-2.5 text-sm text-slate-200"
          />
          <label className="sr-only" htmlFor="transaction-max-amount">Maximum amount in BDT</label>
          <input
            id="transaction-max-amount"
            aria-label="Maximum amount in BDT"
            type="number"
            min="0"
            step="100"
            inputMode="numeric"
            value={maxAmount}
            onChange={(event) => { setMaxAmount(event.target.value); setPage(1); }}
            placeholder="Max amount (BDT)"
            className="fg-input px-3 py-2.5 text-sm text-slate-200"
          />
        </div>
        <p className="mt-2 text-[9px] text-muted">Date presets are measured from the newest timestamp in this synthetic sample.</p>
      </FilterBar>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium text-secondary">Sort by</span>
          <div className="flex flex-wrap gap-1.5">
            {(["amount", "time", "risk"] as const).map((key) => (
              <button key={key} type="button" onClick={() => toggleSort(key)} aria-pressed={sortBy === key} className={`rounded-md px-2.5 py-1.5 text-[10px] font-medium transition ${sortBy === key ? "bg-teal-400/10 text-teal-300" : "text-secondary hover:bg-white/[0.04] hover:text-primary"}`}>
                {key === "time" ? "Timestamp" : key === "amount" ? "Amount" : "Risk"}
                {sortBy === key ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-[10px] text-secondary">
          Rows per page
          <select aria-label="Rows per page" value={pageSize} onChange={(event) => { setSettings((current)=>({...current,preferences:{...current.preferences,pageSize:event.target.value}})); setPage(1); }} className="fg-select h-8 px-2 text-[10px] text-slate-300">
            <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
          </select>
        </label>
      </div>

      {/* Transactions table */}
      <div className="fg-card overflow-hidden">
        <div className="space-y-2 p-3 md:hidden">
          {isLoading ? (
            <div role="status" className="space-y-3 p-4 text-xs text-secondary">Loading synthetic transaction records…<div className="h-16 animate-pulse rounded-lg bg-white/[0.04]" /></div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-secondary">No synthetic transaction records are available.</div>
          ) : visibleTransactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-secondary">No transactions match these filters. Clear filters or widen the amount range.</div>
          ) : visibleTransactions.map((transaction) => (
            <article key={transaction.id} className="rounded-lg border border-border bg-background/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-mono text-[11px] font-semibold text-teal-300">{transaction.id}</p><p className="mt-1 text-[9px] text-muted">{formatUserDate(transaction.time, true)}</p></div>
                <RiskBadge risk={transaction.risk} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2"><span className="text-sm font-semibold text-primary">{formatBDT(transaction.amount)}</span><StatusBadge value={transaction.status} /></div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[9px] text-secondary">{renderEntity(transaction.sender)}<ArrowLeftRight size={12} aria-label="transfers to" className="text-teal-300" />{renderEntity(transaction.receiver)}</div>
              <button type="button" onClick={() => openTransaction(transaction)} className="fg-button fg-button-secondary fg-button-sm mt-3 w-full">View details</button>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="fg-table min-w-[1050px] text-sm">
            <thead className="fg-table-header text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4 font-medium">Transaction ID</th>
                <th className="px-5 py-4 font-medium">Sender / Receiver</th>
                <th className="px-5 py-4 font-medium"><button type="button" onClick={() => toggleSort("amount")} aria-label={`Sort by amount ${sortBy === "amount" ? sortDirection === "asc" ? "descending" : "ascending" : "ascending"}`} className="inline-flex items-center gap-1.5">Amount{sortBy === "amount" && (sortDirection === "asc" ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />)}</button></th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium"><button type="button" onClick={() => toggleSort("risk")} aria-label={`Sort by risk ${sortBy === "risk" ? sortDirection === "asc" ? "descending" : "ascending" : "ascending"}`} className="inline-flex items-center gap-1.5">Risk Level{sortBy === "risk" && (sortDirection === "asc" ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />)}</button></th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium"><button type="button" onClick={() => toggleSort("time")} aria-label={`Sort by timestamp ${sortBy === "time" ? sortDirection === "asc" ? "descending" : "ascending" : "ascending"}`} className="inline-flex items-center gap-1.5">Timestamp{sortBy === "time" && (sortDirection === "asc" ? <ArrowUpAZ size={13} /> : <ArrowDownAZ size={13} />)}</button></th>
                <th className="px-5 py-4 font-medium">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#27364B]">
              {isLoading ? <tr><td colSpan={8} role="status" className="px-5 py-12 text-center text-sm text-secondary">Loading synthetic transaction records…</td></tr> : transactions.length === 0 ? <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-secondary">No synthetic transaction records are available.</td></tr> : visibleTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="fg-table-row"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#2DD4BF]">
                      {transaction.id}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <ArrowUpRight
                        size={14}
                        className="text-orange-400"
                      />
                      {renderEntity(transaction.sender)}
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <ArrowDownLeft
                        size={14}
                        className="text-emerald-400"
                      />
                      {renderEntity(transaction.receiver)}
                    </div>
                  </td>

                  <td className="px-5 py-4 font-medium text-slate-200">
                    {formatBDT(transaction.amount)}
                  </td>

                  <td className="px-5 py-4 text-slate-400">{transaction.type}</td>

                  <td className="px-5 py-4">
                    <RiskBadge risk={transaction.risk} size="table" />
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge value={transaction.status} />
                  </td>

                  <td className="px-5 py-4 text-xs text-slate-400">{formatUserDate(transaction.time, true)}</td>

                  <td className="px-5 py-4">
                    <button
                      onClick={() => openTransaction(transaction)}
                      className="fg-button fg-button-secondary fg-button-sm"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}

              {!isLoading && transactions.length > 0 && visibleTransactions.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No transactions match these filters. Clear filters or widen the amount range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-[#27364B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {firstIndex}–{lastIndex} of {filteredTransactions.length} transactions
          </p>

          <div className="flex items-center gap-2">
            <button
              aria-label="Previous page"
              disabled={currentPage === 1 || isLoading}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="fg-icon-button disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="text-xs text-slate-400">
              Page {currentPage} of {totalPages}
            </span>

            <button
              aria-label="Next page"
              disabled={currentPage === totalPages || isLoading}
              onClick={() =>
                setPage((previous) => Math.min(totalPages, previous + 1))
              }
              className="fg-icon-button disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Demo environment · All transaction records are synthetic and are
        provided for interface demonstration only. Risk indicators are
        illustrative, not confirmed findings of fraud.
      </p>

      {/* Transaction details drawer */}
      {selected && (
        <TransactionDetailsDrawer
          transaction={selected}
          onClose={closeDetails}
          onSelectTransaction={openTransaction}
          onOpenWallet={onOpenWallet}
          onOpenAlert={onOpenAlert}
          onOpenInvestigation={onOpenInvestigation}
        />
      )}
    </div>
  );
}
