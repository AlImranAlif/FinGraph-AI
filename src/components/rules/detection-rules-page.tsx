"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, CircleHelp, Filter, ListFilter, Search, ShieldAlert, ToggleLeft, ToggleRight, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { RiskBadge } from "@/components/ui/risk-badge";
import { detectionRules, type DetectionRuleDefinition } from "@/data/rules/detection-rules";
import { useAccessibleDialog } from "@/lib/use-accessible-dialog";

const STORAGE_KEY = "fingraph-detection-rules-demo-v1";
const categories = [...new Set(detectionRules.map((rule) => rule.category))];
const severities = [...new Set(detectionRules.map((rule) => rule.severity))];

export function DetectionRulesPage() {
  const [enabledById, setEnabledById] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [severityFilter, setSeverityFilter] = useState("All severities");
  const [stateFilter, setStateFilter] = useState("All states");
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const ruleDialogRef = useAccessibleDialog<HTMLElement>(Boolean(selectedRuleId), () => setSelectedRuleId(null));

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, boolean>;
        setEnabledById(Object.fromEntries(Object.entries(parsed).filter(([id, value]) => detectionRules.some((rule) => rule.id === id) && typeof value === "boolean")));
      }
    } catch { localStorage.removeItem(STORAGE_KEY); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(enabledById));
  }, [enabledById, ready]);

  const enabled = (rule: DetectionRuleDefinition) => enabledById[rule.id] ?? rule.initialEnabled;
  const filteredRules = useMemo(() => {
    const text = query.trim().toLowerCase();
    return detectionRules.filter((rule) => {
      const haystack = [rule.id, rule.key, rule.name, rule.description, rule.category, rule.exampleEvent.summary, ...rule.conditions.map((condition) => condition.description)].join(" ").toLowerCase();
      return (!text || haystack.includes(text)) && (categoryFilter === "All categories" || rule.category === categoryFilter) && (severityFilter === "All severities" || rule.severity === severityFilter) && (stateFilter === "All states" || (stateFilter === "Enabled" ? enabled(rule) : !enabled(rule)));
    });
  }, [query, categoryFilter, severityFilter, stateFilter, enabledById]);
  const selectedRule = detectionRules.find((rule) => rule.id === selectedRuleId);
  const enabledCount = detectionRules.filter(enabled).length;

  const toggleRule = (rule: DetectionRuleDefinition) => setEnabledById((current) => ({ ...current, [rule.id]: !(current[rule.id] ?? rule.initialEnabled) }));

  return <main className="mx-auto max-w-[1600px] space-y-5 fg-page-padding">
    <PageHeader title="Detection Rules Explorer" subtitle="Browse declarative examples and manage local demo switch states." action={<span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1 text-[8px] font-medium text-amber-200"><CircleHelp size={11}/>Frontend demo only</span>}/>
    <div className="flex items-start gap-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] p-4"><span className="mt-0.5 text-sky-300"><ShieldAlert size={16}/></span><div><p className="text-[11px] font-semibold text-primary">These switches do not configure a detection engine</p><p className="mt-1 text-[10px] leading-5 text-secondary">Rules below are declarative examples for product design and future implementation. Enabled states are saved only in this browser as demo preferences. No live rules are evaluated or deployed.</p></div></div>
    <div className="grid gap-3 sm:grid-cols-3"><div className="fg-card p-4"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Rule definitions</p><p className="mt-1 text-xl font-semibold text-primary">{detectionRules.length}</p><p className="mt-1 text-[8px] text-secondary">Reusable declarative catalog</p></div><div className="fg-card p-4"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Demo enabled</p><p className="mt-1 text-xl font-semibold text-teal-300">{enabledCount}</p><p className="mt-1 text-[8px] text-secondary">Local UI state only</p></div><div className="fg-card p-4"><p className="text-[9px] font-bold uppercase tracking-wider text-muted">Engine connections</p><p className="mt-1 text-xl font-semibold text-primary">None</p><p className="mt-1 text-[8px] text-secondary">No backend configured</p></div></div>

    <section className="fg-card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><div className="flex items-center gap-2"><ListFilter size={15} className="text-teal-300"/><h2 className="text-sm font-semibold text-primary">Example rules</h2></div><p className="mt-1 text-[9px] text-secondary">Showing {filteredRules.length} of {detectionRules.length} definitions</p></div><label className="relative block w-full sm:max-w-xs"><span className="sr-only">Search rules</span><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search rules and conditions…" className="fg-input h-9 w-full pl-9 pr-3 text-[10px]"/></label></div>
      <div className="grid gap-2 border-b border-border bg-background/20 p-3 sm:grid-cols-2 xl:grid-cols-4"><label><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="fg-input h-9 w-full px-2 text-[10px]"><option>All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label><span className="sr-only">Filter by severity</span><select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)} className="fg-input h-9 w-full px-2 text-[10px]"><option>All severities</option>{severities.map((severity) => <option key={severity}>{severity}</option>)}</select></label><label><span className="sr-only">Filter by enabled state</span><select value={stateFilter} onChange={(event) => setStateFilter(event.target.value)} className="fg-input h-9 w-full px-2 text-[10px]"><option>All states</option><option>Enabled</option><option>Disabled</option></select></label><p className="flex items-center gap-2 px-2 text-[8px] leading-4 text-muted"><Filter size={12}/>Search covers names, categories, descriptions, and condition language.</p></div>

      <div className="divide-y divide-border">{filteredRules.map((rule) => <article key={rule.id} className="grid gap-3 p-4 transition hover:bg-white/[0.02] lg:grid-cols-[1fr_auto] lg:items-center"><button onClick={() => setSelectedRuleId(rule.id)} className="min-w-0 text-left"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[9px] font-semibold text-teal-300">{rule.id}</span><span className="rounded border border-border px-2 py-0.5 text-[8px] text-secondary">{rule.category}</span><RiskBadge risk={rule.severity}/></div><h3 className="mt-2 text-xs font-semibold text-primary">{rule.name}</h3><p className="mt-1 max-w-4xl text-[9px] leading-4 text-secondary">{rule.description}</p><p className="mt-2 text-[8px] text-muted">Conditions: {rule.conditions.map((condition) => condition.description).join(" · ")}</p></button><div className="flex items-center justify-between gap-4 lg:justify-end"><button onClick={() => setSelectedRuleId(rule.id)} className="flex items-center gap-1 text-[9px] font-medium text-teal-300 hover:text-teal-200">Rule details <ChevronRight size={12}/></button><button type="button" role="switch" aria-checked={enabled(rule)} aria-label={`${enabled(rule) ? "Disable" : "Enable"} demo state for ${rule.name}`} onClick={() => toggleRule(rule)} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[9px] font-medium transition ${enabled(rule) ? "border-teal-400/25 bg-teal-400/[0.06] text-teal-200" : "border-border bg-background/35 text-secondary"}`}><span>{enabled(rule) ? "Demo enabled" : "Demo disabled"}</span>{enabled(rule) ? <ToggleRight size={17}/> : <ToggleLeft size={17}/>}</button></div></article>)}{filteredRules.length === 0 && <p className="p-10 text-center text-xs text-secondary">No example rules match the selected search and filters.</p>}</div>
    </section>
    <p className="text-center text-[8px] text-muted">Rule definitions are stored as a reusable frontend catalog. Local toggles are not instructions to or configuration of a production rule engine.</p>

    {selectedRule && <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedRuleId(null); }}><aside ref={ruleDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rule-drawer-title" className="ml-auto flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card shadow-2xl"><header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-card/95 p-4 backdrop-blur"><div><p className="font-mono text-[9px] font-semibold text-teal-300">{selectedRule.id} · {selectedRule.key}</p><h2 id="rule-drawer-title" className="mt-1 text-base font-semibold text-primary">{selectedRule.name}</h2><p className="mt-1 text-[9px] text-secondary">{selectedRule.category}</p></div><button onClick={() => setSelectedRuleId(null)} aria-label="Close rule details" className="fg-icon-button"><X size={16}/></button></header><div className="space-y-4 p-4 sm:p-5"><section className="fg-card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="text-[9px] text-secondary">Demo severity</span><RiskBadge risk={selectedRule.severity}/></div><button type="button" role="switch" aria-checked={enabled(selectedRule)} onClick={() => toggleRule(selectedRule)} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[9px] font-medium ${enabled(selectedRule) ? "border-teal-400/25 bg-teal-400/[0.06] text-teal-200" : "border-border text-secondary"}`}>{enabled(selectedRule) ? <><Check size={12}/>Demo enabled</> : <><ToggleLeft size={15}/>Demo disabled</>}</button></div><p className="mt-3 text-[10px] leading-5 text-secondary">{selectedRule.description}</p></section>
        <section><h3 className="text-[10px] font-semibold text-primary">Conditions in human-readable language</h3><ol className="mt-2 space-y-2">{selectedRule.conditions.map((condition, index) => <li key={`${condition.field}-${index}`} className="flex gap-3 rounded-lg border border-border bg-background/30 p-3"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-700 text-[8px] text-primary">{index+1}</span><div><p className="text-[9px] leading-4 text-primary">{condition.description}</p><p className="mt-1 font-mono text-[8px] text-muted">{condition.field} · {condition.operator} · {condition.value}</p></div></li>)}</ol></section>
        <section className="rounded-xl border border-border bg-background/30 p-4"><h3 className="text-[10px] font-semibold text-primary">Example synthetic event</h3><p className="mt-2 text-[9px] leading-5 text-secondary">{selectedRule.exampleEvent.summary}</p><div className="mt-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-muted">Example transaction references</p><div className="mt-1 flex flex-wrap gap-1.5">{selectedRule.exampleEvent.transactionIds.map((id) => <span key={id} className="rounded border border-border px-2 py-1 font-mono text-[8px] text-teal-200">{id}</span>)}</div></div><div className="mt-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-muted">Wallet IDs</p><div className="mt-1 flex flex-wrap gap-1.5">{selectedRule.exampleEvent.walletIds.map((id) => <span key={id} className="rounded border border-border px-2 py-1 font-mono text-[8px] text-secondary">{id}</span>)}</div></div>{selectedRule.exampleEvent.intermediaryIds && <div className="mt-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-muted">Intermediary IDs</p><p className="mt-1 font-mono text-[9px] text-secondary">{selectedRule.exampleEvent.intermediaryIds.join(", ")}</p></div>}</section>
        <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-border p-3"><p className="text-[8px] uppercase tracking-wide text-muted">Related alert category</p><p className="mt-1 text-[9px] font-medium text-primary">{selectedRule.category}</p></div><div className="rounded-xl border border-border p-3"><p className="text-[8px] uppercase tracking-wide text-muted">Rule ID</p><p className="mt-1 font-mono text-[9px] font-medium text-primary">{selectedRule.id}</p></div></section>
        <div className="rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3"><p className="text-[9px] font-semibold text-amber-100">Demo-only state</p><p className="mt-1 text-[8px] leading-4 text-amber-100/70">Changing this switch only saves a browser-local presentation state. It does not enable, disable, or deploy a detection rule in any engine.</p></div>
      </div></aside></div>}
  </main>;
}
