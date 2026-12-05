# FinGraph AI

FinGraph AI is a Phase 1 frontend prototype for exploring suspicious transaction patterns and relationships in Bangladesh’s Mobile Financial Services (MFS) ecosystem. It brings transaction review, wallet intelligence, relationship graphs, alerts, and case workflows into one analyst workspace.

> **Prototype disclosure:** This repository contains a frontend prototype. All records and performance indicators are synthetic or illustrative. No live MFS data, backend, database, production AI/ML model, or fraud decision system is connected.

## Problem and solution

Financial investigators may need to connect activity across transactions, wallets, agents, merchants, alerts, and cases. FinGraph AI demonstrates how a unified graph-oriented workspace could help an analyst inspect those relationships, review possible patterns, and track an investigation. Its labels are review cues only; they do not establish fraud or wrongdoing.

## Key features

- Dashboard with synthetic activity summaries, chart filters, alert and case entry points, and a relationship graph.
- Transaction search, filtering, analytics, and record details.
- Wallet, agent, and merchant profiles with illustrative behavior summaries.
- Network Explorer with Cytoscape graph selection, relationship highlighting, filtering, zoom, fit, reset, and path inspection.
- Fraud alert review and local case-management workflows, including notes and linked records.
- Investigation workspace, detection-rule examples, and AI Intelligence views that present illustrative explanations and metrics.
- Reports, data-management, settings, notifications, audit-log, and team-role prototype screens.
- Responsive layouts and reduced-motion support for the graph interaction.

## Technology stack

- Next.js 16 App Router and React 19
- TypeScript 5 and Tailwind CSS 4
- Cytoscape.js and React Cytoscape.js
- Recharts, Framer Motion, Lucide React, Sonner
- React Hook Form, Zod, Zustand, TanStack Table, date-fns, clsx, and tailwind-merge
- ESLint 10 with `eslint-config-next`

## Architecture

```mermaid
flowchart TD
  A[Next.js App Router: src/app] --> B[Workspace shell and navigation]
  B --> C[Dashboard and feature modules]
  C --> D[Mock fixtures: src/data/mock]
  C --> E[Domain types and analytics: src/types and src/lib]
  C --> F[Cytoscape Network Explorer]
  D --> C
  E --> C
  G[Local browser preferences and workflow state] --> B
  G -. no server persistence .-> B
```

The application is a client-side prototype. Feature pages consume local fixture data and shared TypeScript helpers. Small workflow changes and preferences are held in browser state/storage; there is no service or database layer.

## Screenshots

No screenshots are currently checked into this repository. Add current desktop and mobile captures here before submission, for example under `docs/screenshots/`, with a short caption and alternative text for each image.

## Installation and development

Requirements: Node.js compatible with the installed Next.js 16 release and npm.

```bash
git clone https://github.com/AlImranAlif/FinGraph-AI.git
cd FinGraph-AI
npm install
npm run dev
```

Open the local URL printed by Next.js (normally `http://localhost:3000`). To create and serve a production build:

```bash
npm run lint
npm run build
npm run start
```

## Synthetic data and prototype limitations

- Fixture records in `src/data/mock/` are fictional demonstration data, not customer, institution, or transaction records.
- Risk labels, scores, thresholds, charts, detection examples, and AI-related metrics are illustrative UI values. They are not outputs from a trained model, validated fraud detector, or calibrated risk process.
- The prototype does not connect to MFS providers, ingest or export real data, authenticate users, enforce roles, or persist operational cases on a server.
- Local interactions demonstrate possible review workflows only. They must not be used to make financial, compliance, or law-enforcement decisions.
- Phase 1 deliberately excludes backend services, a database, real MFS integration, and actual AI/ML implementation.

## Team and contributions

Repository: [AlImranAlif/FinGraph-AI](https://github.com/AlImranAlif/FinGraph-AI). The repository owner is the project maintainer; additional team-member names and roles were not provided in the project materials, so they are not asserted here. Add the submission team’s names and responsibilities when confirmed.

To contribute, open an issue describing the change or submit a pull request with a concise summary. Keep Phase 1 changes within the frontend prototype scope, preserve clear synthetic-data disclosures, and include screenshots for visible UI changes. Run the lint and production build checks before proposing a change.

## AI and open-source tools

- **AI assistance:** OpenAI Codex was used for this final audit and README documentation work. This statement describes the work in this repository session; add any other AI tools used by the project team before submission.
- **Open-source tools:** The application uses the packages listed in `package.json`, including Next.js, React, TypeScript, Tailwind CSS, Cytoscape.js, Recharts, Framer Motion, Lucide React, React Hook Form, Zod, Zustand, TanStack Table, date-fns, clsx, and related utilities. Their licenses and notices remain governed by their respective projects and the lockfile.

## License

See [LICENSE](LICENSE).
