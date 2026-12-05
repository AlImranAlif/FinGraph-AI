"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { StatCard } from "@/components/ui/stat-card";
import { WalletBehaviourAnalytics } from "@/components/wallets/wallet-behaviour-analytics";
import { cases as fixtureCases } from "@/data/mock/cases";
import { fraudAlertRecords as fixtureAlerts } from "@/data/mock/fraud-alerts";
import type { CaseRecord } from "@/types/domain";
import type { FraudAlertRecord } from "@/data/mock/fraud-alerts";
import { transactions } from "@/data/mock/transactions";
import { walletIntelligenceRecords } from "@/data/mock/wallet-intelligence";
import { formatBDT, formatNumber } from "@/lib/format";
import { formatUserDate } from "@/lib/format";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";
import type { RiskLevel, TransactionRecord, WalletIntelligenceRecord, WalletType } from "@/types/domain";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Network,
  Search,
  ShieldAlert,
  Wallet,
  X,
} from "lucide-react";

type WalletTab = "Overview" | "Transactions" | "Connections" | "Behaviour" | "Investigations";
type SortBy = "transactions" | "volume" | "risk";
type SortDirection = "asc" | "desc";

const tabs: WalletTab[] = ["Overview", "Transactions", "Connections", "Behaviour", "Investigations"];
const walletTypes: (WalletType | "All Types")[] = ["All Types", "Personal", "Agent-linked", "Merchant-linked", "Business"];
const riskLevels: (RiskLevel | "All Risk Levels")[] = ["All Risk Levels", "Critical", "High", "Medium", "Low"];
const riskOrder: Record<RiskLevel, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 };

function InvestigationBadge({ value }: { value: WalletIntelligenceRecord["investigationStatus"] }) {
  const styles = value === "Open investigation"
    ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
    : value === "Alert review"
      ? "border-orange-400/20 bg-orange-400/10 text-orange-300"
      : "border-teal-400/15 bg-teal-400/[0.06] text-teal-300";
  return <span className={`inline-flex rounded-full border px-2 py-1 text-[9px] font-medium ${styles}`}>{value}</span>;
}

function WalletTypeBadge({ value }: { value: WalletType }) {
  return <span className="inline-flex rounded-md border border-border bg-background/45 px-2 py-1 text-[9px] text-secondary">{value}</span>;
}

function WalletSummary({
  wallet,
  onOpen,
}: {
  wallet: WalletIntelligenceRecord;
  onOpen: (id: string) => void;
}) {
  return (
    <button type="button" onClick={() => onOpen(wallet.id)} className="w-full rounded-lg border border-border bg-background/45 p-3 text-left transition hover:border-[#3B536B]">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[11px] font-semibold text-teal-300">{wallet.id}</span><RiskBadge risk={wallet.risk} /></div>
      <p className="mt-2 text-[10px] text-secondary">{wallet.transactionCount} synthetic transactions · {wallet.counterpartyIds.length} counterparties</p>
      <p className="mt-1 text-[10px] text-secondary">Incoming {formatBDT(wallet.totalReceived)} · Outgoing {formatBDT(wallet.totalSent)}</p>
    </button>
  );
}

function ActivityStatus({ value }: { value: TransactionRecord["status"] }) {
  const color = value === "Flagged" ? "text-red-300" : value === "Pending" ? "text-amber-300" : "text-teal-300";
  return <span className={`text-[9px] font-semibold ${color}`}>{value}</span>;
}

export function WalletIntelligencePage({
  selectedWalletId,
  alerts = fixtureAlerts,
  cases = fixtureCases,
  onWalletSelect,
  onOpenTransaction,
  onOpenAlert,
  onOpenInvestigation,
}: {
  selectedWalletId?: string | null;
  alerts?: FraudAlertRecord[];
  cases?: CaseRecord[];
  onWalletSelect?: (walletId: string | null) => void;
  onOpenTransaction: (transactionId: string) => void;
  onOpenAlert: (alertId: string) => void;
  onOpenInvestigation: (caseId?: string) => void;
}) {
  const { settings, setSettings } = useUserPreferences();
  const [internalWalletId, setInternalWalletId] = useState<string | null>(null);
  const [tab, setTab] = useState<WalletTab>("Overview");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<(typeof walletTypes)[number]>("All Types");
  const [riskFilter, setRiskFilter] = useState<(typeof riskLevels)[number]>("All Risk Levels");
  const [sortBy, setSortBy] = useState<SortBy>("transactions");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const pageSize = Number(settings.preferences.pageSize) || 10;
  const isControlled = onWalletSelect !== undefined;
  const activeWalletId = isControlled ? selectedWalletId ?? null : internalWalletId;

  const selectWallet = (walletId: string | null) => {
    if (onWalletSelect) onWalletSelect(walletId);
    else setInternalWalletId(walletId);
    setTab("Overview");
  };

  const selectedWallet = walletIntelligenceRecords.find((wallet) => wallet.id === activeWalletId) ?? null;
  const filteredWallets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const records = walletIntelligenceRecords.filter((wallet) =>
      wallet.id.toLowerCase().includes(normalizedQuery) &&
      (typeFilter === "All Types" || wallet.walletType === typeFilter) &&
      (riskFilter === "All Risk Levels" || wallet.risk === riskFilter),
    );
    return records.sort((a, b) => {
      const direction = sortDirection === "asc" ? 1 : -1;
      const comparison = sortBy === "transactions"
        ? a.transactionCount - b.transactionCount
        : sortBy === "volume"
          ? (a.totalSent + a.totalReceived) - (b.totalSent + b.totalReceived)
          : riskOrder[a.risk] - riskOrder[b.risk];
      return comparison * direction || a.id.localeCompare(b.id);
    });
  }, [query, typeFilter, riskFilter, sortBy, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredWallets.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleWallets = filteredWallets.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const activeReviews = walletIntelligenceRecords.filter((wallet) => wallet.investigationStatus !== "No active review").length;
  const highRiskWallets = walletIntelligenceRecords.filter((wallet) => wallet.risk === "High" || wallet.risk === "Critical").length;

  return (
    <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
      {!selectedWallet ? (
        <>
          <PageHeader
            eyebrow={<><span>Monitoring</span><span>/</span><span className="text-accent">Wallet Intelligence</span></>}
            title="Wallet Intelligence"
            subtitle="Search synthetic wallet profiles and review transaction relationships. Risk labels support investigation; they are not proof of fraud."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard title="Wallet profiles" value={formatNumber(walletIntelligenceRecords.length)} subtitle="Synthetic wallet records" icon={Wallet} />
            <StatCard title="Active review" value={formatNumber(activeReviews)} subtitle="Wallets linked to alerts or open cases" icon={ShieldAlert} />
            <StatCard title="High / critical labels" value={formatNumber(highRiskWallets)} subtitle="Illustrative risk classifications" icon={Activity} />
          </div>

          <section className="fg-card p-4 sm:p-5" aria-label="Wallet search and filters">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative">
                <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input aria-label="Search wallet ID" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search wallet ID..." className="fg-input pl-9 pr-3 text-xs" />
              </div>
              <select aria-label="Filter by wallet type" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value as (typeof walletTypes)[number]); setPage(1); }} className="fg-select px-3 text-xs text-slate-300">
                {walletTypes.map((walletType) => <option key={walletType}>{walletType}</option>)}
              </select>
              <select aria-label="Filter wallets by risk" value={riskFilter} onChange={(event) => { setRiskFilter(event.target.value as (typeof riskLevels)[number]); setPage(1); }} className="fg-select px-3 text-xs text-slate-300">
                {riskLevels.map((risk) => <option key={risk}>{risk}</option>)}
              </select>
              <label className="flex items-center gap-2 text-[10px] text-secondary">Sort by
                <select aria-label="Sort wallets by" value={sortBy} onChange={(event) => { setSortBy(event.target.value as SortBy); setPage(1); }} className="fg-select min-w-0 flex-1 px-2 text-[10px] text-slate-300">
                  <option value="transactions">Transaction count</option><option value="volume">Total volume</option><option value="risk">Risk level</option>
                </select>
                <button type="button" aria-label={`Sort ${sortDirection === "asc" ? "descending" : "ascending"}`} onClick={() => setSortDirection((direction) => direction === "asc" ? "desc" : "asc")} className="fg-icon-button h-9 min-h-9 min-w-9">{sortDirection === "asc" ? "↑" : "↓"}</button>
              </label>
            </div>
            <p className="mt-3 text-[9px] text-muted">Incoming, outgoing, transaction count, and counterparties are derived from the shared transaction sample.</p>
          </section>

          <section className="fg-card overflow-hidden" aria-label="Wallet records">
            <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
              <h2 className="text-xs font-semibold text-primary">Wallet records</h2>
              <span className="text-[10px] text-secondary">{formatNumber(filteredWallets.length)} results</span>
            </div>
            {walletIntelligenceRecords.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-secondary">No synthetic wallet profiles are available.</div>
            ) : filteredWallets.length === 0 ? (
              <div className="px-5 py-12 text-center"><p className="text-sm font-medium text-primary">No wallets match these filters</p><p className="mt-1 text-[10px] text-secondary">Try a different wallet ID, type, or risk level.</p><button type="button" onClick={() => { setQuery(""); setTypeFilter("All Types"); setRiskFilter("All Risk Levels"); setPage(1); }} className="fg-button fg-button-ghost fg-button-sm mt-3 text-accent">Clear filters</button></div>
            ) : (
              <>
                <div className="space-y-2 p-3 md:hidden">
                  {visibleWallets.map((wallet) => <div key={wallet.id} className="rounded-lg border border-border bg-background/40 p-3">
                    <div className="flex items-start justify-between gap-2"><button type="button" onClick={() => selectWallet(wallet.id)} className="font-mono text-xs font-semibold text-teal-300">{wallet.id}</button><RiskBadge risk={wallet.risk} /></div>
                    <div className="mt-2 flex flex-wrap items-center gap-2"><WalletTypeBadge value={wallet.walletType} /><InvestigationBadge value={wallet.investigationStatus} /></div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[9px] text-secondary"><span>Transactions: {wallet.transactionCount}</span><span>Counterparties: {wallet.counterpartyIds.length}</span><span>Incoming: {formatBDT(wallet.totalReceived)}</span><span>Outgoing: {formatBDT(wallet.totalSent)}</span><span className="col-span-2">Last activity: {wallet.lastActivity ? formatUserDate(wallet.lastActivity, true) : "No transaction activity"}</span></div>
                    <button type="button" onClick={() => selectWallet(wallet.id)} className="fg-button fg-button-secondary fg-button-sm mt-3 w-full">Open wallet profile</button>
                  </div>)}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="fg-table min-w-[1250px] text-xs">
                    <thead className="fg-table-header"><tr>{["Wallet ID", "Wallet type", "Risk", "Transactions", "Incoming volume", "Outgoing volume", "Counterparties", "Last activity", "Investigation status", ""].map((heading) => <th key={heading || "action"} className="px-4 py-3 text-left text-[9px] font-semibold uppercase tracking-wider">{heading}</th>)}</tr></thead>
                    <tbody>
                      {visibleWallets.map((wallet) => <tr key={wallet.id} className="fg-table-row">
                        <td className="px-4 py-3"><button type="button" onClick={() => selectWallet(wallet.id)} className="font-mono text-[10px] font-semibold text-teal-300 hover:underline">{wallet.id}</button></td>
                        <td className="px-4 py-3"><WalletTypeBadge value={wallet.walletType} /></td>
                        <td className="px-4 py-3"><RiskBadge risk={wallet.risk} /></td>
                        <td className="px-4 py-3 font-medium text-primary">{wallet.transactionCount}</td>
                        <td className="px-4 py-3 text-secondary">{formatBDT(wallet.totalReceived)}</td>
                        <td className="px-4 py-3 text-secondary">{formatBDT(wallet.totalSent)}</td>
                        <td className="px-4 py-3 text-secondary">{wallet.counterpartyIds.length}</td>
                        <td className="px-4 py-3 text-[10px] text-secondary">{wallet.lastActivity ? formatUserDate(wallet.lastActivity, true) : "No transaction activity"}</td>
                        <td className="px-4 py-3"><InvestigationBadge value={wallet.investigationStatus} /></td>
                        <td className="px-4 py-3"><button type="button" onClick={() => selectWallet(wallet.id)} className="fg-button fg-button-secondary fg-button-sm">View profile</button></td>
                      </tr>)}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex flex-wrap items-center gap-3"><p className="text-[10px] text-secondary">Showing {filteredWallets.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredWallets.length)} of {filteredWallets.length} wallets</p><label className="flex items-center gap-2 text-[9px] text-secondary">Rows<select value={pageSize} onChange={(event) => { setSettings((current) => ({ ...current, preferences: { ...current.preferences, pageSize: event.target.value } })); setPage(1); }} className="fg-select h-8 w-16 px-2 text-[9px]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label></div>
                  <div className="flex items-center gap-2"><button type="button" aria-label="Previous wallet page" disabled={currentPage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="fg-icon-button disabled:opacity-40"><ChevronLeft size={15} /></button><span className="text-[10px] text-secondary">Page {currentPage} of {totalPages}</span><button type="button" aria-label="Next wallet page" disabled={currentPage === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="fg-icon-button disabled:opacity-40"><ChevronRight size={15} /></button></div>
                </div>
              </>
            )}
          </section>
          <p className="text-[9px] text-muted">Demo environment · Wallet profiles, types, and risk classifications are synthetic and illustrative.</p>
        </>
      ) : (
        <WalletProfile
          wallet={selectedWallet}
          alerts={alerts}
          cases={cases}
          tab={tab}
          onTabChange={setTab}
          onBack={() => selectWallet(null)}
          onSelectWallet={selectWallet}
          onOpenTransaction={onOpenTransaction}
          onOpenAlert={onOpenAlert}
          onOpenInvestigation={onOpenInvestigation}
        />
      )}
    </main>
  );
}

function WalletProfile({
  wallet,
  alerts,
  cases,
  tab,
  onTabChange,
  onBack,
  onSelectWallet,
  onOpenTransaction,
  onOpenAlert,
  onOpenInvestigation,
}: {
  wallet: WalletIntelligenceRecord;
  alerts: FraudAlertRecord[];
  cases: CaseRecord[];
  tab: WalletTab;
  onTabChange: (tab: WalletTab) => void;
  onBack: () => void;
  onSelectWallet: (walletId: string) => void;
  onOpenTransaction: (transactionId: string) => void;
  onOpenAlert: (alertId: string) => void;
  onOpenInvestigation: (caseId?: string) => void;
}) {
  const walletTransactions = transactions
    .filter((transaction) => transaction.sender === wallet.id || transaction.receiver === wallet.id)
    .sort((a, b) => b.time.localeCompare(a.time));
  const connectedWallets = wallet.counterpartyIds
    .map((id) => walletIntelligenceRecords.find((profile) => profile.id === id))
    .filter((profile): profile is WalletIntelligenceRecord => profile !== undefined);
  const relatedAlerts = alerts.filter((alert) => alert.wallet === wallet.id);
  const relatedCases = cases.filter((record) => record.relatedEntityIds.includes(wallet.id));
  const firstTimestamp = wallet.firstActivity ? new Date(wallet.firstActivity).getTime() : null;
  const lastTimestamp = wallet.lastActivity ? new Date(wallet.lastActivity).getTime() : null;
  const activeDays = firstTimestamp !== null && lastTimestamp !== null
    ? Math.max(1, Math.floor((lastTimestamp - firstTimestamp) / 86_400_000) + 1)
    : 0;
  const frequency = activeDays ? wallet.transactionCount / activeDays : 0;
  const recentTransactions = walletTransactions.slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={<><button type="button" onClick={onBack} className="hover:text-accent">Wallet Intelligence</button><span>/</span><span className="font-mono text-accent">{wallet.id}</span></>}
        title={wallet.id}
        subtitle={`${wallet.displayName} · ${wallet.maskedPhone} · synthetic wallet profile`}
        action={<button type="button" onClick={onBack} className="fg-button fg-button-secondary text-xs"><X size={14} />Close profile</button>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Incoming volume" value={formatBDT(wallet.totalReceived)} subtitle="Derived from received sample transactions" icon={ArrowDownLeft} />
        <StatCard title="Outgoing volume" value={formatBDT(wallet.totalSent)} subtitle="Derived from sent sample transactions" icon={ArrowUpRight} />
        <StatCard title="Transaction count" value={formatNumber(wallet.transactionCount)} subtitle={`${frequency.toFixed(2)} per calendar day in activity range`} icon={Activity} />
        <StatCard title="Unique counterparties" value={formatNumber(wallet.counterpartyIds.length)} subtitle="Wallet, agent, and merchant IDs" icon={Network} />
      </div>

      <section className="fg-card overflow-hidden">
        <div className="border-b border-border px-4 sm:px-5">
          <div role="tablist" aria-label="Wallet profile sections" className="flex gap-1 overflow-x-auto">
            {tabs.map((item, index) => <button key={item} id={`wallet-tab-${item.toLowerCase()}`} type="button" role="tab" tabIndex={tab === item ? 0 : -1} aria-selected={tab === item} aria-controls="wallet-profile-panel" onClick={() => onTabChange(item)} onKeyDown={(event) => {
              const nextIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
              if (nextIndex < 0) return;
              event.preventDefault();
              const nextTab = tabs[nextIndex];
              onTabChange(nextTab);
              document.getElementById(`wallet-tab-${nextTab.toLowerCase()}`)?.focus();
            }} className={`min-h-12 shrink-0 border-b-2 px-3 text-[10px] font-semibold transition ${tab === item ? "border-accent text-accent" : "border-transparent text-secondary hover:text-primary"}`}>{item}</button>)}
          </div>
        </div>
        <div id="wallet-profile-panel" role="tabpanel" aria-labelledby={`wallet-tab-${tab.toLowerCase()}`} className="p-4 sm:p-5">
          {tab === "Overview" && <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
              <section className="rounded-xl border border-border bg-background/35 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] font-semibold uppercase tracking-wider text-muted">Wallet classification</p><div className="mt-2 flex flex-wrap items-center gap-2"><WalletTypeBadge value={wallet.walletType} /><RiskBadge risk={wallet.risk} /></div></div><div className="text-right"><p className="text-[9px] text-muted">Simulated risk score</p><p className="mt-1 text-2xl font-bold text-primary">{wallet.riskScore}<span className="text-xs font-medium text-secondary">/100</span></p></div></div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-border"><div className={`h-full rounded-full ${wallet.risk === "Critical" ? "bg-critical" : wallet.risk === "High" ? "bg-orange-400" : wallet.risk === "Medium" ? "bg-warning" : "bg-accent"}`} style={{ width: `${wallet.riskScore}%` }} /></div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div><p className="text-[9px] text-muted">Simulated account status</p><p className="mt-1 text-xs font-medium text-primary">{wallet.status}</p></div>
                  <div><p className="text-[9px] text-muted">Investigation status</p><div className="mt-1"><InvestigationBadge value={wallet.investigationStatus} /></div></div>
                  <div><p className="text-[9px] text-muted">Synthetic creation date</p><p className="mt-1 font-mono text-[10px] text-primary">{formatUserDate(wallet.createdAt)}</p></div>
                  <div><p className="text-[9px] text-muted">Unique counterparties</p><p className="mt-1 text-xs font-medium text-primary">{wallet.counterpartyIds.length}</p></div>
                  <div><p className="text-[9px] text-muted">First activity</p><p className="mt-1 font-mono text-[9px] text-secondary">{wallet.firstActivity ? formatUserDate(wallet.firstActivity, true) : "No transaction activity"}</p></div>
                  <div><p className="text-[9px] text-muted">Last activity</p><p className="mt-1 font-mono text-[9px] text-secondary">{wallet.lastActivity ? formatUserDate(wallet.lastActivity, true) : "No transaction activity"}</p></div>
                </div>
                <p className="mt-4 border-t border-border pt-3 text-[9px] leading-4 text-muted">Risk score, account status, and wallet type are simulated demo metadata. Risk classifications do not establish wrongdoing.</p>
              </section>
              <section className="rounded-xl border border-border bg-background/35 p-4">
                <div className="flex items-center justify-between gap-3"><div><h3 className="text-xs font-semibold text-primary">Linked alerts</h3><p className="mt-1 text-[9px] text-secondary">Synthetic alerts naming this wallet</p></div><span className="rounded-md border border-border px-2 py-1 text-[9px] text-secondary">{relatedAlerts.length}</span></div>
                <div className="mt-3 space-y-2">{relatedAlerts.length ? relatedAlerts.map((alert) => <button key={alert.id} type="button" onClick={() => onOpenAlert(alert.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card p-3 text-left hover:border-[#3B536B]"><span className="min-w-0"><span className="block font-mono text-[10px] font-semibold text-teal-300">{alert.id}</span><span className="mt-1 block truncate text-[10px] text-primary">{alert.title}</span></span><RiskBadge risk={alert.risk} /></button>) : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-secondary">No related synthetic alerts.</p>}</div>
              </section>
            </div>
            <section><div className="mb-3 flex items-center justify-between gap-3"><div><h3 className="text-xs font-semibold text-primary">Recent transaction history</h3><p className="mt-1 text-[9px] text-secondary">Latest synthetic records involving this wallet</p></div><button type="button" onClick={() => onTabChange("Transactions")} className="text-[10px] font-semibold text-accent hover:underline">View all</button></div><TransactionHistory transactions={recentTransactions} onOpenTransaction={onOpenTransaction} /></section>
          </div>}

          {tab === "Transactions" && <section><h3 className="mb-3 text-xs font-semibold text-primary">Wallet transaction history</h3><TransactionHistory transactions={walletTransactions} onOpenTransaction={onOpenTransaction} /></section>}

          {tab === "Connections" && <section><div className="mb-4 flex items-center gap-2"><Network size={15} className="text-accent" /><div><h3 className="text-xs font-semibold text-primary">Connected wallets</h3><p className="mt-1 text-[9px] text-secondary">Direct wallet counterparties in synthetic transaction records</p></div></div>{connectedWallets.length ? <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{connectedWallets.map((connected) => <WalletSummary key={connected.id} wallet={connected} onOpen={onSelectWallet} />)}</div> : <EmptyPanel title="No connected wallets" detail="No other known synthetic wallet shares a transaction with this wallet." />}</section>}

          {tab === "Behaviour" && <WalletBehaviourAnalytics wallet={wallet} onOpenWallet={onSelectWallet} />}

          {tab === "Investigations" && <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section><div className="mb-3"><h3 className="text-xs font-semibold text-primary">Investigation history</h3><p className="mt-1 text-[9px] text-secondary">Synthetic cases linked to this wallet</p></div>{relatedCases.length ? <div className="space-y-2">{relatedCases.map((record) => <article key={record.id} className="rounded-lg border border-border bg-background/35 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[10px] font-semibold text-teal-300">{record.id}</p><p className="mt-1 text-[11px] font-medium text-primary">{record.title}</p></div><RiskBadge risk={record.priority} /></div><p className="mt-2 text-[10px] leading-4 text-secondary">{record.summary}</p><p className="mt-2 text-[9px] text-muted">Status: {record.status} · Updated {formatUserDate(record.updatedAt, true)}</p><button type="button" onClick={() => onOpenInvestigation(record.id)} className="fg-button fg-button-secondary fg-button-sm mt-3">Open investigation</button></article>)}</div> : <EmptyPanel title="No linked investigation history" detail="No synthetic case currently lists this wallet as a related entity." />}</section>
            <section><div className="mb-3"><h3 className="text-xs font-semibold text-primary">Related alerts</h3><p className="mt-1 text-[9px] text-secondary">Alerts joined by wallet ID</p></div>{relatedAlerts.length ? <div className="space-y-2">{relatedAlerts.map((alert) => <button key={alert.id} type="button" onClick={() => onOpenAlert(alert.id)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background/35 p-3 text-left hover:border-[#3B536B]"><span><span className="block font-mono text-[10px] text-teal-300">{alert.id}</span><span className="mt-1 block text-[10px] text-primary">{alert.title}</span><span className="mt-1 block text-[9px] text-secondary">{formatUserDate(alert.time, true)}</span></span><RiskBadge risk={alert.risk} /></button>)}</div> : <EmptyPanel title="No related alerts" detail="No synthetic alert directly references this wallet." />}</section>
          </div>}
        </div>
      </section>
      <p className="text-[9px] text-muted">All wallet profiles, scores, alerts, connections, and investigation details shown here are synthetic demo data.</p>
    </div>
  );
}

function TransactionHistory({
  transactions: records,
  onOpenTransaction,
}: {
  transactions: TransactionRecord[];
  onOpenTransaction: (transactionId: string) => void;
}) {
  return records.length ? <div className="overflow-x-auto rounded-lg border border-border"><table className="fg-table min-w-[760px] text-xs"><thead className="fg-table-header"><tr>{["Transaction", "Flow", "Amount", "Type", "Risk", "Status", ""].map((heading) => <th key={heading || "action"} className="px-3 py-3 text-left text-[9px] font-semibold uppercase tracking-wider">{heading}</th>)}</tr></thead><tbody>{records.map((transaction) => <tr key={transaction.id} className="fg-table-row"><td className="px-3 py-3"><span className="font-mono text-[10px] font-semibold text-teal-300">{transaction.id}</span><span className="mt-1 block text-[9px] text-secondary">{formatUserDate(transaction.time, true)}</span></td><td className="px-3 py-3"><span className="font-mono text-[9px] text-secondary">{transaction.sender} → {transaction.receiver}</span></td><td className="px-3 py-3 text-primary">{formatBDT(transaction.amount)}</td><td className="px-3 py-3 text-secondary">{transaction.type}</td><td className="px-3 py-3"><RiskBadge risk={transaction.risk} /></td><td className="px-3 py-3"><ActivityStatus value={transaction.status} /></td><td className="px-3 py-3"><button type="button" onClick={() => onOpenTransaction(transaction.id)} className="fg-button fg-button-secondary fg-button-sm">Open</button></td></tr>)}</tbody></table></div> : <EmptyPanel title="No transaction history in this sample" detail="This wallet has no matching transaction records in the local synthetic dataset." />;
}

function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center"><p className="text-xs font-medium text-primary">{title}</p><p className="mt-1 text-[10px] leading-4 text-secondary">{detail}</p></div>;
}
