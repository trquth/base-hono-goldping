# Proposal

## Why

In production every message failed with 502 `TELEGRAM_ERROR` "Could not reach Telegram.", while buzz's route answered normally from outside. goldping and buzz are both on `tranquthien.workers.dev`; Cloudflare refuses a Worker's fetch to another Worker on the same zone (error 1042) unless the `global_fetch_strictly_public` compatibility flag is set. The error also gave no hint of what buzz answered.

## What Changes

- `cloudflare.config.ts` sets `compatibilityFlags: ['global_fetch_strictly_public']`, so the call to buzz is routed like a request from the internet.
- A failed buzz call that got an answer adds `upstreamStatus` (buzz's HTTP status) and `upstreamCode` (buzz's error code, only when it is an upper-case code) to the 502 `TELEGRAM_ERROR`. No secret is added.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `buzz-client`: the compatibility flag; failures carry `upstreamStatus` / `upstreamCode`.

## Impact

- Config: `cloudflare.config.ts`.
- Code: `src/lib/buzz.ts`.
- Tests: `test/lib/buzz.spec.ts`, `test/config.spec.ts` (new).
- Docs: `docs/architecture.md`, `docs/deployment.md`, `README.md`.
