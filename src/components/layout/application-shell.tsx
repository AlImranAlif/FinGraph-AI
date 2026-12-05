"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { navigation } from "@/config/navigation";
import { alerts } from "@/data/mock/dashboard";
import { cases } from "@/data/mock/cases";
import { transactions } from "@/data/mock/transactions";
import { wallets } from "@/data/mock/wallets";
import { formatBDT } from "@/lib/format";
import type { DemoRecordReference } from "@/types/domain";
import type { DemoNotification } from "@/data/mock/notifications";
import {
  Bell,
  ArrowRight,
  ChevronDown,
  FlaskConical,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

type ApplicationShellProps = {
  activePage: string;
  onNavigate: (page: string, selection?: DemoRecordReference) => void;
  search: string;
  onSearchChange: (value: string) => void;
  children: ReactNode;
  notificationItems: DemoNotification[];
  onUpdateNotification: (id: string, read: boolean) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenNotification: (notification: DemoNotification) => void;
  guidedJourney: { step: number; total: number; title: string; description: string; nextLabel: string } | null;
  onContinueGuidedJourney: () => void;
  onEndGuidedJourney: () => void;
};

type GlobalSearchResult = {
  id: string;
  title: string;
  detail: string;
  category: string;
  page: string;
  target: DemoRecordReference;
};

function SearchResultList({
  id,
  results,
  onSelect,
}: {
  id: string;
  results: GlobalSearchResult[];
  onSelect: (result: GlobalSearchResult) => void;
}) {
  return (
    <div id={id} aria-label="Global search results" className="max-h-80 overflow-y-auto">
      {results.length === 0 ? (
        <p className="px-3 py-4 text-center text-xs text-secondary">
          No transaction, wallet, alert, or case matches that search.
        </p>
      ) : (
        (["Transaction", "Wallet", "Alert", "Case"] as const).map((category) => {
          const categoryResults = results.filter((result) => result.category === category);
          if (categoryResults.length === 0) return null;
          return (
            <section key={category} aria-label={`${category} results`}>
              <p className="px-3 pb-1 pt-2 text-[9px] font-bold uppercase tracking-wider text-muted">{category}s</p>
              {categoryResults.map((result) => (
                <button
                  key={`${result.category}-${result.id}`}
                  type="button"
                  onClick={() => onSelect(result)}
                  className="flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition hover:bg-white/[0.05]"
                >
                  <span className="text-[11px] font-semibold text-primary">{result.title}</span>
                  <span className="mt-0.5 text-[10px] text-secondary">{result.detail}</span>
                </button>
              ))}
            </section>
          );
        })
      )}
    </div>
  );
}

function SearchField({
  value,
  onChange,
  resultListId,
  autoFocus = false,
  onFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  resultListId: string;
  autoFocus?: boolean;
  onFocus?: () => void;
}) {
  return (
    <div className="relative">
      <Search
        size={15}
        aria-hidden="true"
        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        autoFocus={autoFocus}
        type="search"
        aria-label="Search transactions, wallets, alerts, and cases"
        aria-controls={value.trim() ? resultListId : undefined}
        aria-autocomplete="list"
        onFocus={onFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search transaction, wallet, alert, or case ID..."
        className="fg-input h-9 pl-9 pr-3 text-[11px]"
      />
    </div>
  );
}

export function ApplicationShell({
  activePage,
  onNavigate,
  search,
  onSearchChange,
  children,
  notificationItems,
  onUpdateNotification,
  onMarkAllNotificationsRead,
  onOpenNotification,
  guidedJourney,
  onContinueGuidedJourney,
  onEndGuidedJourney,
}: ApplicationShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopSearchFocused, setDesktopSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [demoSessionEnded, setDemoSessionEnded] = useState(false);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!mobileSearchRef.current?.contains(target)) setMobileSearchOpen(false);
      if (!notificationsRef.current?.contains(target)) setNotificationsOpen(false);
      if (!profileRef.current?.contains(target)) setProfileOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const activeGroup =
    navigation.find((group) =>
      group.items.some((item) => item.label === activePage),
    )?.label ?? "Overview";

  const searchResults = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return [];

    const alertResults = alerts
      .filter((alert) =>
        `${alert.id} ${alert.title} ${alert.description} ${alert.wallet} ${alert.risk}`
          .toLowerCase()
          .includes(term),
      )
      .map((alert) => ({
        id: alert.id,
        title: `${alert.id} · ${alert.title}`,
        detail: `${alert.wallet} · ${alert.risk} risk`,
        category: "Alert",
        page: "Fraud Alerts",
        target: { type: "alert" as const, id: alert.id },
      }));

    const transactionResults = transactions
      .filter((transaction) =>
        `${transaction.id} ${transaction.sender} ${transaction.receiver} ${transaction.type} ${transaction.risk} ${transaction.status}`
          .toLowerCase()
          .includes(term),
      )
      .map((transaction) => ({
        id: transaction.id,
        title: transaction.id,
        detail: `${transaction.sender} to ${transaction.receiver} · ${formatBDT(transaction.amount)}`,
        category: "Transaction",
        page: "Transactions",
        target: { type: "transaction" as const, id: transaction.id },
      }));

    const walletResults = wallets
      .filter((wallet) => `${wallet.id} ${wallet.displayName}`.toLowerCase().includes(term))
      .map((wallet) => ({
        id: wallet.id,
        title: wallet.id,
        detail: `${wallet.displayName} · ${wallet.risk} risk`,
        category: "Wallet",
        page: "Wallet Intelligence",
        target: { type: "wallet" as const, id: wallet.id },
      }));

    const caseResults = cases
      .filter((record) => `${record.id} ${record.title} ${record.summary}`.toLowerCase().includes(term))
      .map((record) => ({
        id: record.id,
        title: `${record.id} · ${record.title}`,
        detail: `${record.status} · ${record.priority} priority`,
        category: "Case",
        page: "Case Management",
        target: { type: "case" as const, id: record.id },
      }));

    return [...transactionResults, ...walletResults, ...alertResults, ...caseResults].slice(0, 12);
  }, [search]);

  const navigateTo = (page: string, selection?: DemoRecordReference, clearSearch = false) => {
    onNavigate(page, selection);
    setSidebarOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
    setMobileSearchOpen(false);
    if (clearSearch) onSearchChange("");
  };

  const selectSearchResult = (result: GlobalSearchResult) => navigateTo(result.page, result.target, true);
  const unreadCount = notificationItems.filter((item) => !item.read).length;
  const openNotification = (notification: DemoNotification) => onOpenNotification(notification);

  return (
    <div className="min-h-screen bg-background text-primary">
      <div className="flex min-h-screen">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          aria-label="Primary navigation"
          className={`fixed inset-y-0 left-0 z-40 flex w-[258px] shrink-0 flex-col border-r border-[#243247] bg-[#0E1929] transition-[width,transform] duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } ${sidebarCollapsed ? "lg:w-[76px]" : "lg:w-[258px]"}`}
        >
          <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[#243247] px-5">
            <button
              type="button"
              onClick={() => navigateTo("Dashboard")}
              aria-label="FinGraph AI dashboard"
              className={`flex items-center gap-3 text-left ${sidebarCollapsed ? "lg:mx-auto" : ""}`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-teal-300/20">
                <Network size={21} aria-hidden="true" />
              </div>
              <div className={sidebarCollapsed ? "lg:hidden" : ""}>
                <div className="text-[17px] font-bold tracking-tight text-white">
                  FinGraph <span className="text-teal-400">AI</span>
                </div>
                <div className="text-[9px] font-semibold uppercase tracking-[0.17em] text-secondary">
                  Financial Intelligence
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="fg-icon-button h-8 min-h-8 min-w-8 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="mx-3 mt-4 rounded-lg border border-teal-400/15 bg-teal-400/[0.06] px-3 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-teal-400" />
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.12em] text-teal-300 ${sidebarCollapsed ? "lg:hidden" : ""}`}
              >
                Demo environment
              </span>
            </div>
            <p className={`mt-1.5 text-[11px] leading-4 text-secondary ${sidebarCollapsed ? "lg:hidden" : ""}`}>
              Synthetic MFS intelligence data
            </p>
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-2 py-6">
            {navigation.map((group) => (
              <div key={group.label}>
                <p
                  className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted ${sidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.label;

                    return (
                      <button
                        key={item.label}
                        type="button"
                        aria-label={item.label}
                        aria-current={active ? "page" : undefined}
                        title={sidebarCollapsed ? item.label : undefined}
                        onClick={() => navigateTo(item.label)}
                        className={`group flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] transition-colors ${
                          sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                        } ${
                          active
                            ? "bg-teal-400/10 font-semibold text-teal-300 ring-1 ring-inset ring-teal-400/15"
                            : "text-secondary hover:bg-white/[0.04] hover:text-primary"
                        }`}
                      >
                        <Icon
                          size={16}
                          aria-hidden="true"
                          className={`shrink-0 ${
                            active
                              ? "text-teal-300"
                              : "text-slate-500 group-hover:text-slate-300"
                          }`}
                        />
                        <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                          {item.label}
                        </span>
                        {item.label === "Fraud Alerts" && (
                          <span className={`ml-auto rounded-md bg-red-400/10 px-1.5 py-0.5 text-[9px] font-bold text-red-300 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                            12
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-[#243247] p-3">
            <div className={`flex items-center gap-3 rounded-lg px-2 py-2 ${sidebarCollapsed ? "lg:justify-center" : ""}`}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25394C] text-xs font-bold text-teal-200">
                DI
              </div>
              <div className={`min-w-0 flex-1 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                <p className="truncate text-xs font-semibold text-slate-200">
                  Demo Investigator
                </p>
                <p className="mt-0.5 text-[10px] text-secondary">
                  Financial Analyst
                </p>
              </div>
            </div>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
                aria-expanded={sidebarOpen}
                className="fg-icon-button lg:hidden"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!sidebarCollapsed}
                className="fg-icon-button hidden lg:inline-flex"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen size={17} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={17} aria-hidden="true" />
                )}
              </button>
              <nav aria-label="Breadcrumb" className="min-w-0">
                <ol className="flex min-w-0 items-center gap-2 text-[11px]">
                  <li className="hidden shrink-0 text-secondary sm:list-item">
                    {activeGroup}
                  </li>
                  <li aria-hidden="true" className="hidden text-muted sm:list-item">
                    /
                  </li>
                  <li
                    aria-current="page"
                    className="truncate font-semibold text-primary"
                  >
                    {activePage}
                  </li>
                </ol>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span title="Demo mode: all records are synthetic; no live MFS or AI systems are connected." className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/20 bg-teal-400/[0.06] px-2 py-1 text-[8px] font-semibold uppercase tracking-wide text-teal-200 sm:px-2.5">
                <FlaskConical size={12} aria-hidden="true" />
                <span className="hidden xl:inline">Demo mode · Synthetic data</span>
                <span className="hidden sm:inline xl:hidden">Demo</span>
                <span className="sm:hidden">Demo data</span>
              </span>
              <div
                className="relative hidden xl:block"
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    onSearchChange("");
                    setDesktopSearchFocused(false);
                  }
                }}
                onFocus={() => setDesktopSearchFocused(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    onSearchChange("");
                    setDesktopSearchFocused(false);
                  }
                }}
              >
                <SearchField
                  value={search}
                  onChange={onSearchChange}
                  resultListId="global-search-results"
                  onFocus={() => setDesktopSearchFocused(true)}
                />
                {(search.trim() || desktopSearchFocused) && (
                  <div className="fg-popover absolute right-0 top-11 z-50 w-80 p-2">
                    {search.trim() ? <SearchResultList
                      id="global-search-results"
                      results={searchResults}
                      onSelect={selectSearchResult}
                    /> : <p className="px-3 py-4 text-center text-xs text-secondary">Search synthetic transaction, wallet, alert, or case IDs.</p>}
                  </div>
                )}
              </div>

              <div
                ref={mobileSearchRef}
                className="relative xl:hidden"
                onKeyDown={(event) => {
                  if (event.key === "Escape") setMobileSearchOpen(false);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setMobileSearchOpen(false);
                  }
                }}
              >
                <button
                  type="button"
                  aria-label="Open search"
                  aria-expanded={mobileSearchOpen}
                  onClick={() => setMobileSearchOpen((open) => !open)}
                  className="fg-icon-button"
                >
                  <Search size={17} aria-hidden="true" />
                </button>
                {mobileSearchOpen && (
                  <div className="fg-popover absolute right-0 top-11 z-50 w-72 max-w-[calc(100vw-2rem)] p-3">
                    <SearchField
                      value={search}
                      onChange={onSearchChange}
                      resultListId="global-search-results-mobile"
                      autoFocus
                    />
                    {search.trim() ? (
                      <div className="mt-2">
                        <SearchResultList
                          id="global-search-results-mobile"
                          results={searchResults}
                          onSelect={selectSearchResult}
                        />
                      </div>
                    ) : <p className="px-2 py-3 text-center text-xs text-secondary">Search synthetic transaction, wallet, alert, or case IDs.</p>}
                  </div>
                )}
              </div>

              <div
                ref={notificationsRef}
                className="relative"
                onKeyDown={(event) => {
                  if (event.key === "Escape") setNotificationsOpen(false);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setNotificationsOpen(false);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((open) => !open);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  aria-controls="notifications-menu"
                  className="fg-icon-button relative"
                >
                  <Bell size={17} aria-hidden="true" />
                  {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[9px] font-bold text-white">{unreadCount}</span>}
                </button>
                {notificationsOpen && (
                  <div id="notifications-menu" className="fg-popover absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] p-3">
                    <div className="flex items-start justify-between gap-3 px-1 pb-2">
                      <div>
                        <p className="text-xs font-semibold text-primary">
                          Notifications
                        </p>
                        <p className="mt-1 text-[10px] text-secondary">
                          Synthetic alerts and investigation updates
                        </p>
                      </div>
                      <button type="button" disabled={unreadCount === 0} onClick={onMarkAllNotificationsRead} className="text-[9px] font-semibold text-teal-300 disabled:text-muted">Mark all read</button>
                    </div>
                    <div className="divide-y divide-border">
                      {notificationItems.length === 0 ? <p className="px-2 py-5 text-center text-xs text-secondary">You&apos;re all caught up.</p> : notificationItems.map((notification) => (
                        <div
                          key={notification.id}
                          className={`flex items-start gap-2 px-1 py-3 transition hover:bg-white/[0.04] ${notification.read ? "opacity-70" : ""}`}
                        >
                          <span aria-label={notification.read ? "Read" : "Unread"} className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? "bg-slate-600" : notification.risk === "Critical" ? "bg-critical" : notification.risk === "High" ? "bg-orange-400" : "bg-warning"}`} />
                          <button type="button" onClick={() => openNotification(notification)} className="min-w-0 flex-1 text-left">
                            <span className="block text-[11px] font-semibold text-primary">{notification.title}</span>
                            <span className="mt-1 block text-[10px] leading-4 text-secondary">{notification.detail}</span>
                            <span className="mt-1 block text-[9px] text-muted">Open {notification.targetPage}</span>
                          </button>
                          <button type="button" aria-label={`Mark ${notification.title} as ${notification.read ? "unread" : "read"}`} onClick={() => onUpdateNotification(notification.id, !notification.read)} className="shrink-0 px-1 text-[9px] text-teal-300 hover:text-teal-200">{notification.read ? "Mark unread" : "Mark read"}</button>
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => navigateTo("Notifications")} className="mt-2 w-full border-t border-border pt-2 text-center text-[10px] font-semibold text-teal-300 hover:text-teal-200">Open notifications center</button>
                  </div>
                )}
              </div>

              <div className="hidden h-8 w-px bg-border sm:block" />
              <div
                ref={profileRef}
                className="relative"
                onKeyDown={(event) => {
                  if (event.key === "Escape") setProfileOpen(false);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setProfileOpen(false);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Demo investigator profile"
                  aria-expanded={profileOpen}
                  aria-controls="profile-menu"
                  className="flex min-h-10 items-center gap-2 rounded-lg px-1.5 text-left transition hover:bg-white/[0.04] focus-visible:outline-offset-2"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25394C] text-[10px] font-bold text-teal-200">
                    DI
                  </span>
                  <span className="hidden sm:block">
                    <span className="block text-[11px] font-semibold text-primary">
                      Demo Investigator
                    </span>
                    <span className="block text-[9px] text-secondary">
                      Financial Analyst
                    </span>
                  </span>
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className="hidden text-muted sm:block"
                  />
                </button>
                {profileOpen && (
                  <div id="profile-menu" className="fg-popover absolute right-0 top-12 z-50 w-64 p-3">
                    <div className="flex items-center gap-3 border-b border-border px-1 pb-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25394C] text-xs font-bold text-teal-200">
                        DI
                      </span>
                      <span>
                        <span className="block text-xs font-semibold text-primary">
                          Demo Investigator
                        </span>
                        <span className="mt-0.5 block text-[10px] text-secondary">
                          Financial Analyst
                        </span>
                        <span className="mt-0.5 block text-[9px] text-muted">Bangladesh MFS Demo Workspace</span>
                      </span>
                    </div>
                    <p className="px-1 py-3 text-[10px] leading-4 text-secondary">
                      Frontend demo profile. No account is connected.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo("Settings")}
                      className="fg-button fg-button-secondary w-full justify-start"
                    >
                      <UserRound size={14} aria-hidden="true" />
                      Profile and preferences
                    </button>
                    <button type="button" onClick={() => setDemoSessionEnded(true)} className="mt-2 w-full rounded-lg px-3 py-2 text-left text-[11px] text-secondary transition hover:bg-white/[0.04] hover:text-primary">End demo session</button>
                    {demoSessionEnded && <p role="status" className="px-2 pt-2 text-[10px] leading-4 text-teal-300">Demo session ended locally. No account was signed out.</p>}
                  </div>
                )}
              </div>
            </div>
          </header>

          {children}
          {guidedJourney && <aside aria-label="Guided sample investigation" aria-live="polite" className="fixed bottom-3 right-3 z-[70] w-[min(360px,calc(100vw-1.5rem))] rounded-xl border border-teal-400/30 bg-card p-4 shadow-2xl sm:bottom-5 sm:right-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-teal-300">Guided sample · Step {guidedJourney.step} of {guidedJourney.total}</p>
                <h2 className="mt-1 text-xs font-semibold text-primary">{guidedJourney.title}</h2>
              </div>
              <button type="button" onClick={onEndGuidedJourney} aria-label="End guided sample" className="fg-icon-button h-8 min-h-8 min-w-8"><X size={14} aria-hidden="true" /></button>
            </div>
            <p className="mt-2 text-[10px] leading-4 text-secondary">{guidedJourney.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[8px] text-muted">Synthetic records · review only</span>
              <button type="button" onClick={onContinueGuidedJourney} className="fg-button fg-button-primary fg-button-sm">{guidedJourney.nextLabel}<ArrowRight size={12} aria-hidden="true" /></button>
            </div>
          </aside>}
        </section>
      </div>
    </div>
  );
}
