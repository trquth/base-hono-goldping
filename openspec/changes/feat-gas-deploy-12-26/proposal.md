# Proposal

## Why

The Apps Script in `gas/` had to be pasted into the Apps Script editor by hand after every change. A command should push it through GitHub Actions, only when asked, with the project version written into the script.

## What Changes

- New workflow `.github/workflows/gas.yml` ("Push Apps Script"), started only by `pnpm gas:push` (`scripts/push-gas.sh`, `gh workflow run`, also `pnpm manage gas`) or the Actions tab, on `main`: it writes `package.json`'s version into `Code.gs` (`VERSION`), then runs `npx --yes @google/clasp@3.4.1 push --force` in `gas/`.
- `Code.gs` logs its `VERSION` with each push; `checkSetup` compares it with the Worker's version.
- Credentials: the repository secret `CLASPRC_JSON` (the contents of `~/.clasprc.json` from `clasp login`) is written owner-only to `~/.clasprc.json`, never printed, and removed at the end even on failure. The repository variable `GAS_SCRIPT_ID` becomes the generated `gas/.clasp.json` (gitignored).
- `gas/.claspignore` pushes only `Code.gs` and `appsscript.json`.
- `test/workflow/gas.spec.ts` checks the workflow.

## Capabilities

### New Capabilities

- `gas-deploy`: pushing `gas/` to Apps Script from GitHub Actions.

### Modified Capabilities

- `manage-menu`: the `gas` action.

## Impact

- New: `.github/workflows/gas.yml`, `scripts/push-gas.sh`, `gas/.claspignore`, `test/workflow/gas.spec.ts`.
- Changed: `gas/Code.gs` (`VERSION`), `package.json` (`gas:push`), `scripts/manage.sh` (`gas` action), `.gitignore`, `gas/README.md`, `README.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `docs/openspec.md`, `CLAUDE.md`.
