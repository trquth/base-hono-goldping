# Tasks

## 1. Workflow

- [x] 1.1 `.github/workflows/gas.yml`: started only by hand on `main` (`workflow_dispatch`), version stamp into `Code.gs`, secrets check, owner-only credentials from `CLASPRC_JSON`, `gas/.clasp.json` from `GAS_SCRIPT_ID`, pinned `clasp push --force`, credentials removed with `if: always()`
- [x] 1.2 `gas/.claspignore` (only `Code.gs` and `appsscript.json`); `gas/.clasp.json` in `.gitignore`
- [x] 1.3 `test/workflow/gas.spec.ts`
- [x] 1.4 `scripts/push-gas.sh` (`pnpm gas:push [--watch]`, `gh workflow run gas.yml --ref main`), `gas` action in `scripts/manage.sh`
- [x] 1.5 `VERSION` in `gas/Code.gs`, logged by `pushPrices` and compared by `checkSetup`
- [x] 1.6 "Show the target project" (clasp status, editor link, job summary) and failure hints in "Push with clasp"
- [x] 1.7 `notify` job in `gas.yml` (buzz `notify.yml`, project "Gold Ping · Apps Script", version from the `stamp` step output, editor link)

## 2. Docs and checks

- [x] 2.1 Docs: `gas/README.md`, `README.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `docs/openspec.md`, `CLAUDE.md`
- [x] 2.2 `pnpm typecheck && pnpm build`
