# Proposal

## Why

Activating the Telegram webhook meant writing the `POST /telegram/set-webhook` curl by hand with the bearer key. One command should do it, read the key from `.env` without exposing it, and show what Telegram has on file.

## What Changes

- `pnpm webhook [worker-url] [--webhook-url <https url>] [--info]` (`scripts/set-webhook.sh`): calls POST `/telegram/set-webhook`, then GET `/telegram/webhook-info` on the deployed Worker and prints both answers.
- The Worker URL is the argument, else `WORKER_URL` (shell or `.env`), else `https://goldping.tranquthien.workers.dev`.
- `API_KEY` is read from the shell or `.env`, passed to curl through stdin and never printed.
- A failed call exits 1 with a hint per status (401, 422, 502, 503, unreachable).
- A `webhook` action in `pnpm manage`.

## Capabilities

### New Capabilities

- `webhook-script`: `pnpm webhook`.

### Modified Capabilities

- `manage-menu`: the `webhook` action.

## Impact

- Code: `scripts/set-webhook.sh` (new), `scripts/manage.sh`, `package.json`, `.env.example` (`WORKER_URL`, not a Worker binding).
- Docs: `README.md`, `docs/deployment.md`, `docs/openspec.md`, `CLAUDE.md`.
- No Worker code changes.
