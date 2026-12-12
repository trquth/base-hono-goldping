# Proposal

## Why

`CLASPRC_JSON` and `GAS_SCRIPT_ID`, the two settings "Push Apps Script" needs, were described only in `gas/README.md`. A developer copying `.env.example` could not see them.

## What Changes

- `.env.example` names `GAS_SCRIPT_ID` and `CLASPRC_JSON` with placeholder values and a comment saying they are used only by `.github/workflows/gas.yml`.
- Neither is a Worker binding, so `cloudflare.config.ts`, `.github/worker-secrets.env` and `deploy.yml` are unchanged. The workflow still reads them from GitHub.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gas-deploy`: the "Credentials" requirement.

## Impact

- `.env.example`; a developer's own gitignored `.env`.
