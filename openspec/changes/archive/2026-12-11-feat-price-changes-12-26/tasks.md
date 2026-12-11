# Tasks

## 1. Storage

- [x] 1.1 `PRICES: bindings.kv()` in `cloudflare.config.ts`; `pnpm typecheck` regenerates `Env`
- [x] 1.2 `PriceHistoryRepository` and `KvPriceHistoryRepository` (`src/repositories/price-history.repository.ts`); `InMemoryPriceHistoryRepository` in `src/common/testing/fakes.ts`; `createPriceHistory(env)` in `factories.ts`

## 2. Rule and display

- [x] 2.1 `nextRecord` and `withChanges` in `src/services/price-change.service.ts`; `buyChange` / `sellChange` on `GoldQuote`
- [x] 2.2 `formatChange` and the quote line in `gold-message.service.ts`
- [x] 2.3 `trackChanges(boards, history, { save })` in `gold-price.service.ts`, failures logged by code only

## 3. Wiring

- [x] 3.1 `broadcast(..., history)`, `handleTelegramUpdate(..., history)`, `runDailyBroadcast(..., history)` save
- [x] 3.2 `AppDeps.history` / `c.var.history` in `src/app.ts`; notify and telegram routes pass it; prices route saves too; quote schema gains `buyChange` / `sellChange`

## 4. Tests

- [x] 4.1 `test/services/price-change.spec.ts`: first sight, increase, decrease, unchanged keeps the change, second move, null ignored, idempotent, new label
- [x] 4.2 `test/repositories/price-history.spec.ts`: get, put, bad JSON
- [x] 4.3 `test/services/gold.spec.ts`: `formatChange`, quote line, broadcast saves and shows changes, failing history still sends
- [x] 4.4 `test/routes/app.spec.ts`: GET `/prices` shows the changes and saves (no new write when unchanged), POST `/notify` writes; `test/lib/factories.spec.ts`

## 5. Docs and checks

- [x] 5.1 Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `CLAUDE.md`
- [x] 5.2 `pnpm typecheck && pnpm build`
