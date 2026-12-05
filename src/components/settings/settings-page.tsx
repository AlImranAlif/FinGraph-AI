"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Bell, Check, ChevronRight, CircleHelp, Cog, FileText, LockKeyhole, ShieldCheck, Users, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useUserPreferences } from "@/components/settings/user-preferences-provider";
import { defaultUserSettings } from "@/lib/preference-snapshot";
const team = [
  { name: "Demo Investigator", email: "investigator@example.demo", role: "Investigator", status: "Active" },
  { name: "Demo Analyst A", email: "analyst-a@example.demo", role: "Analyst", status: "Active" },
  { name: "Demo Reviewer B", email: "reviewer-b@example.demo", role: "Investigator", status: "Away" },
  { name: "Demo Admin C", email: "admin-c@example.demo", role: "Admin", status: "Active" },
];
const permissions = [
  ["View dashboards and reports", true, true, true],
  ["Review transactions and entities", true, true, true],
  ["Update case workflow", true, true, false],
  ["Manage team settings", true, false, false],
  ["Configure demo workspace", true, false, false],
];

function Section({ id, icon: Icon, title, description, children }: { id: string; icon: typeof UserRound; title: string; description: string; children: ReactNode }) {
  return <section id={id} className="scroll-mt-24 rounded-xl border border-border bg-secondary/35 p-4 sm:p-5"><div className="mb-4 flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-teal-400/15 bg-teal-400/[0.05] text-teal-300"><Icon size={16}/></span><div><h2 className="text-xs font-semibold text-primary">{title}</h2><p className="mt-1 text-[9px] leading-4 text-secondary">{description}</p></div></div>{children}</section>;
}

function ToggleRow({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-border bg-background/35 p-3"><span><span className="block text-[9px] font-medium text-primary">{title}</span><span className="mt-1 block text-[8px] text-secondary">{detail}</span></span><input type="checkbox" checked={value} onChange={(event)=>onChange(event.target.checked)} className="size-4 accent-teal-400"/></label>;
}

export function SettingsPage({ onOpenDashboard }: { onOpenDashboard?: (page: string) => void }) {
  const {settings,setSettings,ready}=useUserPreferences();
  const [savedAt,setSavedAt]=useState("");

  useEffect(()=>{
    if(!ready)return;
    setSavedAt(new Date().toLocaleTimeString());
  },[ready,settings]);

  const updateProfile=(key:keyof typeof settings.profile,value:string)=>setSettings((current)=>({...current,profile:{...current.profile,[key]:value}}));
  const updatePreference=(key:keyof typeof settings.preferences,value:string)=>setSettings((current)=>({...current,preferences:{...current.preferences,[key]:value}}));
  const updateNotification=(key:keyof typeof settings.notifications,value:boolean)=>setSettings((current)=>({...current,notifications:{...current.notifications,[key]:value}}));
  const reset=()=>{setSettings(defaultUserSettings);setSavedAt("Defaults restored");};

  return <main className="mx-auto max-w-[1450px] space-y-5 fg-page-padding">
    <PageHeader title="Settings" subtitle="Manage local FinGraph demo profile, preferences, and notification options." action={<span className="rounded-full border border-teal-400/20 bg-teal-400/[0.06] px-3 py-1.5 text-[9px] font-medium text-teal-200">Demo workspace</span>}/>
    <div className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.035] p-4"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-amber-200"/><p className="text-[10px] leading-5 text-secondary">These settings are stored locally in this browser for demonstration. Team roles and permissions are illustrative labels only. This module does not provide authentication, enforce access control, or contact a server.</p></div>
    <div className="grid gap-5 xl:grid-cols-[220px_minmax(0,1fr)]"><nav aria-label="Settings sections" className="h-fit rounded-xl border border-border bg-secondary/35 p-2 xl:sticky xl:top-20">{[["profile","My Profile"],["preferences","Preferences"],["notifications","Notifications"],["team","Team Members"],["roles","Role Management"],["about","About"]].map(([id,title])=><a key={id} href={`#settings-${id}`} className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[9px] text-secondary hover:bg-white/5 hover:text-primary">{title}<ChevronRight size={12}/></a>)}<button type="button" onClick={reset} className="mt-2 flex w-full items-center gap-2 rounded-lg border-t border-border px-3 py-3 text-left text-[8px] text-secondary hover:text-primary"><Cog size={12}/>Restore demo defaults</button></nav>
      <div className="space-y-4">
        <Section id="settings-profile" icon={UserRound} title="My Profile" description="Editable demo identity fields. These values do not identify an authenticated account."><div className="grid gap-3 sm:grid-cols-2"><Field label="Demo user name" value={settings.profile.name} onChange={(value)=>updateProfile("name",value)}/><label><span className="mb-1.5 block text-[9px] font-semibold text-muted">Role</span><select value={settings.profile.role} onChange={(event)=>updateProfile("role",event.target.value)} className="fg-select text-xs">{["Admin","Investigator","Analyst"].map((role)=><option key={role}>{role}</option>)}</select></label><Field label="Organization" value={settings.profile.organization} onChange={(value)=>updateProfile("organization",value)}/><Field label="Email display" value={settings.profile.email} onChange={(value)=>updateProfile("email",value)}/></div><p className="mt-3 text-[8px] text-muted">Profile edits are local demo preferences; no account settings are changed.</p></Section>

        <Section id="settings-preferences" icon={Cog} title="Preferences" description="Control display choices across this browser workspace."><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><SelectField label="Theme" value={settings.preferences.theme} choices={["Dark","Light","System"]} onChange={(value)=>updatePreference("theme",value)}/><SelectField label="Default landing page" value={settings.preferences.dashboard} choices={["Dashboard","Transactions","Network Explorer","Fraud Alerts","Reports & Analytics"]} onChange={(value)=>updatePreference("dashboard",value)}/><SelectField label="Date format" value={settings.preferences.dateFormat} choices={["YYYY-MM-DD","DD/MM/YYYY","MM/DD/YYYY"]} onChange={(value)=>updatePreference("dateFormat",value)}/><SelectField label="Currency display" value={settings.preferences.currency} choices={["BDT","USD","BDT and USD"]} onChange={(value)=>updatePreference("currency",value)}/><SelectField label="Table page size" value={settings.preferences.pageSize} choices={["10","25","50"]} onChange={(value)=>updatePreference("pageSize",value)}/></div><p className="mt-3 text-[8px] text-secondary">Theme, date format, currency display, and table size apply across supported modules. USD uses a fixed illustrative demo conversion of BDT 120 per USD and is not a live exchange rate.</p></Section>

        <Section id="settings-notifications" icon={Bell} title="Notifications" description="Toggle example notification preferences. No messages are sent externally."><div className="grid gap-2 sm:grid-cols-2"><ToggleRow title="Alert notifications" detail="Show demo alert updates in the workspace." value={settings.notifications.alerts} onChange={(value)=>updateNotification("alerts",value)}/><ToggleRow title="Investigation updates" detail="Show synthetic investigation activity changes." value={settings.notifications.investigations} onChange={(value)=>updateNotification("investigations",value)}/><ToggleRow title="Case assignments" detail="Show local demo case assignment updates." value={settings.notifications.assignments} onChange={(value)=>updateNotification("assignments",value)}/><ToggleRow title="Report updates" detail="Show simulated report-generation notices." value={settings.notifications.reports} onChange={(value)=>updateNotification("reports",value)}/></div></Section>

        <Section id="settings-team" icon={Users} title="Team Members" description="Synthetic workspace users and current illustrative availability."><div className="overflow-x-auto rounded-lg border border-border"><table className="fg-table min-w-[620px] text-left"><thead className="fg-table-header"><tr>{["Demo user","Email display","Role label","Team status"].map((heading)=><th key={heading} className="px-3 py-2 text-[8px] uppercase tracking-wide">{heading}</th>)}</tr></thead><tbody>{team.map((member)=><tr key={member.email} className="fg-table-row"><td className="px-3 py-2 text-[9px] font-medium text-primary">{member.name}</td><td className="px-3 py-2 text-[8px] text-secondary">{member.email}</td><td className="px-3 py-2"><span className="rounded-full border border-border px-2 py-1 text-[8px] text-teal-200">{member.role}</span></td><td className="px-3 py-2"><span className={`inline-flex items-center gap-1.5 text-[8px] ${member.status==="Active"?"text-teal-200":"text-amber-200"}`}><span className="size-1.5 rounded-full bg-current"/>{member.status}</span></td></tr>)}</tbody></table></div><p className="mt-2 text-[8px] text-muted">All team identities and statuses are fictional examples.</p></Section>

        <Section id="settings-roles" icon={LockKeyhole} title="Role Management" description="Illustrative permissions matrix for product planning. These labels do not grant or restrict access."><div className="overflow-x-auto rounded-lg border border-border"><table className="fg-table min-w-[650px] text-left"><thead className="fg-table-header"><tr><th className="px-3 py-2 text-[8px] uppercase tracking-wide">Example capability</th>{["Admin","Investigator","Analyst"].map((role)=><th key={role} className="px-3 py-2 text-center text-[8px] uppercase tracking-wide">{role}</th>)}</tr></thead><tbody>{permissions.map(([label,...values])=><tr key={String(label)} className="fg-table-row"><td className="px-3 py-2 text-[9px] text-secondary">{label}</td>{values.map((allowed,index)=><td key={index} className="px-3 py-2 text-center">{allowed?<Check size={13} className="mx-auto text-teal-300" aria-label="Illustrative allowed"/>:<span className="text-muted" aria-label="Illustrative not allowed">—</span>}</td>)}</tr>)}</tbody></table></div><p className="mt-2 text-[8px] text-amber-200">Illustration only · no real authorization checks are implemented.</p></Section>

        <Section id="settings-about" icon={CircleHelp} title="About" description="Product and environment information for this frontend demonstration."><div className="grid gap-3 sm:grid-cols-3"><Info label="Product" value="FinGraph AI"/><Info label="Version" value="0.8.0 · Demo"/><Info label="Environment" value="Synthetic frontend workspace"/></div><div className="mt-3 rounded-lg border border-border bg-background/35 p-3"><p className="flex items-center gap-2 text-[9px] font-semibold text-primary"><FileText size={12} className="text-teal-300"/>Demo disclaimer</p><p className="mt-1 text-[8px] leading-4 text-secondary">All sample records, identities, analytics, network links, and risk indicators are synthetic or illustrative. Unusual patterns do not establish wrongdoing. This interface is not a production financial monitoring service or an official legal or regulatory system.</p></div></Section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/35 p-3"><p aria-live="polite" className="text-[8px] text-secondary">{ready?(savedAt?`Saved locally · ${savedAt}`:"Changes save locally as you edit."):"Loading local preferences…"}</p><button type="button" onClick={()=>onOpenDashboard?.(settings.preferences.dashboard)} className="fg-button fg-button-secondary fg-button-sm">Open preferred dashboard<ChevronRight size={12}/></button></div>
      </div>
    </div>
  </main>;
}

function Field({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){return <label><span className="mb-1.5 block text-[9px] font-semibold text-muted">{label}</span><input value={value} onChange={(event)=>onChange(event.target.value)} className="fg-input text-xs"/></label>;}
function SelectField({label,value,choices,onChange}:{label:string;value:string;choices:string[];onChange:(value:string)=>void}){return <label><span className="mb-1.5 block text-[9px] font-semibold text-muted">{label}</span><select value={value} onChange={(event)=>onChange(event.target.value)} className="fg-select text-xs">{choices.map((choice)=><option key={choice}>{choice}</option>)}</select></label>;}
function Info({label,value}:{label:string;value:string}){return <div className="rounded-lg border border-border bg-background/35 p-3"><p className="text-[8px] font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-[9px] text-primary">{value}</p></div>;}
