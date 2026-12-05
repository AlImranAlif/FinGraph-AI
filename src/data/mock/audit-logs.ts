export type DemoAuditEvent = {
  id: string;
  user: string;
  action: string;
  module: string;
  relatedEntity: string;
  timestamp: string;
  category: "Review" | "Assignment" | "Investigation" | "Evidence" | "Reporting" | "Settings";
  details: string;
};

export const demoAuditEvents: DemoAuditEvent[] = [
  { id: "AUD-2026-0048", user: "Demo Investigator", action: "Evidence note added", module: "Investigation Workspace", relatedEntity: "CASE-031 · WAL-1024", timestamp: "2026-12-05T14:22:00", category: "Evidence", details: "A synthetic evidence reference and investigator note were added to the local demo case." },
  { id: "AUD-2026-0047", user: "Demo Analyst A", action: "Report preview generated", module: "Reports & Analytics", relatedEntity: "Monthly Intelligence Report", timestamp: "2026-12-05T13:48:00", category: "Reporting", details: "A print preview was generated from illustrative transaction and alert fixtures." },
  { id: "AUD-2026-0046", user: "Demo Investigator", action: "Case priority changed", module: "Case Management", relatedEntity: "CASE-032", timestamp: "2026-12-05T12:16:00", category: "Assignment", details: "The illustrative priority label was changed to High for workflow demonstration." },
  { id: "AUD-2026-0045", user: "Demo Reviewer B", action: "Investigation created", module: "Investigation Workspace", relatedEntity: "CASE-031 · ALT-2048", timestamp: "2026-12-05T11:03:00", category: "Investigation", details: "A local investigation workspace was opened from a synthetic alert fixture." },
  { id: "AUD-2026-0044", user: "Demo Admin C", action: "Alert assigned", module: "Fraud Alerts", relatedEntity: "ALT-2048", timestamp: "2026-12-05T10:32:00", category: "Assignment", details: "The alert was assigned to a fictional investigator in the demo workflow." },
  { id: "AUD-2026-0043", user: "Demo Analyst A", action: "Wallet profile viewed", module: "Wallet Intelligence", relatedEntity: "WAL-1024", timestamp: "2026-12-05T09:56:00", category: "Review", details: "A synthetic wallet profile was opened for review." },
  { id: "AUD-2026-0042", user: "Demo Investigator", action: "Transaction inspected", module: "Transactions", relatedEntity: "TXN-88041", timestamp: "2026-12-05T09:14:00", category: "Review", details: "A synthetic transaction detail panel was opened." },
  { id: "AUD-2026-0041", user: "Demo Admin C", action: "Settings updated", module: "Settings", relatedEntity: "User preferences", timestamp: "2026-12-04T16:42:00", category: "Settings", details: "A local display preference was changed in this browser demo." },
  { id: "AUD-2026-0040", user: "Demo Investigator", action: "Report preview generated", module: "Reports & Analytics", relatedEntity: "Wallet Risk Assessment", timestamp: "2026-12-04T15:20:00", category: "Reporting", details: "A report preview used synthetic wallet records and illustrative labels." },
  { id: "AUD-2026-0039", user: "Demo Analyst A", action: "Evidence note added", module: "Investigation Workspace", relatedEntity: "CASE-030 · WAL-1018", timestamp: "2026-12-04T12:05:00", category: "Evidence", details: "An illustrative note was added to a synthetic case record." },
  { id: "AUD-2026-0038", user: "Demo Reviewer B", action: "Alert assigned", module: "Fraud Alerts", relatedEntity: "ALT-2031", timestamp: "2026-12-03T17:31:00", category: "Assignment", details: "A synthetic alert assignment was updated locally." },
  { id: "AUD-2026-0037", user: "Demo Investigator", action: "Transaction inspected", module: "Transactions", relatedEntity: "TXN-87922", timestamp: "2026-12-03T10:45:00", category: "Review", details: "A synthetic transaction was inspected in the demo interface." },
  { id: "AUD-2026-0036", user: "Demo Admin C", action: "Settings updated", module: "Settings", relatedEntity: "Notification preferences", timestamp: "2026-12-02T14:12:00", category: "Settings", details: "A notification display preference was changed for this browser session." },
];
