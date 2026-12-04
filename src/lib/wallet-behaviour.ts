import { alerts } from "@/data/mock/dashboard";
import { transactions } from "@/data/mock/transactions";
import { walletIntelligenceRecords } from "@/data/mock/wallet-intelligence";
import type { TransactionRecord, WalletIntelligenceRecord } from "@/types/domain";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function timeOf(transaction: TransactionRecord) {
  return new Date(transaction.time.replace(" ", "T")).getTime();
}

export function getWalletBehaviour(wallet: WalletIntelligenceRecord) {
  const records = transactions.filter((record) => record.sender === wallet.id || record.receiver === wallet.id).sort((a, b) => timeOf(a) - timeOf(b));
  const incoming = records.filter((record) => record.receiver === wallet.id);
  const outgoing = records.filter((record) => record.sender === wallet.id);
  const counterparties = new Map<string, TransactionRecord[]>();
  for (const record of records) {
    const id = record.sender === wallet.id ? record.receiver : record.sender;
    counterparties.set(id, [...(counterparties.get(id) ?? []), record]);
  }
  const repeatedRelationships = [...counterparties.entries()]
    .filter(([, related]) => related.length > 1)
    .map(([id, related]) => ({ id, count: related.length, volume: related.reduce((sum, item) => sum + item.amount, 0) }))
    .sort((a, b) => b.count - a.count || b.volume - a.volume);
  const rapidMovements = outgoing.flatMap((outbound) => {
    const sentAt = timeOf(outbound);
    const prior = incoming.filter((inbound) => timeOf(inbound) <= sentAt && sentAt - timeOf(inbound) <= 2 * HOUR).sort((a, b) => timeOf(b) - timeOf(a))[0];
    return prior ? [{ incoming: prior, outgoing: outbound, minutes: Math.round((sentAt - timeOf(prior)) / 60_000) }] : [];
  });
  const burstWindows: { start: number; end: number; records: TransactionRecord[] }[] = [];
  for (const record of records) {
    const start = timeOf(record);
    const windowRecords = records.filter((item) => timeOf(item) >= start && timeOf(item) <= start + 2 * HOUR);
    if (windowRecords.length >= 3 && !burstWindows.some((window) => window.records.some((item) => windowRecords.includes(item)))) {
      burstWindows.push({ start, end: timeOf(windowRecords[windowRecords.length - 1]), records: windowRecords });
    }
  }
  const latestTime = records.length ? timeOf(records[records.length - 1]) : null;
  const latestDate = latestTime === null ? null : new Date(latestTime);
  if (latestDate) latestDate.setHours(0, 0, 0, 0);
  const period = (from: number, to: number) => {
    const periodRecords = records.filter((record) => timeOf(record) >= from && timeOf(record) < to);
    return { count: periodRecords.length, volume: periodRecords.reduce((sum, record) => sum + record.amount, 0) };
  };
  const recentPeriod = latestDate ? period(latestDate.getTime() - 6 * DAY, latestDate.getTime() + DAY) : { count: 0, volume: 0 };
  const previousPeriod = latestDate ? period(latestDate.getTime() - 13 * DAY, latestDate.getTime() - 6 * DAY) : { count: 0, volume: 0 };
  const dailyActivity = latestDate ? Array.from({ length: 14 }, (_, index) => {
    const day = new Date(latestDate.getTime() - (13 - index) * DAY);
    const key = day.getFullYear() + "-" + String(day.getMonth() + 1).padStart(2, "0") + "-" + String(day.getDate()).padStart(2, "0");
    const dayRecords = records.filter((item) => item.time.slice(0, 10) === key);
    return { date: key, label: (day.getMonth() + 1) + "/" + day.getDate(), count: dayRecords.length, incoming: dayRecords.filter((item) => item.receiver === wallet.id).length, outgoing: dayRecords.filter((item) => item.sender === wallet.id).length };
  }) : [];
  const connectedSignals = [...counterparties.entries()].flatMap(([id, related]) => {
    const profile = walletIntelligenceRecords.find((item) => item.id === id);
    const linkedAlerts = alerts.filter((alert) => alert.wallet === id);
    const elevatedTransactions = related.filter((item) => item.risk === "High" || item.risk === "Critical");
    const reasons = [
      profile && (profile.risk === "High" || profile.risk === "Critical") ? profile.risk + " illustrative wallet classification" : "",
      linkedAlerts.length ? linkedAlerts.length + " linked synthetic alert" + (linkedAlerts.length > 1 ? "s" : "") : "",
      elevatedTransactions.length ? elevatedTransactions.length + " high/critical-labelled shared transaction" + (elevatedTransactions.length > 1 ? "s" : "") : "",
    ].filter(Boolean);
    return reasons.length ? [{ id, profile, reasons }] : [];
  });
  const highRiskTransactions = records.filter((item) => item.risk === "High" || item.risk === "Critical").length;
  const linkedAlerts = alerts.filter((alert) => alert.wallet === wallet.id);
  const incomingVolume = incoming.reduce((sum, item) => sum + item.amount, 0);
  const outgoingVolume = outgoing.reduce((sum, item) => sum + item.amount, 0);
  return {
    records, incoming, outgoing, incomingVolume, outgoingVolume,
    averageValue: records.length ? (incomingVolume + outgoingVolume) / records.length : 0,
    repeatedRelationships, rapidMovements, burstWindows, dailyActivity,
    recentPeriod, previousPeriod, hasPreviousPeriod: previousPeriod.count > 0,
    connectedSignals, highRiskTransactions, flaggedTransactions: records.filter((item) => item.status === "Flagged").length,
    linkedAlerts, counterpartyCount: counterparties.size,
  };
}
