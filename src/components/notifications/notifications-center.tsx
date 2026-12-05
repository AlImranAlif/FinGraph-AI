"use client";

import { useState } from "react";
import { Bell, Check, CheckCheck, Filter, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import type { DemoNotification } from "@/data/mock/notifications";

type NotificationFilter = "All notifications" | "Unread" | DemoNotification["category"];
const filters: NotificationFilter[] = ["All notifications", "Unread", "Alert", "Investigation", "Case assignment", "Report"];

export function NotificationsCenter({
  items,
  onUpdate,
  onMarkAllRead,
  onOpen,
  onClear,
}: {
  items: DemoNotification[];
  onUpdate: (id: string, read: boolean) => void;
  onMarkAllRead: () => void;
  onOpen: (item: DemoNotification) => void;
  onClear: () => void;
}) {
  const [filter, setFilter] = useState<NotificationFilter>("All notifications");
  const unread = items.filter((item) => !item.read).length;
  const visible = items.filter((item) => filter === "All notifications" || (filter === "Unread" ? !item.read : item.category === filter));

  const clearNotifications = () => {
    if (window.confirm("Clear all synthetic demo notifications from this browser? This cannot be undone.")) onClear();
  };

  return (
    <main className="mx-auto max-w-[1450px] space-y-5 fg-page-padding">
      <PageHeader title="Notifications" subtitle="Synthetic alert, investigation, case assignment, and report updates." action={<span className="rounded-full border border-teal-400/20 bg-teal-400/[0.06] px-3 py-1.5 text-[9px] font-medium text-teal-200">Local demo</span>} />
      <section className="grid gap-3 sm:grid-cols-3">
        <Summary label="All notifications" value={items.length} />
        <Summary label="Unread" value={unread} />
        <Summary label="Categories" value={4} />
      </section>
      <section className="overflow-hidden rounded-xl border border-border bg-background/40">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-w-0 items-center gap-2 text-[10px] text-secondary"><Filter size={13} /><span className="sr-only">Filter notifications</span><select value={filter} onChange={(event) => setFilter(event.target.value as NotificationFilter)} className="fg-select min-w-0 text-xs">{filters.map((item) => <option key={item}>{item}</option>)}</select></label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!unread} onClick={onMarkAllRead} className="fg-button fg-button-secondary fg-button-sm"><CheckCheck size={12} />Mark all as read</button>
            <button type="button" disabled={!items.length} onClick={clearNotifications} className="fg-button fg-button-secondary fg-button-sm text-rose-300"><Trash2 size={12} />Clear demo notifications</button>
          </div>
        </div>
        <div className="divide-y divide-border">
          {!visible.length ? <div className="px-4 py-14 text-center"><Bell size={22} className="mx-auto text-muted" /><p className="mt-3 text-xs font-medium text-primary">{items.length ? "No notifications match this filter" : "You’re all caught up"}</p><p className="mt-1 text-[10px] text-secondary">Notifications in this workspace are synthetic and stored in this browser only.</p></div> : visible.map((item) => (
            <article key={item.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start ${item.read ? "opacity-75" : "bg-teal-400/[0.025]"}`}>
              <span aria-label={item.read ? "Read" : "Unread"} className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.read ? "bg-slate-600" : item.risk === "Critical" ? "bg-critical" : item.risk === "High" ? "bg-orange-400" : "bg-teal-400"}`} />
              <button type="button" onClick={() => onOpen(item)} className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-primary">{item.title}<span className="rounded-full border border-border px-2 py-0.5 text-[8px] font-medium text-secondary">{item.category}</span>{!item.read && <span className="text-[8px] font-bold uppercase tracking-wide text-teal-300">Unread</span>}</span>
                <span className="mt-1 block text-[10px] leading-5 text-secondary">{item.detail}</span>
                <span className="mt-1 block text-[9px] text-muted">{item.targetPage} · {item.risk} illustrative priority</span>
              </button>
              <div className="flex shrink-0 gap-2 sm:justify-end">
                <button type="button" onClick={() => onUpdate(item.id, !item.read)} className="fg-button fg-button-secondary fg-button-sm">{item.read ? <><Bell size={11} />Mark unread</> : <><Check size={11} />Mark read</>}</button>
                <button type="button" onClick={() => onOpen(item)} className="fg-button fg-button-primary fg-button-sm">Open</button>
              </div>
            </article>
          ))}
        </div>
        <p className="border-t border-border px-4 py-2.5 text-[9px] text-muted">Demo notifications only. No external messages are sent.</p>
      </section>
    </main>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl border border-border bg-card/45 p-4"><p className="text-[9px] font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-2 text-xl font-bold text-primary">{value}</p></div>;
}

