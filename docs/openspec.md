# OpenSpec

Features live in `openspec/`: one change and one spec per capability (`openspec/changes/<change>/specs/<capability>/spec.md`). Archived capabilities live in `openspec/specs/<capability>/spec.md`. Flow: propose (`/openspec-propose`), user confirms, apply, user reviews, archive. One change at a time; after a change is applied, stop for review before the next, unless the user asked to apply several.

## Spec naming

A **change** is named `<type>-<capability>-<MM-YY>`: the kind of work, the capability it touches, and the month and year it was opened.

- **Type** (one of): `feat` (new capability or route), `fix`, `refactor`, `perf`, `docs`, `test`, `chore`.
- **Capability**: lower-case kebab-case, ASCII, a stable noun phrase with no type and no date: `prices-route`, `gold-price-providers`, `api-auth`. It outlives the change.
- **Date**: `MM-YY` of the month the change was opened (`12-26` = December 2026). It never changes.
- **Examples**: `feat-prices-route-12-26`, `fix-gold-price-providers-12-26`, `chore-deploy-workflow-12-26`.
- **Not allowed**: version suffixes (`-v2`), phase words, the word `spec`, spaces or capitals.
- A change that only alters requirements of an archived capability names that capability and writes `## MODIFIED Requirements` (each MODIFIED block restates the whole requirement and keeps every scenario name the main spec has). The capability must be archived first.
- **One concern per change**: if the name needs "and", split it.
- A docs or tooling change with no behaviour sets `skip_specs: true` in its `.openspec.yaml`.

## Spec format

- `proposal.md`: `# Proposal` / `## Why` / `## What Changes` / `## Capabilities` (`### New Capabilities`, `### Modified Capabilities`) / `## Impact`.
- `spec.md`: `# Spec Delta` / `## Purpose` / `## ADDED|MODIFIED Requirements` / `### Requirement: <name>` starting "The system SHALL..." / `#### Scenario: <name>` with `- **WHEN**`, `- **THEN**`, `- **AND**`.
- Scenarios name the HTTP method and path, the status and the `ErrorCode`, and quote user-visible messages exactly.
- `tasks.md`: `# Tasks` / `## 1. <group>` / `- [ ] 1.1 ...`, naming the file, function and tests. The last tasks are always "Docs: ..." and "`pnpm typecheck && pnpm build`".
- Check with `openspec validate --all --strict`.

## Capabilities

The archived specs in `openspec/specs/` describe the app as it is:

| Capability | Covers |
|---|---|
| `api-auth` | Bearer `API_KEY` and the Telegram webhook secret |
| `health-route` | `GET /`, `GET /health` |
| `gold-price-providers` | Mi Hong, SJC, PNJ and DOJI sources, mapped to one `GoldPrices` shape |
| `prices-route` | `GET /prices`, `GET /prices/{provider}` |
| `price-broadcast` | The Telegram message, the menu and its buttons, broadcast rules |
| `notify-route` | `POST /notify` |
| `telegram-webhook` | `POST /telegram/webhook`, `/telegram/set-webhook`, `GET /telegram/webhook-info` |
| `daily-schedule` | The cron broadcast |
| `api-docs` | `/docs`, `/docs-json` |
| `app-icon` | `/favicon.svg`, `/favicon.ico` |
| `deploy-workflow` | `.github/workflows/deploy.yml` and the Worker secrets it uploads |
| `response-envelope` | The success and failure JSON shapes, error codes, 404, malformed JSON and unexpected errors |
| `http-client` | `httpRequest`: timeout, JSON, form and text bodies, failures that keep no URL |
| `telegram-client` | The Bot API calls in `lib/telegram.ts`, `TELEGRAM_ERROR`, `escapeHtml` |
| `buzz-client` | Sending messages through buzz's `POST /notify/telegram/messages` (`lib/buzz.ts`) |
| `release-script` | `pnpm release` (`scripts/release.sh`) |
| `manage-menu` | `pnpm manage` (`scripts/manage.sh`) |
| `api-key-generator` | `pnpm generate:key` |
| `webhook-script` | `pnpm webhook` (`scripts/set-webhook.sh`) |
| `gas-scheduler` | The Google Apps Script in `gas/` that calls `POST /notify` on a schedule |
| `gas-deploy` | `pnpm gas:push` and `.github/workflows/gas.yml`: pushes `gas/` to Apps Script with clasp, with the project version |
