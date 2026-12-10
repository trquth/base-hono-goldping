# Proposal

## Why

The Worker pushes the prices once a day (cron 08:00 Vietnam time). The user wants more pushes during the day, scheduled from Google Apps Script, which calls the Worker's API.

## What Changes

- New folder `gas/` with a Google Apps Script project: `Code.gs`, `appsscript.json`, `README.md`.
- `pushPrices` calls POST `/notify` with `{"target":"chat"}` and the bearer `API_KEY`; daily time triggers at `HOURS = [11, 14, 17]` (Vietnam time) call it. 08:00 stays with the Worker's cron.
- `installTriggers` (replaces the project's `pushPrices` triggers, no duplicates), `removeTriggers`, and `checkSetup` (GET `/health` and `/prices`, sends nothing to Telegram).
- `API_KEY` and `WORKER_URL` live in Script Properties, never in the code or the logs. A failed push logs the status and error code with a hint, then throws so Apps Script emails the owner.
- No Worker change.

## Capabilities

### New Capabilities

- `gas-scheduler`: the Apps Script scheduler in `gas/`.

### Modified Capabilities

None.

## Impact

- New: `gas/Code.gs`, `gas/appsscript.json`, `gas/README.md`.
- Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `docs/openspec.md`, `CLAUDE.md`.
- `gas/` is outside `src` and `test`: typecheck, tests and the Worker build ignore it.
