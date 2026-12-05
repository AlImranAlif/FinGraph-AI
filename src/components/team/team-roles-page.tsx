"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Pencil, ShieldCheck, UserPlus, Users, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useAccessibleDialog } from "@/lib/use-accessible-dialog";

type DemoRole = "Administrator" | "Investigator" | "Analyst";
type TeamMember = { id: string; name: string; email: string; role: DemoRole; status: "Active" | "Invited" | "Away"; description: string };
const roleDescriptions: Record<DemoRole, string> = {
  Administrator: "Illustrative workspace management role for reviewing demo settings, team labels, and reports.",
  Investigator: "Illustrative case review role for examining synthetic alerts, evidence, and investigation records.",
  Analyst: "Illustrative analysis role for exploring synthetic transactions, wallets, and network relationships.",
};
const permissionRows: [string, boolean, boolean, boolean][] = [
  ["View dashboards and reports", true, true, true],
  ["Review synthetic transactions and entities", true, true, true],
  ["Open and update demo investigations", true, true, false],
  ["Assign demo cases and alerts", true, true, false],
  ["Manage illustrative team settings", true, false, false],
  ["Export demo report data", true, true, true],
];
const seedMembers: TeamMember[] = [
  { id: "USR-DEMO-001", name: "Demo Administrator", email: "admin@example.demo", role: "Administrator", status: "Active", description: "Synthetic administrator profile used for the interface demonstration." },
  { id: "USR-DEMO-002", name: "Demo Investigator", email: "investigator@example.demo", role: "Investigator", status: "Active", description: "Synthetic investigator profile used for case review demonstrations." },
  { id: "USR-DEMO-003", name: "Demo Analyst", email: "analyst@example.demo", role: "Analyst", status: "Away", description: "Synthetic analyst profile used for data exploration demonstrations." },
];
const roles: DemoRole[] = ["Administrator", "Investigator", "Analyst"];

export function TeamRolesPage() {
  const [members, setMembers] = useState(seedMembers);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(seedMembers[1].id);
  const [dialog, setDialog] = useState<"invite" | "role" | null>(null);
  const teamDialogRef = useAccessibleDialog<HTMLElement>(Boolean(dialog), () => setDialog(null));
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<DemoRole>("Analyst");
  const [draftRole, setDraftRole] = useState<DemoRole>("Investigator");
  const [message, setMessage] = useState("");
  const filtered = useMemo(() => members.filter((member) => `${member.name} ${member.email} ${member.role} ${member.status}`.toLowerCase().includes(query.trim().toLowerCase())), [members, query]);
  const selected = members.find((member) => member.id === selectedId) ?? members[0];

  const inviteMockUser = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = inviteName.trim();
    const email = inviteEmail.trim();
    if (!name || !email) return;
    const member: TeamMember = { id: `USR-DEMO-${String(members.length + 1).padStart(3, "0")}`, name, email, role: inviteRole, status: "Invited", description: "Synthetic invited member added to temporary page state. No invitation was sent." };
    setMembers((items) => [...items, member]);
    setSelectedId(member.id);
    setInviteName("");
    setInviteEmail("");
    setDialog(null);
    setMessage("Synthetic demo member added to this page session. No invitation was sent.");
  };

  const openRoleEditor = () => {
    if (!selected) return;
    setDraftRole(selected.role);
    setDialog("role");
  };

  const saveMockRole = () => {
    if (!selected) return;
    setMembers((items) => items.map((item) => item.id === selected.id ? { ...item, role: draftRole } : item));
    setDialog(null);
    setMessage(`Illustrative role label updated to ${draftRole}. No access rules changed.`);
  };

  return (
    <main className="mx-auto max-w-[1450px] space-y-5 fg-page-padding">
      <PageHeader title="Team & Role Management" subtitle="Synthetic team directory and illustrative permission matrix." action={<button type="button" onClick={() => setDialog("invite")} className="fg-button fg-button-primary"><UserPlus size={14} />Invite demo user</button>} />
      <div role="note" className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.035] p-3"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-amber-200" /><p className="text-[10px] leading-5 text-secondary">Demonstration interface only. Invites and role edits change temporary frontend state. No user provisioning, authentication, authorization, or access control is implemented.</p></div>
      {message && <div role="status" className="rounded-lg border border-teal-400/20 bg-teal-400/[0.04] px-3 py-2 text-[10px] text-teal-100">{message}</div>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <section className="overflow-hidden rounded-xl border border-border bg-background/40">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xs font-semibold text-primary">Team members</h2><p className="mt-1 text-[9px] text-secondary">{members.length} fictional workspace identities</p></div><label><span className="sr-only">Search team members</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, role, email…" className="fg-input h-9 w-full px-3 text-[10px] sm:w-64" /></label></div>
          <div className="overflow-x-auto"><table className="fg-table min-w-[620px] text-left"><thead className="fg-table-header"><tr>{["User", "Role", "Team status", "User ID"].map((heading) => <th key={heading} className="px-3 py-3 text-[8px] font-semibold uppercase tracking-wide">{heading}</th>)}</tr></thead><tbody>{filtered.map((member) => <tr key={member.id} className={`fg-table-row ${member.id === selectedId ? "bg-teal-400/[0.04]" : ""}`}><td className="px-3 py-3"><button type="button" aria-pressed={member.id === selectedId} onClick={() => { setSelectedId(member.id); setMessage(""); }} className="text-left text-[10px] font-medium text-primary">{member.name}<span className="mt-1 block text-[9px] text-secondary">{member.email}</span></button></td><td className="px-3 py-3"><span className="rounded-full border border-border px-2 py-1 text-[8px] text-teal-200">{member.role}</span></td><td className="px-3 py-3"><span className="text-[9px] text-secondary">{member.status}</span></td><td className="px-3 py-3 font-mono text-[9px] text-muted">{member.id}</td></tr>)}</tbody></table>{!filtered.length && <p className="p-10 text-center text-xs text-secondary">No demo members match this search.</p>}</div>
        </section>
        <section className="rounded-xl border border-border bg-background/40 p-4">
          <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><span className="flex size-10 items-center justify-center rounded-xl border border-teal-400/15 bg-teal-400/[0.05] text-teal-300"><Users size={17} /></span><div><p className="text-[8px] font-bold uppercase tracking-wider text-muted">Selected demo profile</p><h2 className="mt-1 text-sm font-semibold text-primary">{selected?.name ?? "No member selected"}</h2></div></div>{selected && <button type="button" onClick={openRoleEditor} className="fg-button fg-button-secondary fg-button-sm"><Pencil size={11} />Edit role</button>}</div>
          {selected && <><dl className="mt-4 space-y-2 text-[9px]"><Info label="Demo user ID" value={selected.id} /><Info label="Email display" value={selected.email} /><Info label="Team status" value={selected.status} /><Info label="Role" value={selected.role} /></dl><div className="mt-3 rounded-lg border border-border bg-card/40 p-3"><h3 className="text-[9px] font-semibold text-primary">Role description</h3><p className="mt-1 text-[9px] leading-4 text-secondary">{roleDescriptions[selected.role]}</p></div><p className="mt-3 text-[8px] leading-4 text-muted">{selected.description}</p></>}
        </section>
      </div>
      <section className="overflow-hidden rounded-xl border border-border bg-background/40"><div className="border-b border-border p-4"><h2 className="text-xs font-semibold text-primary">Illustrative permissions matrix</h2><p className="mt-1 text-[9px] text-secondary">Planning labels only. These permissions are not enforced by the application.</p></div><div className="overflow-x-auto"><table className="fg-table min-w-[660px] text-left"><thead className="fg-table-header"><tr><th className="px-3 py-3 text-[8px] uppercase tracking-wide">Example capability</th>{roles.map((role) => <th key={role} className="px-3 py-3 text-center text-[8px] uppercase tracking-wide">{role}</th>)}</tr></thead><tbody>{permissionRows.map(([label, admin, investigator, analyst]) => <tr key={label} className="fg-table-row"><td className="px-3 py-3 text-[9px] text-secondary">{label}</td>{[admin, investigator, analyst].map((allowed, index) => <td key={index} className="px-3 py-3 text-center"><span aria-label={allowed ? "Illustrative allowed" : "Illustrative not allowed"} className={allowed ? "text-teal-300" : "text-muted"}>{allowed ? "✓" : "—"}</span></td>)}</tr>)}</tbody></table></div><div className="grid gap-2 border-t border-border p-3 sm:grid-cols-3">{roles.map((role) => <article key={role} className="rounded-lg border border-border bg-card/35 p-3"><h3 className="text-[9px] font-semibold text-primary">{role}</h3><p className="mt-1 text-[8px] leading-4 text-secondary">{roleDescriptions[role]}</p></article>)}</div></section>
      {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}><section ref={teamDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="team-dialog-title" className="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-2xl"><div className="flex items-start justify-between gap-3"><div><h2 id="team-dialog-title" className="text-sm font-semibold text-primary">{dialog === "invite" ? "Invite demo user" : "Edit illustrative role"}</h2><p className="mt-1 text-[9px] text-secondary">{dialog === "invite" ? "Create a temporary fictional team entry." : `Change role label for ${selected?.name ?? "demo member"}.`}</p></div><button type="button" onClick={() => setDialog(null)} aria-label="Close dialog" className="fg-icon-button"><X size={15} /></button></div>
        {dialog === "invite" ? <form onSubmit={inviteMockUser} className="mt-4 space-y-3"><Field label="Demo user name" value={inviteName} onChange={setInviteName} required /><Field label="Email display" value={inviteEmail} onChange={setInviteEmail} required type="email" /><label className="block"><span className="mb-1 block text-[9px] text-secondary">Illustrative role</span><select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as DemoRole)} className="fg-select">{roles.map((role) => <option key={role}>{role}</option>)}</select></label><p className="text-[8px] leading-4 text-muted">This only adds a mock row in the current page session. Nothing is sent and no account is created.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setDialog(null)} className="fg-button fg-button-secondary fg-button-sm">Cancel</button><button type="submit" className="fg-button fg-button-primary fg-button-sm">Add demo member</button></div></form> : <div className="mt-4 space-y-3"><label className="block"><span className="mb-1 block text-[9px] text-secondary">Illustrative role</span><select value={draftRole} onChange={(event) => setDraftRole(event.target.value as DemoRole)} className="fg-select">{roles.map((role) => <option key={role}>{role}</option>)}</select></label><p className="text-[8px] leading-4 text-muted">Changing this label does not grant or restrict access.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setDialog(null)} className="fg-button fg-button-secondary fg-button-sm">Cancel</button><button type="button" onClick={saveMockRole} className="fg-button fg-button-primary fg-button-sm">Save demo role</button></div></div>}
      </section></div>}
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) { return <div className="flex items-start justify-between gap-4 rounded-lg border border-border bg-card/35 p-2.5"><dt className="text-muted">{label}</dt><dd className="text-right text-primary">{value}</dd></div>; }
function Field({ label, value, onChange, required, type = "text" }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string }) { return <label className="block"><span className="mb-1 block text-[9px] text-secondary">{label}</span><input type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} className="fg-input text-xs" /></label>; }
