# Proposal

## Why

The Apps Script pushes at whole hours 11, 14 and 17. The user wants pushes at 07:00, 13:30 and 20:00 Vietnam time. 13:30 is not a whole hour, so the schedule needs a minute.

## What Changes

- `gas/Code.gs`: `HOURS` becomes `SCHEDULE`, a list of `{ hour, minute }` (07:00, 13:30, 20:00); `installTriggers` creates each trigger with `atHour(hour).nearMinute(minute)`. Apps Script fires a trigger within about 15 minutes after its minute.
- The Worker's 08:00 cron is unchanged.
- Docs and READMEs name `SCHEDULE` and the new times.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gas-scheduler`: the "Scheduled push" requirement (the triggers' times).

## Impact

- `gas/Code.gs`, `gas/README.md`, `README.md`, `docs/deployment.md`, `docs/architecture.md`.
- The live Apps Script keeps its old triggers until `pnpm gas:push` and `installTriggers` are run.
