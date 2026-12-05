"use client";

import { Activity, ArrowDownLeft, ArrowUpRight, CircleHelp, Clock3, Network, TrendingUp } from "lucide-react";
import { getWalletBehaviour } from "@/lib/wallet-behaviour";
import { formatBDT, formatNumber, formatUserDate } from "@/lib/format";
import type { WalletIntelligenceRecord } from "@/types/domain";
import { RiskBadge } from "@/components/ui/risk-badge";
import type { ReactNode } from "react";

function Panel({ title, description, children, className = "" }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return <section className={"rounded-xl border border-border bg-background/35 p-4 " + className}>
    <div className="mb-4"><h3 className="text-xs font-semibold text-primary">{title}</h3>{description && <p className="mt-1 text-[9px] leading-4 text-secondary">{description}</p>}</div>
    {children}
  </section>;
}

function Metric({ label, value, hint, title }: { label: string; value: string; hint: string; title?: string }) {
  return <div title={title} className="rounded-lg border border-border bg-card p-3">
    <p className="text-[9px] text-muted">{label}</p><p className="mt-2 truncate text-sm font-bold text-primary">{value}</p><p className="mt-1 text-[9px] leading-4 text-secondary">{hint}</p>
  </div>;
}

export function WalletBehaviourAnalytics({ wallet, onOpenWallet }: { wallet: WalletIntelligenceRecord; onOpenWallet: (walletId: string) => void }) {
  const data = getWalletBehaviour(wallet);
  const maxFrequency = Math.max(1, ...data.dailyActivity.map((day) => day.count));
  const recentChange = data.hasPreviousPeriod ? data.recentPeriod.count - data.previousPeriod.count : null;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-background/35 p-4">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2"><Activity size={14} className="text-accent" /><h3 className="text-xs font-semibold text-primary">Behaviour analytics · synthetic sample</h3></div>
        <p className="mt-2 text-[10px] leading-5 text-secondary">Why this label appears: {wallet.risk} is preassigned on the synthetic wallet profile fixture, not calculated by this analytics view. Related sample context includes {data.flaggedTransactions} flagged-status transaction(s), {data.highRiskTransactions} high/critical-labelled transaction(s), and {data.linkedAlerts.length} directly linked alert(s). These counts are review context only; they do not prove fraud or automatically change the classification.</p>
      </div>
      <div className="flex items-center gap-2"><span className="text-[9px] text-muted">Illustrative label</span><RiskBadge risk={wallet.risk} /></div>
    </div>

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
      <Metric label="Incoming volume" value={formatBDT(data.incomingVolume)} hint={formatNumber(data.incoming.length) + " received records"} title="Sum of amounts where this wallet is the receiver in the local sample." />
      <Metric label="Outgoing volume" value={formatBDT(data.outgoingVolume)} hint={formatNumber(data.outgoing.length) + " sent records"} title="Sum of amounts where this wallet is the sender in the local sample." />
      <Metric label="Average transaction value" value={formatBDT(data.averageValue)} hint={formatNumber(data.records.length) + " wallet transactions"} title="Combined incoming and outgoing value divided by records involving this wallet." />
      <Metric label="Unique counterparties" value={formatNumber(data.counterpartyCount)} hint="Distinct connected entity IDs" title="Count of distinct counterparties across the sample." />
      <Metric label="Transactions per active day" value={data.records.length ? (data.records.length / Math.max(1, new Set(data.records.map((item) => item.time.slice(0, 10))).size)).toFixed(2) : "0.00"} hint="Average over days with activity" title="Transactions divided by the number of calendar dates with at least one sample transaction." />
    </div>

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
      <Panel title="Transaction frequency over time" description="Daily count over the 14 calendar days ending on the latest sample activity date. Hover a bar for the date and count.">
        {data.dailyActivity.some((day) => day.count > 0) ? <div className="flex h-44 items-end gap-1.5 border-b border-border pb-1" role="img" aria-label="Daily synthetic transaction frequency chart">
          {data.dailyActivity.map((day) => <div key={day.date} title={day.date + ": " + day.count + " transactions (in " + day.incoming + ", out " + day.outgoing + ")"} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className="mb-1 text-center text-[8px] text-secondary opacity-0 group-hover:opacity-100">{day.count || ""}</span>
            <div className="w-full rounded-t-sm bg-teal-400/70 transition-colors group-hover:bg-teal-300" style={{ height: day.count ? Math.max(5, day.count / maxFrequency * 82) + "%" : "0%" }} />
            <span className="mt-2 truncate text-center text-[7px] text-muted">{Number(day.label.split("/")[1]) % 3 === 0 || day.count ? day.label : ""}</span>
          </div>)}
        </div> : <p className="rounded-lg border border-dashed border-border p-6 text-center text-[10px] text-secondary">No transaction activity is available for this wallet in the synthetic sample.</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[9px] text-secondary"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-teal-400/70" /> Daily transaction count</span><span>Source: local synthetic transaction timestamps</span></div>
      </Panel>
      <Panel title="Flow and sample indicators" description="Counts and amounts come from the same wallet transaction records.">
        <div className="space-y-3">
          <div><div className="mb-1 flex justify-between text-[9px]"><span className="inline-flex items-center gap-1 text-secondary"><ArrowDownLeft size={11} className="text-teal-300" /> Incoming</span><span className="text-primary">{formatBDT(data.incomingVolume)}</span></div><div className="h-1.5 rounded-full bg-border"><div className="h-full rounded-full bg-teal-400" style={{ width: (data.incomingVolume + data.outgoingVolume ? data.incomingVolume / (data.incomingVolume + data.outgoingVolume) * 100 : 0) + "%" }} /></div></div>
          <div><div className="mb-1 flex justify-between text-[9px]"><span className="inline-flex items-center gap-1 text-secondary"><ArrowUpRight size={11} className="text-amber-300" /> Outgoing</span><span className="text-primary">{formatBDT(data.outgoingVolume)}</span></div><div className="h-1.5 rounded-full bg-border"><div className="h-full rounded-full bg-amber-400" style={{ width: (data.incomingVolume + data.outgoingVolume ? data.outgoingVolume / (data.incomingVolume + data.outgoingVolume) * 100 : 0) + "%" }} /></div></div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div title="Transactions with Flagged status in the sample." className="rounded-lg border border-border bg-card p-3"><p className="text-[9px] text-muted">Flagged status</p><p className="mt-1 text-sm font-semibold text-primary">{data.flaggedTransactions}</p></div>
            <div title="Transactions whose illustrative risk label is High or Critical." className="rounded-lg border border-border bg-card p-3"><p className="text-[9px] text-muted">High/critical-labelled</p><p className="mt-1 text-sm font-semibold text-primary">{data.highRiskTransactions}</p></div>
          </div>
        </div>
      </Panel>
    </div>

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Panel title="Repeated transaction relationships" description="Counterparties appearing in more than one transaction with this wallet. Repetition alone is not suspicious.">
        {data.repeatedRelationships.length ? <div className="space-y-2">{data.repeatedRelationships.map((relationship) => <div key={relationship.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
          <div><p className="font-mono text-[10px] text-primary">{relationship.id}</p><p className="mt-1 text-[9px] text-secondary">{relationship.count} shared transactions · {formatBDT(relationship.volume)} combined volume</p></div>
          {relationship.id.startsWith("WAL-") && <button type="button" onClick={() => onOpenWallet(relationship.id)} className="text-[9px] font-semibold text-accent hover:underline">Open wallet</button>}
        </div>)}</div> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-secondary">No counterparty appears more than once in this sample.</p>}
      </Panel>
      <Panel title="Rapid movement indicators" description="Rule: an outgoing transaction follows an incoming transaction to the same wallet within two hours. This timing rule is illustrative only.">
        {data.rapidMovements.length ? <div className="space-y-2">{data.rapidMovements.map((movement) => <article key={movement.outgoing.id} title="Matched to the nearest earlier incoming transaction within two hours." className="rounded-lg border border-amber-400/20 bg-amber-400/[0.04] p-3">
          <div className="flex items-center gap-2 text-amber-200"><Clock3 size={12} /><span className="text-[10px] font-medium">{movement.minutes} minutes between sample records</span></div>
          <p className="mt-2 font-mono text-[9px] text-secondary">{movement.incoming.id} in {formatBDT(movement.incoming.amount)} → {movement.outgoing.id} out {formatBDT(movement.outgoing.amount)}</p>
        </article>)}</div> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-secondary">No incoming-to-outgoing sequence within the illustrative two-hour rule was found.</p>}
      </Panel>
      <Panel title="Unusual activity periods" description="Simple burst rule: three or more wallet transactions within a two-hour window. These periods are surfaced for review, not treated as evidence.">
        {data.burstWindows.length ? <div className="space-y-2">{data.burstWindows.map((burst, index) => <article key={burst.start + "-" + index} className="rounded-lg border border-border bg-card p-3"><div className="flex items-center gap-2"><TrendingUp size={12} className="text-amber-300" /><p className="text-[10px] font-medium text-primary">{burst.records.length} transactions in a short window</p></div><p className="mt-1 text-[9px] text-secondary">{formatUserDate(new Date(burst.start), true)} – {formatUserDate(new Date(burst.end), true)}</p><p className="mt-1 text-[9px] text-muted">{burst.records.map((record) => record.id).join(" · ")}</p></article>)}</div> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-secondary">No two-hour window met the three-transaction display rule.</p>}
      </Panel>
      <Panel title="Historical activity comparison" description="Compares the seven calendar days through the latest sample activity date with the preceding seven days.">
        {data.hasPreviousPeriod ? <div className="grid grid-cols-2 gap-3">
          <Metric label="Most recent 7 days" value={data.recentPeriod.count + " transactions"} hint={formatBDT(data.recentPeriod.volume) + " combined volume"} />
          <Metric label="Prior 7 days" value={data.previousPeriod.count + " transactions"} hint={formatBDT(data.previousPeriod.volume) + " combined volume"} />
          <div className="col-span-2 rounded-lg border border-border bg-card p-3 text-[9px] text-secondary">{recentChange === 0 ? "Transaction count was unchanged between the two sample periods." : "Transaction count " + (recentChange !== null && recentChange > 0 ? "increased by " + recentChange : "decreased by " + Math.abs(recentChange ?? 0)) + " in the more recent sample period."} This is a small synthetic sample comparison, not a baseline or forecast.</div>
        </div> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] leading-5 text-secondary">There are not enough sample records in the preceding seven-day period to make a period-over-period comparison.</p>}
      </Panel>
    </div>

    <Panel title="Connected entities with elevated demo signals" description="Connections are listed when a related fixture has a High/Critical illustrative wallet label, a linked alert, or a High/Critical-labelled shared transaction.">
      {data.connectedSignals.length ? <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">{data.connectedSignals.map((entity) => <article key={entity.id} className="rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Network size={12} className="text-accent" /><span className="font-mono text-[10px] text-primary">{entity.id}</span>{entity.profile && <RiskBadge risk={entity.profile.risk} />}</div>{entity.profile && <button type="button" onClick={() => onOpenWallet(entity.id)} className="text-[9px] font-semibold text-accent hover:underline">Open profile</button>}</div>
        <ul className="mt-2 space-y-1">{entity.reasons.map((reason) => <li key={reason} className="flex items-start gap-1.5 text-[9px] leading-4 text-secondary"><CircleHelp size={10} className="mt-0.5 shrink-0 text-muted" />{reason}</li>)}</ul>
      </article>)}</div> : <p className="rounded-lg border border-dashed border-border p-4 text-center text-[10px] text-secondary">No connected entity met these illustrative display rules in the current sample.</p>}
    </Panel>
    <p className="text-[9px] leading-4 text-muted">All records and comparisons are synthetic. An unusual period, repeated relationship, elevated label, or alert is a review cue only and is not proof of fraud.</p>
  </div>;
}
