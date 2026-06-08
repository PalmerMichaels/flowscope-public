# Process Discovery Lab

An original clean-room TypeScript demo for the `flowscope-public` scope. The app shows a process-discovery and automation-planning workspace using synthetic stakeholder interviews, workflow maps, automation candidates, ROI estimates, and mocked integration status.

## Clean-Room And Non-Regulated Disclaimer

This repository is a public-copy clean-room implementation. It does not include proprietary code, private assets, private customer data, confidential process details, real credentials, production integrations, access-control bypasses, or copied marketing copy. All names, workflows, interviews, integrations, and calculations are synthetic.

The app is a planning demonstration only. It is not a consulting deliverable, legal recommendation, financial recommendation, compliance recommendation, regulated decision system, or guarantee of business results. Human review is required for any real process, finance, security, compliance, employee, customer, or vendor-impacting decision.

## What It Demonstrates

- Synthetic stakeholder interview capture and friction tagging.
- Workflow maps with manual, approval, system, and handoff steps.
- Automation candidate scoring with deterministic prioritization logic.
- ROI estimates for monthly hours saved, mock operating cost, annual net savings, and payback.
- Mock integration panels for fake CRM, ERP, document, ticketing, and scheduling systems.
- Responsive browser UI built with vanilla TypeScript and CSS.

## Setup

Install dependencies:

```bash
npm install
```

Run the local app:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run tests:

```bash
npm run test
```

Run the full validation suite:

```bash
npm run validate
```

## Project Structure

- `PLAN.md` - clean-room scope, milestones, and validation plan.
- `src/data/seed.ts` - synthetic stakeholders, interviews, workflows, automation candidates, ROI scenarios, and mock integrations.
- `src/planner.ts` - deterministic workflow metrics, ROI estimation, prioritization, discovery summary, and integration lookup logic.
- `src/main.ts` - browser rendering and workflow selector behavior.
- `src/styles.css` - original responsive UI styling.
- `src/planner.test.ts` - validation coverage for metrics, ROI, prioritization, discovery summaries, and workflow maps.

## Mock Integration Boundary

Integration records are static mock descriptors only. The app does not perform network calls to SaaS tools, cloud systems, finance systems, calendars, ticket queues, or document stores. Mock endpoint paths such as `/mock/erp/invoices` are labels for demonstration and do not provision compute or access external services.
