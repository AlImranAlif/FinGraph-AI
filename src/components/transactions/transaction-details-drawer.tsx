"use client";

import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { alerts } from "@/data/mock/dashboard";
import { cases } from "@/data/mock/cases";
import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import { formatBDT, formatUserDate } from "@/lib/format";
import { getRelatedTransactions, summarizeEntityActivity } from "@/lib/transactions";
import type { AlertRecord, TransactionRecord } from "@/types/domain";
import {
  ArrowLeftRight,
  BriefcaseBusiness,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
  X,
} from "lucide-react";

type TransactionDetailsDrawerProps = {
  transaction: TransactionRecord;
  onClose: () => void;
  onSelectTransaction: (transaction: TransactionRecord) => void;
  onOpenWallet?: (walletId: string) => void;
  onOpenAlert?: (alertId: string) => void;
  onOpenInvestigation?: (caseId?: string) => void;
};

function StatusBadge({ value }: { value: TransactionRecord["status"] }) {
  const styles: Record<TransactionRecord["status"], string> = {
    Flagged: "fg-badge-status-flagged",
    Completed: "fg-badge-status-completed",
    Pending: "fg-badge-status-pending",
  };
  return <span className={`fg-badge rounded-full px-2.5 py-1 text-xs font-medium ${styles[value]}`}>{value}</span>;
}

function WalletAction({
  walletId,
  onOpenWallet,
}: {
  walletId: string;
  onOpenWallet?: (walletId: string) => void;
}) {
  const wallet = wallets.find((item) => item.id === walletId);
  if (!wallet) return <p className="mt-1 font-mono text-xs text-secondary">{walletId} <span className="text-muted">(entity in demo data)</span></p>;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-mono text-xs font-semibold text-primary">{wallet.id}</span>
      <span className="text-[10px] text-secondary">{wallet.displayName} · {wallet.maskedPhone}</span>
      {onOpenWallet && <button type="button" onClick={() => onOpenWallet(wallet.id)} className="inline-flex min-h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold text-teal-300 hover:bg-teal-300/10 focus-visible:outline-offset-1">
        Open wallet profile <ExternalLink size={11} aria-hidden="true" />
      </button>}
    </div>
  );
}

function ActivitySummary({
  entityId,
  label,
  onOpenWallet,
}: {
  entityId: string;
  label: string;
  onOpenWallet?: (walletId: string) => void;
}) {
  const activity = summarizeEntityActivity(transactions, entityId);
  const hasWalletProfile = wallets.some((wallet) => wallet.id === entityId);

  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label={`${label} activity summary`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted">{label} activity</p>
          <p className="mt-1 font-mono text-xs font-semibold text-primary">{entityId}</p>
        </div>
        {hasWalletProfile && onOpenWallet && <button type="button" onClick={() => onOpenWallet(entityId)} className="fg-button fg-button-ghost fg-button-sm text-[10px] text-accent">Open profile <ExternalLink size={11} /></button>}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
        <div><dt className="text-[9px] text-muted">Sent</dt><dd className="mt-1 text-[11px] font-semibold text-primary">{activity.sentCount} · {formatBDT(activity.sentVolume)}</dd></div>
        <div><dt className="text-[9px] text-muted">Received</dt><dd className="mt-1 text-[11px] font-semibold text-primary">{activity.receivedCount} · {formatBDT(activity.receivedVolume)}</dd></div>
        <div><dt className="text-[9px] text-muted">Flagged sample records</dt><dd className="mt-1 text-[11px] font-semibold text-amber-300">{activity.flaggedCount}</dd></div>
        <div><dt className="text-[9px] text-muted">Unique counterparties</dt><dd className="mt-1 text-[11px] font-semibold text-primary">{activity.counterpartyCount}</dd></div>
      </dl>
      <p className="mt-3 text-[9px] leading-4 text-muted">Summary is calculated from local synthetic transactions, including this sample where applicable.</p>
    </section>
  );
}

function ConnectedAlert({
  alert,
  onOpenAlert,
}: {
  alert: AlertRecord;
  onOpenAlert?: (alertId: string) => void;
}) {
  const content = (
    <>
      <ShieldAlert size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-300" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2"><span className="font-mono text-[10px] font-semibold text-teal-300">{alert.id}</span><RiskBadge risk={alert.risk} /></span>
        <span className="mt-1 block text-[11px] font-medium text-primary">{alert.title}</span>
        <span className="mt-1 block text-[10px] leading-4 text-secondary">{alert.description} · illustrative score {alert.score}/100</span>
      </span>
      {onOpenAlert && <ChevronRight size={14} aria-hidden="true" className="mt-1 shrink-0 text-muted" />}
    </>
  );
  const className = "flex w-full items-start gap-3 rounded-lg border border-border bg-card p-3 text-left transition hover:border-[#3B536B]";
  return onOpenAlert
    ? <button type="button" onClick={() => onOpenAlert(alert.id)} className={className}>{content}</button>
    : <div className={className}>{content}</div>;
}

export function TransactionDetailsDrawer({
  transaction,
  onClose,
  onSelectTransaction,
  onOpenWallet,
  onOpenAlert,
  onOpenInvestigation,
}: TransactionDetailsDrawerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [transaction.id]);

  const participants = useMemo(() => new Set([transaction.sender, transaction.receiver]), [transaction]);
  const relatedTransactions = useMemo(
    () => getRelatedTransactions(transactions, transaction),
    [transaction],
  );
  const connectedAlerts = useMemo(
    () => alerts.filter((alert) => participants.has(alert.wallet)),
    [participants],
  );
  const connectedAlertIds = useMemo(() => new Set(connectedAlerts.map((alert) => alert.id)), [connectedAlerts]);
  const linkedCases = useMemo(
    () => cases.filter((record) =>
      record.relatedAlertIds.some((alertId) => connectedAlertIds.has(alertId)) ||
      record.relatedEntityIds.some((entityId) => participants.has(entityId)),
    ),
    [connectedAlertIds, participants],
  );
  const detectionSignals = [
    transaction.reason,
    ...(transaction.status === "Flagged" ? ["This synthetic record is marked Flagged for demonstration review."] : []),
    ...(transaction.amount >= 20_000 ? ["The amount is at least BDT 20,000 within this sample dataset."] : []),
  ];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fg-dialog-overlay fixed inset-0 z-50 flex justify-end"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-detail-title"
        aria-describedby="transaction-detail-description"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="fg-dialog-panel fg-drawer relative z-10 flex h-full w-full max-w-2xl flex-col overflow-y-auto"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-surface/95 p-4 backdrop-blur sm:px-6">
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-teal-300">Synthetic transaction investigation</p>
            <h2 id="transaction-detail-title" className="mt-1 truncate font-mono text-base font-bold text-primary sm:text-lg">{transaction.id}</h2>
            <p id="transaction-detail-description" className="mt-1 text-[10px] text-secondary">Detailed transaction context for investigator review.</p>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Close transaction investigation panel" className="fg-icon-button shrink-0">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-5 p-4 sm:p-6">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Transaction summary">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-[10px] text-secondary">Transaction amount</p><p className="mt-1 text-2xl font-bold tracking-tight text-primary sm:text-3xl">{formatBDT(transaction.amount)}</p></div>
              <div className="flex flex-wrap gap-2"><RiskBadge risk={transaction.risk} size="table" /><StatusBadge value={transaction.status} /></div>
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
              <div><dt className="text-[9px] uppercase tracking-wide text-muted">Transaction type</dt><dd className="mt-1 text-xs font-medium text-primary">{transaction.type}</dd></div>
              <div><dt className="text-[9px] uppercase tracking-wide text-muted">Timestamp</dt><dd className="mt-1 font-mono text-[11px] text-primary">{formatUserDate(transaction.time, true)}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="transaction-flow-heading">
            <h3 id="transaction-flow-heading" className="mb-3 text-xs font-semibold text-primary">Transaction flow</h3>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-border bg-card p-3 sm:gap-4 sm:p-4">
              <div className="min-w-0 rounded-lg border border-border bg-background/60 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-muted">{wallets.some((wallet) => wallet.id === transaction.sender) ? "Sender wallet" : "Sender entity"}</p>
                <WalletAction walletId={transaction.sender} onOpenWallet={onOpenWallet} />
              </div>
              <div className="flex flex-col items-center text-teal-300" aria-label={`${transaction.type} transfer of ${formatBDT(transaction.amount)}`}>
                <ArrowLeftRight size={20} aria-hidden="true" />
                <span className="mt-1 max-w-16 text-center text-[8px] font-semibold uppercase leading-3">{transaction.type}</span>
              </div>
              <div className="min-w-0 rounded-lg border border-border bg-background/60 p-3 text-right">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-muted">{wallets.some((wallet) => wallet.id === transaction.receiver) ? "Receiver wallet" : "Receiver entity"}</p>
                <div className="flex justify-end"><WalletAction walletId={transaction.receiver} onOpenWallet={onOpenWallet} /></div>
              </div>
            </div>
          </section>

          <section aria-labelledby="party-activity-heading">
            <div className="mb-3"><h3 id="party-activity-heading" className="text-xs font-semibold text-primary">Sender and receiver activity</h3><p className="mt-1 text-[9px] text-secondary">Local synthetic activity summaries</p></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ActivitySummary entityId={transaction.sender} label="Sender" onOpenWallet={onOpenWallet} />
              <ActivitySummary entityId={transaction.receiver} label="Receiver" onOpenWallet={onOpenWallet} />
            </div>
          </section>

          <section aria-labelledby="detection-reasons-heading" className="rounded-xl border border-amber-400/20 bg-amber-400/[0.045] p-4">
            <h3 id="detection-reasons-heading" className="flex items-center gap-2 text-xs font-semibold text-primary"><ShieldAlert size={15} aria-hidden="true" className="text-warning" />Detection reasons and risk indicators</h3>
            <ul className="mt-3 space-y-2">
              {detectionSignals.map((reason, index) => <li key={`${index}-${reason}`} className="flex items-start gap-2 text-[10px] leading-4 text-secondary"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300" />{reason}</li>)}
            </ul>
            <p className="mt-3 border-t border-amber-300/10 pt-3 text-[9px] leading-4 text-muted">Risk classifications and reasons are illustrative sample data. A suspicious pattern does not prove fraud and requires human review.</p>
          </section>

          <section aria-labelledby="connected-alerts-heading">
            <div className="mb-3 flex items-center justify-between gap-3"><div><h3 id="connected-alerts-heading" className="text-xs font-semibold text-primary">Connected alerts</h3><p className="mt-1 text-[9px] text-secondary">Synthetic alerts linked to either transaction party</p></div><span className="rounded-md border border-border px-2 py-1 text-[9px] text-secondary">{connectedAlerts.length}</span></div>
            {connectedAlerts.length ? <div className="space-y-2">{connectedAlerts.map((alert) => <ConnectedAlert key={alert.id} alert={alert} onOpenAlert={onOpenAlert} />)}</div> : <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[10px] text-secondary">No connected synthetic alerts in this sample.</p>}
          </section>

          <section aria-labelledby="related-transactions-heading">
            <div className="mb-3 flex items-center justify-between gap-3"><div><h3 id="related-transactions-heading" className="text-xs font-semibold text-primary">Related transactions</h3><p className="mt-1 text-[9px] text-secondary">Other sample records sharing either transaction party</p></div><span className="rounded-md border border-border px-2 py-1 text-[9px] text-secondary">{relatedTransactions.length}</span></div>
            {relatedTransactions.length ? <div className="space-y-2">{relatedTransactions.map((related) => <button key={related.id} type="button" onClick={() => onSelectTransaction(related)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-left transition hover:border-[#3B536B]"><span className="min-w-0"><span className="block truncate font-mono text-[10px] font-semibold text-teal-300">{related.id}</span><span className="mt-1 block truncate text-[9px] text-secondary">{related.sender} → {related.receiver} · {formatUserDate(related.time, true)}</span></span><span className="shrink-0 text-right"><span className="block text-[10px] font-semibold text-primary">{formatBDT(related.amount)}</span><span className="mt-1 block"><RiskBadge risk={related.risk} /></span></span></button>)}</div> : <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[10px] text-secondary">No related synthetic transactions were found.</p>}
          </section>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><p className="text-[10px] font-semibold text-primary">Investigation workspace</p><p className="mt-1 text-[9px] leading-4 text-secondary">{linkedCases[0] ? `${linkedCases[0].id} · ${linkedCases[0].title}` : "Open the workspace with this transaction as the review context."}</p></div>
            {onOpenInvestigation && <button type="button" onClick={() => onOpenInvestigation(linkedCases[0]?.id)} className="fg-button fg-button-primary shrink-0 text-[10px]"><BriefcaseBusiness size={14} aria-hidden="true" />Open investigation</button>}
          </div>
          <p className="text-[9px] text-muted">Demo transaction record · frontend only · all amounts and activity are synthetic.</p>
        </div>
      </div>
    </div>
  );
}
