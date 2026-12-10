# Proposal

## Why

The user wants DOJI's TP HCM gold price next to Mi Hong, SJC and PNJ. 24h.com.vn's gold page, already read for SJC, has a "DOJI SG" row (Sai Gon = TP HCM) with the same layout.

## What Changes

- A fourth provider `doji`: the `data-seach="doji_sg"` row of the 24h page, one quote "SJC (TP HCM)" (🥇).
- The SJC reader becomes a shared 24h reader (`src/lib/gia-vang-24h.ts`: `parse24hRow(html, rowKey)`, `fetch24hPrice(rowKey, provider)`), used by SJC and DOJI.
- `doji` everywhere providers are listed: GET `/prices` (fourth board), GET `/prices/doji`, POST `/notify` `providers`, the menu button "💎 DOJI" with `callback_data` `DOJI` / `DOJI_GROUP`, and the daily broadcast.
- The provider validation message becomes "Must be mihong, sjc, pnj or doji.".
- `src/index.ts` annotates the Worker export as `ExportedHandler<Env>`, which breaks a type cycle (`Env` is derived from the entry module) that a fourth repository exposed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gold-price-providers`: adds the DOJI source.
- `prices-route`: four providers, the new validation message.
- `notify-route`: `doji` in `providers`, the new validation message.
- `price-broadcast`: the DOJI menu button.
- `telegram-webhook`: the `DOJI` and `DOJI_GROUP` codes.

## Impact

- Code: `src/lib/gia-vang-24h.ts` (renamed from `sjc.ts`), `src/repositories/doji-gold-price.repository.ts` (new), `sjc-gold-price.repository.ts`, `src/common/gold/types.ts`, `factories.ts`, `src/services/gold-message.service.ts`, `src/schemas/gold.schema.ts`, `src/index.ts`.
- Tests: `test/repositories/gold-price.spec.ts`, `test/routes/app.spec.ts`, `test/services/gold.spec.ts`, `test/lib/factories.spec.ts`.
- Docs: `README.md`, `docs/architecture.md`, `CLAUDE.md`, `openspec/config.yaml`.
- No new binding or secret.
