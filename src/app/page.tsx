"use client";

import { useEffect, useState } from "react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import TransactionsPage from "@/components/transactions/transactions-page";
import { WalletIntelligencePage } from "@/components/wallets/wallet-intelligence-page";
import { NetworkExplorerPage } from "@/components/network/network-explorer-page";
import { FraudAlertsPage } from "@/components/alerts/fraud-alerts-page";
import { RiskBadge } from "@/components/ui/risk-badge";
import { cases } from "@/data/mock/cases";
import { alerts } from "@/data/mock/dashboard";
import { wallets } from "@/data/mock/wallets";
import { formatBDT } from "@/lib/format";
import { allowedAlertStatusTransitions, fraudAlertRecords, managedAlertStatuses, type FraudAlertRecord } from "@/data/mock/fraud-alerts";
import type { CaseRecord, DemoRecordReference } from "@/types/domain";
import { Network } from "lucide-react";

export default function Home() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<DemoRecordReference | null>(null);
  const [managedAlerts, setManagedAlerts] = useState<FraudAlertRecord[]>(fraudAlertRecords);
  const [createdCases, setCreatedCases] = useState<CaseRecord[]>([]);
  const [demoStateReady, setDemoStateReady] = useState(false);
  const allCases = [...cases, ...createdCases];

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem("fingraph-alert-review-demo-v1");
        if (saved) {
          const parsed = JSON.parse(saved) as { alerts?: FraudAlertRecord[]; cases?: CaseRecord[] };
          if (Array.isArray(parsed.alerts)) {
            const savedById = new Map(parsed.alerts.filter((item) => item && typeof item.id === "string" && managedAlertStatuses.includes(item.status)).map((item) => [item.id, item]));
            setManagedAlerts(fraudAlertRecords.map((item) => ({ ...item, ...savedById.get(item.id) })));
          }
          if (Array.isArray(parsed.cases)) setCreatedCases(parsed.cases.filter((item) => item && typeof item.id === "string"));
        }
      } catch {
        localStorage.removeItem("fingraph-alert-review-demo-v1");
      }
      setDemoStateReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!demoStateReady) return;
    localStorage.setItem("fingraph-alert-review-demo-v1", JSON.stringify({ alerts: managedAlerts, cases: createdCases }));
  }, [createdCases, demoStateReady, managedAlerts]);

  const updateAlert = (alertId: string, changes: Partial<FraudAlertRecord>) => {
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    setManagedAlerts((records) => records.map((record) => {
      if (record.id !== alertId) return record;
      if (changes.status && changes.status !== record.status && !allowedAlertStatusTransitions[record.status].includes(changes.status)) return record;
      if ((changes.status === "Resolved" || changes.status === "Dismissed") && !changes.resolutionExplanation?.trim()) return record;
      const events = Object.entries(changes).filter(([key, value]) => key !== "activityHistory" && key !== "latestUpdatedAt" && value !== record[key as keyof FraudAlertRecord]);
      if (!events.length) return record;
      const descriptions = events.map(([key, value]) => {
        if (key === "status") return `Status changed to ${value}`;
        if (key === "assignedInvestigator") return `Investigator assigned: ${value}`;
        if (key === "risk") return `Priority updated to ${value}`;
        if (key === "linkedCaseId") return `Linked to case ${value}`;
        if (key === "reviewNotes") return "Review note added";
        if (key === "resolutionExplanation") return `Closure reason recorded: ${value}`;
        if (key === "assessment") return "Investigator assessment saved";
        return `${key} updated`;
      });
      const event = { id: `${alertId}-${Date.now()}`, at, actor: "Demo Investigator", action: descriptions.join(" · "), details: "Local demo workflow update." };
      return { ...record, ...changes, latestUpdatedAt: at, activityHistory: [...(record.activityHistory ?? []), event] };
    }));
  };

  const handleNavigate = (page: string, selection?: DemoRecordReference) => {
    setActivePage(page);
    setSelectedRecord(selection ?? null);
  };

  return (
    <ApplicationShell
      activePage={activePage}
      onNavigate={handleNavigate}
      search={search}
      onSearchChange={setSearch}
    >
      {activePage === "Dashboard" ? (
        <OverviewDashboard search={search} onNavigate={handleNavigate} />
      ) : activePage === "Transactions" ? (
        <main className="mx-auto max-w-[1600px] fg-page-padding">
          <TransactionsPage
            selectedTransactionId={selectedRecord?.type === "transaction" ? selectedRecord.id : null}
            onSelectedTransactionChange={(id) => setSelectedRecord(id ? { type: "transaction", id } : null)}
            onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
            onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
            onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", caseId ? { type: "case", id: caseId } : undefined)}
          />
        </main>
      ) : activePage === "Wallet Intelligence" ? (
        <WalletIntelligencePage
          selectedWalletId={selectedRecord?.type === "wallet" ? selectedRecord.id : null}
          onWalletSelect={(walletId) => setSelectedRecord(walletId ? { type: "wallet", id: walletId } : null)}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", caseId ? { type: "case", id: caseId } : undefined)}
        />
      ) : activePage === "Fraud Alerts" ? (
        <FraudAlertsPage
          key={selectedRecord?.type === "alert" ? selectedRecord.id : "alerts"}
          alerts={managedAlerts}
          cases={allCases}
          selectedAlertId={selectedRecord?.type === "alert" ? selectedRecord.id : null}
          onClearSelectedAlert={() => setSelectedRecord(null)}
          onUpdateAlert={updateAlert}
          onCreateCase={(record) => setCreatedCases((records) => [...records, record])}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenNetwork={(walletId) => handleNavigate("Network Explorer", { type: "wallet", id: walletId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
        />
      ) : activePage === "Network Explorer" ? (
        <NetworkExplorerPage
          initialEntityId={selectedRecord?.type === "wallet" ? selectedRecord.id : null}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenInvestigation={(entityId) => {
            const relatedCase = allCases.find((item) => item.relatedEntityIds.includes(entityId));
            const walletContext = entityId.startsWith("WAL-") ? { type: "wallet" as const, id: entityId } : undefined;
            handleNavigate("Investigation Workspace", relatedCase ? { type: "case", id: relatedCase.id } : walletContext);
          }}
        />
      ) : (
        <main className="mx-auto flex min-h-[calc(100vh-76px)] max-w-[1600px] items-center justify-center fg-page-padding">
          <div className="fg-card w-full max-w-lg p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
              <Network size={23} aria-hidden="true" />
            </div>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300">
              FinGraph AI module
            </p>
            <h1 className="mt-2 text-xl font-bold text-primary">{activePage}</h1>
            <p className="mt-3 text-sm leading-6 text-secondary">
              This module is part of the planned FinGraph AI frontend. Its interface will use synthetic demo records only.
            </p>
            {selectedRecord && (() => {
              const wallet = selectedRecord.type === "wallet" ? wallets.find((item) => item.id === selectedRecord.id) : undefined;
              const alert = selectedRecord.type === "alert" ? alerts.find((item) => item.id === selectedRecord.id) : undefined;
              const recordCase = selectedRecord.type === "case" ? allCases.find((item) => item.id === selectedRecord.id) : undefined;
              const title = wallet?.id ?? alert?.id ?? recordCase?.id;
              if (!title) return null;
              return (
                <section aria-label={`${title} synthetic record details`} className="mt-5 rounded-xl border border-border bg-secondary/70 p-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-primary">{title}</h2>
                    <button type="button" onClick={() => setSelectedRecord(null)} className="text-[10px] text-teal-300 hover:text-teal-200">Close details</button>
                  </div>
                  {wallet && <div className="mt-3 space-y-2 text-xs text-secondary"><p>{wallet.displayName} · {wallet.maskedPhone}</p><p>Status: {wallet.status} · {wallet.transactionCount} synthetic transactions</p><p>Sent {formatBDT(wallet.totalSent)} · Received {formatBDT(wallet.totalReceived)}</p><p>Last activity: {wallet.lastActivity}</p><RiskBadge risk={wallet.risk} /></div>}
                  {alert && <div className="mt-3 space-y-2 text-xs text-secondary"><p className="font-medium text-primary">{alert.title}</p><p>{alert.description}</p><p>Related wallet: {alert.wallet} · Illustrative score: {alert.score}%</p><RiskBadge risk={alert.risk} /><p className="text-[10px]">Synthetic alert for review; this is not a finding of fraud.</p></div>}
                  {recordCase && <div className="mt-3 space-y-2 text-xs text-secondary"><p className="font-medium text-primary">{recordCase.title}</p><p>{recordCase.summary}</p><p>Status: {recordCase.status} · Priority: <RiskBadge risk={recordCase.priority} /></p><p>Assigned to {recordCase.assignedTo}</p><p>Related alerts: {recordCase.relatedAlertIds.join(", ")}</p><p>Related entities: {recordCase.relatedEntityIds.join(", ")}</p></div>}
                  <p className="mt-3 text-[10px] text-muted">Synthetic demo record · frontend only</p>
                </section>
              );
            })()}
            <button type="button" onClick={() => handleNavigate("Dashboard")} className="fg-button fg-button-primary mt-6 text-xs">
              Return to dashboard
            </button>
          </div>
        </main>
      )}
    </ApplicationShell>
  );
}
