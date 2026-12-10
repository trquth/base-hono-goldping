# Tasks

## 1. Shared 24h reader

- [x] 1.1 Rename `src/lib/sjc.ts` to `src/lib/gia-vang-24h.ts` with `parse24hRow(html, rowKey)` and `fetch24hPrice(rowKey, provider)`
- [x] 1.2 `SjcGoldPriceRepository` calls `fetch24hPrice('sjc', 'sjc')`

## 2. DOJI provider

- [x] 2.1 `DojiGoldPriceRepository` (`src/repositories/doji-gold-price.repository.ts`): row `doji_sg`, quote "SJC (TP HCM)"
- [x] 2.2 `doji` in `PROVIDERS` and `PROVIDER_LABEL` (`src/common/gold/types.ts`), `BUTTON_LABEL` and `CODE` (`gold-message.service.ts`), `createGoldPrices()`
- [x] 2.3 Validation message "Must be mihong, sjc, pnj or doji." (`src/schemas/gold.schema.ts`)
- [x] 2.4 Annotate the Worker export in `src/index.ts` as `ExportedHandler<Env>` (type cycle)

## 3. Tests

- [x] 3.1 `test/repositories/gold-price.spec.ts`: SJC and DOJI from one 24h page fixture (board, date fallback, missing row, row without prices, 403, 500)
- [x] 3.2 `test/routes/app.spec.ts`: `/prices/doji` protected and answered, four boards, the 422 message
- [x] 3.3 `test/services/gold.spec.ts`: `DOJI_GROUP` round-trip, four menu buttons; `test/lib/factories.spec.ts`: four providers

## 4. Docs and checks

- [x] 4.1 Docs: `README.md`, `docs/architecture.md`, `CLAUDE.md`, `openspec/config.yaml`
- [x] 4.2 `pnpm typecheck && pnpm build`
