
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Search,
  ShieldAlert,
  Wallet,
  X,
} from "lucide-react";

type Transaction = {
  id: string;
  sender: string;
  receiver: string;
  amount: number;
  type: "Send Money" | "Cash Out" | "Cash In" | "Merchant Payment";
  time: string;
  risk: "Low" | "Medium" | "High" | "Critical";
  status: "Completed" | "Pending" | "Flagged";
  reason: string;
};

const transactions: Transaction[] = [
  {
    id: "TXN-902481",
    sender: "WAL-1024",
    receiver: "WAL-1088",
    amount: 24500,
    type: "Send Money",
    time: "2026-12-04 14:32:18",
    risk: "Critical",
    status: "Flagged",
    reason: "Multiple incoming transfers followed by rapid fund movement.",
  },
  {
    id: "TXN-902480",
    sender: "WAL-1088",
    receiver: "WAL-1102",
    amount: 22000,
    type: "Cash Out",
    time: "2026-12-04 14:29:42",
    risk: "High",
    status: "Flagged",
    reason: "Large cash-out shortly after receiving funds.",
  },
  {
    id: "TXN-902479",
    sender: "WAL-1045",
    receiver: "WAL-1024",
    amount: 18500,
    type: "Send Money",
    time: "2026-12-04 14:21:05",
    risk: "High",
    status: "Flagged",
    reason: "Wallet is connected to multiple wallets under review.",
  },
  {
    id: "TXN-902478",
    sender: "WAL-1012",
    receiver: "WAL-1045",
    amount: 8500,
    type: "Send Money",
    time: "2026-12-04 14:18:33",
    risk: "Medium",
    status: "Completed",
    reason: "Transaction frequency is higher than the simulated baseline.",
  },
  {
    id: "TXN-902477",
    sender: "WAL-1091",
    receiver: "AGT-0041",
    amount: 32000,
    type: "Cash Out",
    time: "2026-12-04 14:12:09",
    risk: "High",
    status: "Flagged",
    reason: "Unusually high cash-out volume through an agent.",
  },
  {
    id: "TXN-902476",
    sender: "WAL-1056",
    receiver: "MRC-0182",
    amount: 1250,
    type: "Merchant Payment",
    time: "2026-12-04 13:58:41",
    risk: "Low",
    status: "Completed",
    reason: "No notable risk indicators in the demo dataset.",
  },
  {
    id: "TXN-902475",
    sender: "WAL-1077",
    receiver: "WAL-1024",
    amount: 15000,
    type: "Send Money",
    time: "2026-12-04 13:44:12",
    risk: "High",
    status: "Flagged",
    reason: "Part of a cluster of incoming transfers.",
  },
  {
    id: "TXN-902474",
    sender: "WAL-1033",
    receiver: "WAL-1077",
    amount: 6800,
    type: "Send Money",
    time: "2026-12-04 13:31:50",
    risk: "Medium",
    status: "Completed",
    reason: "Repeated transfers between connected wallets.",
  },
  {
    id: "TXN-902473",
    sender: "WAL-1102",
    receiver: "AGT-0041",
    amount: 28000,
    type: "Cash Out",
    time: "2026-12-04 13:20:26",
    risk: "Critical",
    status: "Flagged",
    reason: "High-value cash-out linked to a flagged transaction sequence.",
  },
  {
    id: "TXN-902472",
    sender: "WAL-1018",
    receiver: "WAL-1033",
    amount: 4700,
    type: "Send Money",
    time: "2026-12-04 13:05:14",
    risk: "Low",
    status: "Completed",
    reason: "No notable risk indicators in the demo dataset.",
  },
  {
    id: "TXN-902471",
    sender: "AGT-0041",
    receiver: "WAL-1091",
    amount: 12000,
    type: "Cash In",
    time: "2026-12-04 12:48:03",
    risk: "Medium",
    status: "Pending",
    reason: "Agent activity requires additional review.",
  },
  {
    id: "TXN-902470",
    sender: "WAL-1062",
    receiver: "MRC-0182",
    amount: 9000,
    type: "Merchant Payment",
    time: "2026-12-04 12:30:37",
    risk: "Low",
    status: "Completed",
    reason: "No notable risk indicators in the demo dataset.",
  },
];

const taka = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

function Badge({
  value,
}: {
  value: Transaction["risk"] | Transaction["status"];
}) {
  const styles: Record<string, string> = {
    Critical: "bg-red-500/15 text-red-400 border-red-500/20",
    High: "bg-orange-500/15 text-orange-400 border-orange-500/20",
    Medium: "bg-amber-500/15 text-amber-400 border-amber-500/20",
    Low: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    Flagged: "bg-red-500/15 text-red-400 border-red-500/20",
    Completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    Pending: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${styles[value]}`}
    >
      {value}
    </span>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-xl border border-[#27364B] bg-[#172438] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-lg bg-[#22364C] p-2">
          <Icon size={18} className="text-[#2DD4BF]" />
        </div>
      </div>
      <p className="mt-4 text-2xl font-semibold text-slate-100">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

export default function TransactionsPage() {
  const [query, setQuery] = useState("");
  const [risk, setRisk] = useState("All Risk Levels");
  const [type, setType] = useState("All Types");
  const [status, setStatus] = useState("All Statuses");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);

  const pageSize = 6;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const search = query.toLowerCase();

      const matchesSearch =
        transaction.id.toLowerCase().includes(search) ||
        transaction.sender.toLowerCase().includes(search) ||
        transaction.receiver.toLowerCase().includes(search);

      const matchesRisk = risk === "All Risk Levels" || transaction.risk === risk;
      const matchesType = type === "All Types" || transaction.type === type;
      const matchesStatus =
        status === "All Statuses" || transaction.status === status;

      return matchesSearch && matchesRisk && matchesType && matchesStatus;
    });
  }, [query, risk, type, status]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleTransactions = filteredTransactions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalVolume = transactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );

  const exportCSV = () => {
    const headers = [
      "Transaction ID",
      "Sender",
      "Receiver",
      "Amount",
      "Type",
      "Timestamp",
      "Risk",
      "Status",
      "Reason",
    ];

    const rows = filteredTransactions.map((transaction) => [
      transaction.id,
      transaction.sender,
      transaction.receiver,
      transaction.amount,
      transaction.type,
      transaction.time,
      transaction.risk,
      transaction.status,
      transaction.reason,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fingraph-transactions.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setQuery("");
    setRisk("All Risk Levels");
    setType("All Types");
    setStatus("All Statuses");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            <span>Monitoring</span>
            <span>/</span>
            <span className="text-[#2DD4BF]">Transactions</span>
          </div>

          <h1 className="text-2xl font-semibold text-slate-100">
            Transaction Monitoring
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Monitor transaction activity and review suspicious transfers.
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2.5 text-sm font-medium text-[#2DD4BF] transition hover:bg-[#2DD4BF]/20"
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Transactions Analyzed"
          value="12"
          subtitle="Synthetic demo records"
          icon={ArrowLeftRight}
        />

        <StatCard
          title="Flagged Transactions"
          value="6"
          subtitle="Require further review"
          icon={ShieldAlert}
        />

        <StatCard
          title="Total Transaction Volume"
          value={taka(totalVolume)}
          subtitle="Across displayed demo records"
          icon={Activity}
        />

        <StatCard
          title="Wallets & Entities"
          value="19"
          subtitle="Unique IDs represented in demo"
          icon={Wallet}
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#27364B] bg-[#172438] p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">
            Transaction Records
          </h2>

          <span className="text-xs text-slate-500">
            {filteredTransactions.length} results
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search transaction or wallet..."
              className="w-full rounded-lg border border-[#34445A] bg-[#0B1220] py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-[#2DD4BF]"
            />
          </div>

          <select
            value={risk}
            onChange={(event) => {
              setRisk(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#34445A] bg-[#0B1220] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-[#2DD4BF]"
          >
            <option>All Risk Levels</option>
            <option>Critical</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>

          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#34445A] bg-[#0B1220] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-[#2DD4BF]"
          >
            <option>All Types</option>
            <option>Send Money</option>
            <option>Cash Out</option>
            <option>Cash In</option>
            <option>Merchant Payment</option>
          </select>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#34445A] bg-[#0B1220] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-[#2DD4BF]"
          >
            <option>All Statuses</option>
            <option>Flagged</option>
            <option>Completed</option>
            <option>Pending</option>
          </select>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            onClick={resetFilters}
            className="text-xs text-slate-400 transition hover:text-[#2DD4BF]"
          >
            Reset filters
          </button>
        </div>
      </div>

      {/* Transactions table */}
      <div className="overflow-hidden rounded-xl border border-[#27364B] bg-[#172438]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-[#27364B] bg-[#111C2E] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-medium">Transaction ID</th>
                <th className="px-5 py-4 font-medium">Sender / Receiver</th>
                <th className="px-5 py-4 font-medium">Amount</th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium">Risk Level</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#27364B]">
              {visibleTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="transition hover:bg-[#1C2B40]"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#2DD4BF]">
                      {transaction.id}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {transaction.time}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <ArrowUpRight
                        size={14}
                        className="text-orange-400"
                      />
                      <span className="text-slate-300">
                        {transaction.sender}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <ArrowDownLeft
                        size={14}
                        className="text-emerald-400"
                      />
                      <span className="text-slate-400">
                        {transaction.receiver}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4 font-medium text-slate-200">
                    {taka(transaction.amount)}
                  </td>

                  <td className="px-5 py-4 text-slate-400">
                    {transaction.type}
                  </td>

                  <td className="px-5 py-4">
                    <Badge value={transaction.risk} />
                  </td>

                  <td className="px-5 py-4">
                    <Badge value={transaction.status} />
                  </td>

                  <td className="px-5 py-4">
                    <button
                      onClick={() => setSelected(transaction)}
                      className="rounded-md border border-[#34445A] px-3 py-1.5 text-xs text-slate-300 transition hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}

              {visibleTransactions.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No transactions match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-[#27364B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing{" "}
            {filteredTransactions.length === 0
              ? 0
              : (currentPage - 1) * pageSize + 1}
            {"–"}
            {Math.min(currentPage * pageSize, filteredTransactions.length)} of{" "}
            {filteredTransactions.length} transactions
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="rounded-md border border-[#34445A] p-2 text-slate-400 transition hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="text-xs text-slate-400">
              Page {currentPage} of {totalPages}
            </span>

            <button
              disabled={currentPage === totalPages}
              onClick={() =>
                setPage((previous) => Math.min(totalPages, previous + 1))
              }
              className="rounded-md border border-[#34445A] p-2 text-slate-400 transition hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-30"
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
          <button
            aria-label="Close transaction details"
            className="absolute inset-0 cursor-default"
            onClick={() => setSelected(null)}
          />

          <div className="relative z-10 h-full w-full max-w-lg overflow-y-auto border-l border-[#27364B] bg-[#111C2E] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27364B] p-5">
              <div>
                <p className="text-xs text-slate-500">Transaction details</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-100">
                  {selected.id}
                </h2>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg border border-[#34445A] p-2 text-slate-400 transition hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div className="rounded-xl border border-[#27364B] bg-[#172438] p-5">
                <p className="text-sm text-slate-400">Transaction amount</p>
                <p className="mt-2 text-3xl font-semibold text-slate-100">
                  {taka(selected.amount)}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge value={selected.risk} />
                  <Badge value={selected.status} />
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-200">
                  Transaction flow
                </h3>

                <div className="rounded-xl border border-[#27364B] bg-[#172438] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">Sender</p>
                      <p className="mt-1 font-medium text-slate-200">
                        {selected.sender}
                      </p>
                    </div>

                    <div className="flex flex-col items-center text-[#2DD4BF]">
                      <ArrowLeftRight size={20} />
                      <span className="mt-1 text-[10px]">TRANSFER</span>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-slate-500">Receiver</p>
                      <p className="mt-1 font-medium text-slate-200">
                        {selected.receiver}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-200">
                  Transaction information
                </h3>

                <div className="divide-y divide-[#27364B] rounded-xl border border-[#27364B] bg-[#172438] px-4">
                  {[
                    ["Transaction ID", selected.id],
                    ["Transaction type", selected.type],
                    ["Timestamp", selected.time],
                    ["Sender wallet", selected.sender],
                    ["Receiver entity", selected.receiver],
                    ["Amount", taka(selected.amount)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-start justify-between gap-4 py-3"
                    >
                      <span className="text-xs text-slate-500">{label}</span>
                      <span className="text-right text-xs font-medium text-slate-300">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <ShieldAlert size={16} className="text-amber-400" />
                  Risk review
                </h3>

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="text-xs leading-6 text-slate-300">
                    {selected.reason}
                  </p>
                  <p className="mt-3 text-[11px] text-slate-500">
                    Illustrative detection explanation based on synthetic
                    demo data. Further investigation is required.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock3 size={14} />
                Demo transaction record · Frontend only
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
