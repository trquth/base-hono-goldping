# Proposal

## Why

A notification shows only today's prices. The user wants to see what went up and what went down: each price compared with the price it had before it last changed.

## What Changes

- The Worker keeps each provider's latest prices in a Workers KV namespace `PRICES` (key `latest:<provider>`), with, per quote, the previous different buy and sell price.
- Every board sent to Telegram (POST `/notify`, the cron, the Apps Script pushes, a menu button press) updates that record with the "last different price" rule: a price that moved becomes the new value and the old one becomes the baseline; an unchanged price keeps its baseline, so its change stays visible until the next move.
- The message shows a change right after its price as a plain signed amount in brackets, no icon: `Mua 134,8 tr (+0,5) · Bán 136,3 tr (−0,2)`. Telegram cannot colour text.
- GET `/prices` and `/prices/{provider}` add `buyChange` / `sellChange` to each quote and save the prices too.
- KV failures never block a message; without the binding no change is shown.

## Capabilities

### New Capabilities

- `price-changes`: saved prices, the last-different rule, the change display, the API (saves too), storage failures.

### Modified Capabilities

- `price-broadcast`: the quote line carries optional changes.
- `prices-route`: quotes carry `buyChange` / `sellChange`.

## Impact

- Config: `cloudflare.config.ts` (`PRICES: bindings.kv()`, provisioned on the first deploy).
- Code: `src/common/gold/types.ts`, `factories.ts`, `src/repositories/price-history.repository.ts` (new), `src/services/price-change.service.ts` (new), `gold-price.service.ts`, `gold-message.service.ts`, `telegram-update.service.ts`, `scheduled.service.ts`, `src/scheduled.ts`, `src/app.ts`, the routes, `src/schemas/gold.schema.ts`, `src/common/testing/fakes.ts`.
- Tests: `test/services/price-change.spec.ts`, `test/repositories/price-history.spec.ts` (new), `test/services/gold.spec.ts`, `test/routes/app.spec.ts`, `test/lib/factories.spec.ts`.
- Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `CLAUDE.md`.
