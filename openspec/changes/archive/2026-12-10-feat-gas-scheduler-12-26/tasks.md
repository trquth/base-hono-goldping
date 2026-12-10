# Tasks

## 1. Apps Script

- [x] 1.1 `gas/appsscript.json`: time zone `Asia/Ho_Chi_Minh`, V8, scopes `script.external_request` and `script.scriptapp`
- [x] 1.2 `gas/Code.gs`: `pushPrices` (POST `/notify` `{"target":"chat"}`), `installTriggers` (`HOURS`), `removeTriggers`, `checkSetup`; `API_KEY` and `WORKER_URL` from Script Properties
- [x] 1.3 `gas/README.md`: setup, schedule, failures

## 2. Docs and checks

- [x] 2.1 Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `docs/openspec.md`, `CLAUDE.md`
- [x] 2.2 `node --check` on `Code.gs`; `pnpm typecheck && pnpm build`
