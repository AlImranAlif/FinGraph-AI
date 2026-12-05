# FinGraph AI

### Seeing the Fraud Network Behind Every Suspicious Transaction

**An explainable, graph-based financial intelligence prototype for exploring suspicious transaction patterns and connected-entity relationships in Bangladesh’s Mobile Financial Services (MFS) ecosystem.**

[Live Application](https://fingraph-ai-eight.vercel.app/) · [GitHub Repository](https://github.com/AlImranAlif/FinGraph-AI)

> **Prototype disclosure:** FinGraph AI is a frontend demonstration. All financial records are synthetic, and risk indicators, detection examples, and AI-related metrics are illustrative. No live MFS data, production backend, database, or trained AI/ML model is connected. Nothing in the interface establishes fraud or wrongdoing.

## Overview

Digital financial services have made money transfers faster and more accessible. Their interconnected nature can also make coordinated activity difficult to understand when investigators review transactions one at a time.

A transaction that seems ordinary on its own may be easier to interpret when viewed alongside related wallets, agents, merchants, and transaction flows. **FinGraph AI explores this network-level perspective** through a unified interface for reviewing synthetic activity, exploring entity relationships, and organizing illustrative investigations.

The prototype focuses on Bangladesh’s MFS context and demonstrates a possible analyst workflow. It does not make real-world fraud decisions.

## The problem

Transaction-level monitoring can focus on individual event characteristics while obscuring relationships across an ecosystem. Investigation concepts represented in this prototype include:

- Transfers through shared intermediaries.
- Rapid transfers followed by cash-out activity.
- Circular paths between connected wallets.
- Lower-value transfers grouped as a possible structuring pattern.
- Repeated relationships among wallets, agents, and merchants.
- Connected activity that appears unrelated when records are examined separately.

These are review concepts, not evidence that an account or transaction is fraudulent.

## Our approach

FinGraph AI organizes fictional financial entities and their relationships into an interactive workspace:

| Element | Representation |
| --- | --- |
| Wallets | Fictional accounts involved in sample transactions |
| Agents | Fictional intermediaries associated with sample activity |
| Merchants | Fictional businesses receiving or processing sample transactions |
| Transactions | Directed relationships between entities |
| Risk indicators | Illustrative labels and signals for human review |
| Investigations | Prototype workspaces for examining related entities, alerts, and cases |

The **Network Explorer** is the central graph-oriented feature. It supports entity selection, relationship exploration, filtering, and investigation-oriented navigation, so users can inspect sample activity beyond individual transaction records.

## Key capabilities

### Network-based investigation

- Interactive graph of wallets, agents, merchants, and transaction relationships.
- Entity selection and relationship exploration.
- Relationship filtering, highlighting, and path inspection.
- Navigation from graph entities to related intelligence views.

### Transaction and wallet intelligence

- Transaction search, filters, details, and analytics.
- Wallet profiles, illustrative risk information, and behavior summaries.
- Connected entity and related alert views.

### Investigation workflows

- Fraud alert review and local case-management workflows.
- Investigation workspaces with linked entities and evidence references.
- Agent and merchant intelligence, including relationship context.
- Detection-rule examples and an AI Intelligence Center presentation.

### Operational visibility

- Overview dashboard with activity summaries, chart filters, alerts, cases, and a relationship graph.
- Reports and analytics, data-management, settings, notifications, audit-log, and team-role views.
- Responsive layouts and reduced-motion support for graph interactions.

## Platform modules

FinGraph AI presents 12 grouped product modules. Some modules bring together related pages in the navigation.

| # | Module | Purpose |
| --- | --- | --- |
| 01 | Overview Dashboard | Summarize sample activity, review indicators, network context, and investigations. |
| 02 | Transaction Monitoring | Search, filter, and examine sample transaction records. |
| 03 | Wallet Intelligence | Review wallet profiles, behavior, and related entities. |
| 04 | Network Explorer | Explore relationships and sample transaction networks. |
| 05 | Fraud Alerts | Review and organize illustrative activity alerts. |
| 06 | Investigation Workspace | Examine related entities, relationships, and evidence references. |
| 07 | Case Management | Organize prototype investigation cases and their progress. |
| 08 | AI Intelligence Center | Present conceptual detection ideas and simulated metrics. |
| 09 | Agent & Merchant Intelligence | Explore agent and merchant profiles and their network relationships. |
| 10 | Reports & Analytics | Present analytical summaries and reporting views. |
| 11 | Data Management | Inspect local fixtures and prototype data workflows. |
| 12 | Settings & Audit Logs | Present workspace configuration and illustrative activity tracking. |

Notifications and team-role screens provide additional supporting views.

## Technology stack

| Technology | Purpose |
| --- | --- |
| Next.js 16 App Router | Application framework and routing |
| React 19 | Component-based user interface |
| TypeScript | Static typing |
| Tailwind CSS 4 | Styling and responsive layouts |
| Cytoscape.js | Interactive network graph visualization |
| Recharts | Charts and analytical visualizations |
| Zustand | Client-side state utilities |
| React Hook Form and Zod | Form handling and schema validation |
| Framer Motion | Interface animation |
| Lucide React | Icon system |
| Vercel | Deployment platform |

Other dependencies are listed in [package.json](package.json) and locked in `package-lock.json`.

## Application architecture

The current implementation is frontend-oriented and uses local fixtures and browser-side state.

```text
FinGraph AI
│
├── Presentation layer
│   ├── Workspace shell and overview dashboard
│   ├── Intelligence and investigation modules
│   └── Analytics, reports, and operational views
│
├── Visualization layer
│   ├── Cytoscape network graph
│   ├── Transaction and risk charts
│   └── Tables, filters, and risk indicators
│
├── Client-side interaction layer
│   ├── Navigation, selection, and filtering
│   └── Local prototype investigation workflows
│
└── Synthetic data layer
    ├── Wallet and transaction fixtures
    ├── Agent and merchant fixtures
    └── Alert, case, and network fixtures
```

Feature pages use shared domain types and helpers from `src/types/` and `src/lib/`, with sample records in `src/data/mock/`. There is no service or database layer.

## Detection concepts demonstrated

| Pattern | Description |
| --- | --- |
| Rapid transfers | Multiple sample transfers occurring within a short period. |
| Circular transfers | A possible loop through connected sample entities. |
| Structuring | A conceptual pattern involving multiple lower-value transactions. |
| Shared intermediaries | Multiple sample wallets connected through a common agent or entity. |
| Cash-out relationships | Transfer and withdrawal relationships presented for review. |
| Coordinated activity | Connected entities with related illustrative indicators. |

These concepts are represented with fixtures and simple prototype rules. There is no production detection engine or trained machine-learning model, and the displayed patterns are not findings.

## Screenshots

Screenshots are not currently checked into the repository. Add current desktop and mobile captures here, ideally under `docs/screenshots/`, with concise captions and alternative text.

## Getting started

### Prerequisites

- Node.js 20.9 or later, compatible with Next.js 16.
- npm.
- Git.

### Install and run

```bash
git clone https://github.com/AlImranAlif/FinGraph-AI.git
cd FinGraph-AI
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build and lint

```bash
npm run build
npm run start
npm run lint
```

## Deployment

The project is configured for Vercel deployment from its GitHub repository. The production application is linked above. A connected deployment typically installs dependencies, runs the Next.js production build, and publishes the resulting deployment when changes are pushed.

## Project scope and limitations

FinGraph AI is a **Phase 1 frontend prototype**:

- All wallet, transaction, agent, merchant, alert, and case records are synthetic.
- It does not connect to bKash, Nagad, Rocket, banks, or other real financial systems.
- It does not process customer or real financial information.
- There is no production backend, persistent financial database, or external data ingestion.
- Risk scores, thresholds, charts, detection examples, and AI-related figures are illustrative UI values. They are not measured model results or calibrated risk scores.
- The AI Intelligence Center does not run inference; no model has been trained, evaluated, or deployed for this prototype.
- The prototype is not intended for real-world fraud decisions or financial operations.

Phase 1 demonstrates the product concept, user experience, network-oriented investigation workflow, and potential system architecture. Backend services, databases, live MFS integrations, and actual AI/ML implementation are outside this phase.

## Future development

Potential future directions include secure backend services, authorized financial data integrations, graph-based relationship analysis, machine-learning-assisted anomaly detection, explainable risk review, real-time monitoring, role-based access controls, and privacy, security, and regulatory work. These are future goals, not completed capabilities.

## Social impact

FinGraph AI explores how graph-based financial intelligence could support clearer review of connected activity and more structured investigations in a digital financial ecosystem.

Related Sustainable Development Goal: [SDG 16 — Peace, Justice and Strong Institutions](https://sdgs.un.org/goals/goal16).

## Project information and team

| Item | Details |
| --- | --- |
| Project | FinGraph AI |
| Team | The Mskeeters |
| Competition | Aethermind 2026 |
| Track | Fintech — Microfinance & Financial Inclusion |
| Project type | Frontend prototype |
| Primary context | Bangladesh Mobile Financial Services |
| Deployment | Vercel |
| Repository | [AlImranAlif/FinGraph-AI](https://github.com/AlImranAlif/FinGraph-AI) |

**The Mskeeters** is a three-member interdisciplinary team working across software engineering, Python development, and AI/ML.

Contributions should be proposed through GitHub issues or pull requests with a clear summary. Keep prototype changes within the documented Phase 1 scope and retain the synthetic-data disclosures.

## AI and open-source tools

OpenAI Codex assisted with repository maintenance and this README update. The application uses open-source packages listed in `package.json`, including Next.js, React, Cytoscape.js, Recharts, Tailwind CSS, Zustand, React Hook Form, Zod, Framer Motion, and Lucide React. See each project’s license and notices for its terms.

## License

This project is licensed under the [MIT License](LICENSE).

## Acknowledgements

We acknowledge the open-source communities and maintainers behind Next.js, React, Cytoscape.js, Recharts, Tailwind CSS, and the wider JavaScript ecosystem.
