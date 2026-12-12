# Tasks

## 1. Schedule
- [x] 1.1 `gas/Code.gs`: replace `HOURS` with `SCHEDULE` (07:00, 13:30, 20:00); `installTriggers` uses `atHour(hour).nearMinute(minute)` and logs `HH:MM` times (`pad_` helper).

## 2. Docs
- [x] 2.1 Docs: `gas/README.md`, `README.md`, `docs/deployment.md`, `docs/architecture.md` name `SCHEDULE` and the new times.

## 3. Check
- [x] 3.1 `pnpm typecheck && pnpm build`
