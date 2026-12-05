"use client";

import { useEffect, useRef, useState } from "react";
import { ApplicationShell } from "@/components/layout/application-shell";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import TransactionsPage from "@/components/transactions/transactions-page";
import { WalletIntelligencePage } from "@/components/wallets/wallet-intelligence-page";
import { NetworkExplorerPage } from "@/components/network/network-explorer-page";
import { AgentMerchantNetworkPage } from "@/components/network/agent-merchant-network-page";
import { FraudAlertsPage } from "@/components/alerts/fraud-alerts-page";
import { InvestigationWorkspace } from "@/components/investigations/investigation-workspace";
import { CaseManagementPage } from "@/components/cases/case-management-page";
import { IntelligenceCenterPage } from "@/components/intelligence/intelligence-center-page";
import { DetectionRulesPage } from "@/components/rules/detection-rules-page";
import { AgentIntelligencePage } from "@/components/agents/agent-intelligence-page";
import { MerchantIntelligencePage } from "@/components/merchants/merchant-intelligence-page";
import { ReportsAnalyticsPage } from "@/components/reports/reports-analytics-page";
import { DataManagementPage } from "@/components/data-management/data-management-page";
import { SettingsPage } from "@/components/settings/settings-page";
import { NotificationsCenter } from "@/components/notifications/notifications-center";
import { AuditLogsPage } from "@/components/audit-logs/audit-logs-page";
import { TeamRolesPage } from "@/components/team/team-roles-page";
import { UserPreferencesProvider, useUserPreferences } from "@/components/settings/user-preferences-provider";
import { RiskBadge } from "@/components/ui/risk-badge";
import { cases } from "@/data/mock/cases";
import { alerts } from "@/data/mock/dashboard";
import { wallets } from "@/data/mock/wallets";
import { formatBDT } from "@/lib/format";
import { allowedAlertStatusTransitions, fraudAlertRecords, managedAlertStatuses, type FraudAlertRecord } from "@/data/mock/fraud-alerts";
import type { CaseRecord, DemoRecordReference } from "@/types/domain";
import { demoNotifications, type DemoNotification } from "@/data/mock/notifications";
import { Network } from "lucide-react";

const guidedSampleSteps = [
  { page: "Dashboard", title: "Dashboard overview", description: "Start with the synthetic activity summary and follow one fictional transaction through connected review records.", nextLabel: "Inspect sample transaction", selection: { type: "transaction", id: "TXN-902481" } },
  { page: "Transactions", title: "Transaction evidence · TXN-902481", description: "Review the example transfer and open its sender wallet, WAL-1024.", nextLabel: "Open sender wallet", selection: { type: "wallet", id: "WAL-1024" } },
  { page: "Wallet Intelligence", title: "Wallet profile · WAL-1024", description: "Review synthetic wallet activity, then inspect its connected transaction network.", nextLabel: "Explore network", selection: { type: "wallet", id: "WAL-1024" } },
  { page: "Network Explorer", title: "Network Explorer · WAL-1024", description: "Select graph entities, inspect directed connections, and follow the linked synthetic alert.", nextLabel: "Review related alert", selection: { type: "alert", id: "ALT-2048" } },
  { page: "Fraud Alerts", title: "Alert review · ALT-2048", description: "Review the illustrative rapid-movement alert and open its linked investigation.", nextLabel: "Open investigation", selection: { type: "case", id: "CASE-031" } },
  { page: "Investigation Workspace", title: "Investigation · CASE-031", description: "Review the evidence workspace associated with ALT-2048 and WAL-1024.", nextLabel: "Open case", selection: { type: "case", id: "CASE-031" } },
  { page: "Case Management", title: "Case review · CASE-031", description: "Inspect the linked alert, wallets, transactions, and local case activity before opening the sample report.", nextLabel: "Open sample report" },
] satisfies { page: string; title: string; description: string; nextLabel: string; selection?: DemoRecordReference }[];

export default function Home() {
  return <UserPreferencesProvider><HomeWorkspace /></UserPreferencesProvider>;
}

function HomeWorkspace() {
  const { settings, ready: preferencesReady } = useUserPreferences();
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<DemoRecordReference | null>(null);
  const [networkFocusId, setNetworkFocusId] = useState<string | null>(null);
  const [managedAlerts, setManagedAlerts] = useState<FraudAlertRecord[]>(fraudAlertRecords);
  const [managedCases, setManagedCases] = useState<CaseRecord[]>(cases);
  const [demoStateReady, setDemoStateReady] = useState(false);
  const [notificationItems, setNotificationItems] = useState<DemoNotification[]>(demoNotifications);
  const [notificationsReady, setNotificationsReady] = useState(false);
  const [guidedSampleStep, setGuidedSampleStep] = useState<number | null>(null);
  const [guidedReportCaseId, setGuidedReportCaseId] = useState<string | null>(null);
  const initialRouteApplied = useRef(false);
  const allCases = managedCases;

  useEffect(() => {
    if (!preferencesReady || initialRouteApplied.current) return;
    initialRouteApplied.current = true;
    setActivePage(settings.preferences.dashboard);
  }, [preferencesReady, settings.preferences.dashboard]);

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
          if (Array.isArray(parsed.cases)) {
            const savedCases = parsed.cases.filter((item) => item && typeof item.id === "string").map((item) => ({ ...item, status: (item.status as string) === "Open" ? "New" : (item.status as string) === "In Review" ? "Under Investigation" : item.status } as CaseRecord));
            const savedById = new Map(savedCases.map((item) => [item.id, item]));
            setManagedCases([...cases.map((item) => ({ ...item, ...savedById.get(item.id) })), ...savedCases.filter((item) => !cases.some((base) => base.id === item.id))]);
          }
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
    localStorage.setItem("fingraph-alert-review-demo-v1", JSON.stringify({ alerts: managedAlerts, cases: managedCases }));
  }, [managedCases, demoStateReady, managedAlerts]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stored = localStorage.getItem("fingraph-notifications-demo-v1");
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<DemoNotification>[];
          if (Array.isArray(parsed) && parsed.every((item) => item && typeof item.id === "string" && typeof item.read === "boolean")) {
            setNotificationItems(parsed.map((item) => ({ ...item, category: item.category ?? (item.targetPage === "Fraud Alerts" ? "Alert" : (item.title ?? "").toLowerCase().includes("assign") ? "Case assignment" : item.targetPage === "Reports & Analytics" ? "Report" : "Investigation"), risk: item.risk ?? "Low", title: item.title ?? "Demo update", detail: item.detail ?? "Synthetic workspace update", targetPage: item.targetPage ?? "Notifications" })) as DemoNotification[]);
          }
        }
      } catch {
        localStorage.removeItem("fingraph-notifications-demo-v1");
      }
      setNotificationsReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (notificationsReady) localStorage.setItem("fingraph-notifications-demo-v1", JSON.stringify(notificationItems));
  }, [notificationItems, notificationsReady]);

  const updateCase = (caseId: string, changes: Partial<CaseRecord>, action = "Case details updated") => {
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    const current = managedCases.find((item) => item.id === caseId);
    if (!current) return;
    const relatedAlertIds = changes.relatedAlertIds ?? current.relatedAlertIds;
    const changedFields = Object.entries(changes).filter(([key, value]) => key !== "activityHistory" && value !== current[key as keyof CaseRecord]);
    if (!changedFields.length) return;
    setManagedCases((records) => records.map((item) => item.id !== caseId ? item : ({
      ...item, ...changes, updatedAt: at,
      activityHistory: [...(item.activityHistory ?? []), { id: `${caseId}-${Date.now()}`, at, actor: "Demo Investigator", action, details: changedFields.map(([key]) => key).join(", ") }],
    })));

    const caseAlertStatus: Record<CaseRecord["status"], FraudAlertRecord["status"]> = {
      New: "New", Assigned: "Assigned", "Under Investigation": "Under Review", Escalated: "Escalated", Resolved: "Resolved", Closed: "Resolved",
    };
    setManagedAlerts((records) => records.map((alert) => {
      const wasLinked = current.relatedAlertIds.includes(alert.id);
      const isLinked = relatedAlertIds.includes(alert.id);
      if (!wasLinked && !isLinked) return alert;
      const next = { ...alert };
      if (isLinked) {
        next.linkedCaseId = caseId;
        if (changes.assignedTo) next.assignedInvestigator = changes.assignedTo;
        if (changes.priority) next.risk = changes.priority;
        if (changes.status) next.status = caseAlertStatus[changes.status];
      } else if (wasLinked && alert.linkedCaseId === caseId) next.linkedCaseId = null;
      const alertChanges = Object.entries(next).filter(([key, value]) => value !== alert[key as keyof FraudAlertRecord] && ["linkedCaseId", "assignedInvestigator", "risk", "status"].includes(key));
      if (!alertChanges.length) return alert;
      const event = { id: `${alert.id}-${Date.now()}`, at, actor: "Demo Investigator", action: "Linked case synchronized", details: `${caseId} · ${action}` };
      return { ...next, latestUpdatedAt: at, activityHistory: [...(alert.activityHistory ?? []), event] };
    }));
  };

  const addCase = (record: CaseRecord) => {
    setManagedCases((records) => records.some((item) => item.id === record.id) ? records : [...records, record]);
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    const caseAlertStatus: Record<CaseRecord["status"], FraudAlertRecord["status"]> = { New: "New", Assigned: "Assigned", "Under Investigation": "Under Review", Escalated: "Escalated", Resolved: "Resolved", Closed: "Resolved" };
    setManagedAlerts((records) => records.map((alert) => record.relatedAlertIds.includes(alert.id) ? {
      ...alert, linkedCaseId: record.id, assignedInvestigator: record.assignedTo, risk: record.priority, status: record.status === "Closed" && alert.status === "Dismissed" ? "Dismissed" : caseAlertStatus[record.status],
      activityHistory: [...(alert.activityHistory ?? []), { id: `${alert.id}-${Date.now()}`, at, actor: "Demo Investigator", action: "Case linked", details: `Linked to ${record.id}.` }], latestUpdatedAt: at,
    } : alert));
  };

  const createCaseFromAlert = (alertId: string) => {
    const alert = managedAlerts.find((item) => item.id === alertId);
    if (!alert) return;
    if (alert.linkedCaseId) { handleNavigate("Case Management", { type: "case", id: alert.linkedCaseId }); return; }
    const nextNumber = Math.max(0, ...managedCases.map((item) => Number(item.id.replace("CASE-", "")) || 0)) + 1;
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    const id = `CASE-${String(nextNumber).padStart(3, "0")}`;
    const initialStatus: Record<FraudAlertRecord["status"], CaseRecord["status"]> = { New: "New", Assigned: "Assigned", "Under Review": "Under Investigation", Escalated: "Escalated", Resolved: "Resolved", Dismissed: "Closed" };
    const created: CaseRecord = { id, title: `Review: ${alert.title}`, summary: `Investigator review initiated from synthetic alert ${alert.id}.`, status: initialStatus[alert.status], priority: alert.risk, assignedTo: alert.assignedInvestigator === "Unassigned" ? "Demo Investigator" : alert.assignedInvestigator, createdAt: at, updatedAt: at, relatedAlertIds: [alert.id], relatedEntityIds: [alert.wallet], notes: [], activityHistory: [{ id: `${id}-created`, at, actor: "Demo Investigator", action: "Case created", details: `Created from alert ${alert.id}.` }] };
    addCase(created);
    handleNavigate("Case Management", { type: "case", id });
  };

  const updateAlert = (alertId: string, changes: Partial<FraudAlertRecord>) => {
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    const existingAlert = managedAlerts.find((record) => record.id === alertId);
    if (!existingAlert) return;
    if (changes.status && changes.status !== existingAlert.status && !allowedAlertStatusTransitions[existingAlert.status].includes(changes.status)) return;
    if ((changes.status === "Resolved" || changes.status === "Dismissed") && !changes.resolutionExplanation?.trim()) return;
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
    const relatedCase = managedCases.find((record) => record.relatedAlertIds.includes(alertId));
    if (relatedCase) {
      const caseChanges: Partial<CaseRecord> = {};
      if (changes.assignedInvestigator) caseChanges.assignedTo = changes.assignedInvestigator;
      if (changes.risk) caseChanges.priority = changes.risk;
      if (changes.status) {
        const alertCaseStatus: Record<FraudAlertRecord["status"], CaseRecord["status"]> = {
          New: "New", Assigned: "Assigned", "Under Review": "Under Investigation", Escalated: "Escalated", Resolved: "Resolved", Dismissed: "Closed",
        };
        caseChanges.status = alertCaseStatus[changes.status];
      }
      if (Object.keys(caseChanges).some((key) => caseChanges[key as keyof CaseRecord] !== relatedCase[key as keyof CaseRecord])) {
        setManagedCases((records) => records.map((record) => record.id === relatedCase.id ? {
          ...record, ...caseChanges, updatedAt: at,
          activityHistory: [...(record.activityHistory ?? []), { id: `${record.id}-${Date.now()}`, at, actor: "Demo Investigator", action: "Linked alert synchronized", details: `${alertId} review details updated.` }],
        } : record));
      }
    }
  };

  const handleNavigate = (page: string, selection?: DemoRecordReference) => {
    if (page !== "Network Explorer") setNetworkFocusId(null);
    if (page !== "Reports & Analytics") setGuidedReportCaseId(null);
    setActivePage(page);
    setSelectedRecord(selection ?? null);
  };

  const startGuidedSample = () => {
    setGuidedReportCaseId(null);
    setGuidedSampleStep(0);
    handleNavigate("Dashboard");
  };
  const continueGuidedSample = () => {
    if (guidedSampleStep === null) return;
    if (guidedSampleStep >= guidedSampleSteps.length - 1) {
      setGuidedSampleStep(null);
      setGuidedReportCaseId("CASE-031");
      handleNavigate("Reports & Analytics", { type: "case", id: "CASE-031" });
      return;
    }
    const nextStep = guidedSampleStep + 1;
    const step = guidedSampleSteps[nextStep];
    setGuidedSampleStep(nextStep);
    handleNavigate(step.page, step.selection);
  };
  const endGuidedSample = () => {
    setGuidedSampleStep(null);
    setGuidedReportCaseId(null);
  };

  return (
    <ApplicationShell
      activePage={activePage}
      onNavigate={handleNavigate}
      search={search}
      onSearchChange={setSearch}
      notificationItems={notificationItems}
      onUpdateNotification={(id, read) => setNotificationItems((items) => items.map((item) => item.id === id ? { ...item, read } : item))}
      onMarkAllNotificationsRead={() => setNotificationItems((items) => items.map((item) => ({ ...item, read: true })))}
      onOpenNotification={(item) => { setNotificationItems((items) => items.map((current) => current.id === item.id ? { ...current, read: true } : current)); handleNavigate(item.targetPage, item.target); }}
      guidedJourney={guidedSampleStep === null ? null : { step: guidedSampleStep + 1, total: 8, ...guidedSampleSteps[guidedSampleStep] }}
      onContinueGuidedJourney={continueGuidedSample}
      onEndGuidedJourney={endGuidedSample}
    >
      {activePage === "Dashboard" ? (
        <OverviewDashboard search={search} onNavigate={handleNavigate} onStartGuidedJourney={startGuidedSample} />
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
          alerts={managedAlerts}
          cases={allCases}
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
          onCreateCase={addCase}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenNetwork={(walletId) => handleNavigate("Network Explorer", { type: "wallet", id: walletId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
        />
      ) : activePage === "Network Explorer" ? (
        <NetworkExplorerPage
          initialEntityId={networkFocusId ?? (selectedRecord?.type === "wallet" ? selectedRecord.id : null)}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenInvestigation={(entityId) => {
            const relatedCase = allCases.find((item) => item.relatedEntityIds.includes(entityId));
            const walletContext = entityId.startsWith("WAL-") ? { type: "wallet" as const, id: entityId } : undefined;
            handleNavigate("Investigation Workspace", relatedCase ? { type: "case", id: relatedCase.id } : walletContext);
          }}
        />
      ) : activePage === "Investigation Workspace" ? (
        <InvestigationWorkspace
          cases={allCases}
          onUpdateCase={(caseId, changes, action) => updateCase(caseId, changes, action)}
          selectedCaseId={selectedRecord?.type === "case" ? selectedRecord.id : selectedRecord?.type === "wallet" ? allCases.find((record) => record.relatedEntityIds.includes(selectedRecord.id))?.id : null}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
        />
      ) : activePage === "Case Management" ? (
        <CaseManagementPage
          cases={allCases}
          alerts={managedAlerts}
          selectedCaseId={selectedRecord?.type === "case" ? selectedRecord.id : null}
          onUpdateCase={updateCase}
          onCreateFromAlert={createCaseFromAlert}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
        />
      ) : activePage === "AI Intelligence" ? (
        <IntelligenceCenterPage
          alerts={managedAlerts}
          cases={allCases}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenNetwork={(walletId) => handleNavigate("Network Explorer", { type: "wallet", id: walletId })}
        />
      ) : activePage === "Detection Rules" ? (
        <DetectionRulesPage />
      ) : activePage === "Agent Intelligence" ? (
        <AgentIntelligencePage
          key={selectedRecord?.type === "agent" ? selectedRecord.id : "agent-index"}
          initialAgentId={selectedRecord?.type === "agent" ? selectedRecord.id : null}
          cases={allCases}
          alerts={managedAlerts}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenNetwork={(walletId) => handleNavigate("Network Explorer", { type: "wallet", id: walletId })}
        />
      ) : activePage === "Merchant Intelligence" ? (
        <MerchantIntelligencePage
          key={selectedRecord?.type === "merchant" ? selectedRecord.id : "merchant-index"}
          initialMerchantId={selectedRecord?.type === "merchant" ? selectedRecord.id : null}
          cases={allCases}
          alerts={managedAlerts}
          onOpenWallet={(walletId) => handleNavigate("Wallet Intelligence", { type: "wallet", id: walletId })}
          onOpenTransaction={(transactionId) => handleNavigate("Transactions", { type: "transaction", id: transactionId })}
          onOpenAlert={(alertId) => handleNavigate("Fraud Alerts", { type: "alert", id: alertId })}
          onOpenInvestigation={(caseId) => handleNavigate("Investigation Workspace", { type: "case", id: caseId })}
          onOpenNetwork={(entityId) => handleNavigate("Network Explorer", { type: "wallet", id: entityId })}
        />
      ) : activePage === "Agent & Merchant Network" ? (
        <AgentMerchantNetworkPage
          onOpenAgent={(id) => handleNavigate("Agent Intelligence", { type: "agent", id })}
          onOpenMerchant={(id) => handleNavigate("Merchant Intelligence", { type: "merchant", id })}
          onOpenWallet={(id) => handleNavigate("Wallet Intelligence", { type: "wallet", id })}
          onOpenNetwork={(id) => { setNetworkFocusId(id); handleNavigate("Network Explorer"); }}
        />
      ) : activePage === "Reports & Analytics" ? (
        <ReportsAnalyticsPage alerts={managedAlerts} cases={allCases} guidedCaseId={guidedReportCaseId} />
      ) : activePage === "Data Management" ? (
        <DataManagementPage />
      ) : activePage === "Settings" ? (
        <SettingsPage onOpenDashboard={(page) => handleNavigate(page)} />
      ) : activePage === "Notifications" ? (
        <NotificationsCenter items={notificationItems} onUpdate={(id, read) => setNotificationItems((items) => items.map((item) => item.id === id ? { ...item, read } : item))} onMarkAllRead={() => setNotificationItems((items) => items.map((item) => ({ ...item, read: true })))} onOpen={(item) => { setNotificationItems((items) => items.map((current) => current.id === item.id ? { ...current, read: true } : current)); handleNavigate(item.targetPage, item.target); }} onClear={() => setNotificationItems([])} />
      ) : activePage === "Audit Logs" ? (
        <AuditLogsPage />
      ) : activePage === "Team & Roles" ? (
        <TeamRolesPage />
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
              This destination is not available in the current demo build. Return to the dashboard or choose an available module from the navigation.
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
