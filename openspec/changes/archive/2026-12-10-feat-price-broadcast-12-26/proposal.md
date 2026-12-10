# Proposal

## Why

The user wants an easier-to-read notification. A notification sends one message per board and then a separate menu message "Xem gia VANG hom nay tai" carrying the buttons. The user wants one message per notification.

## What Changes

- POST `/notify` and the daily cron send ONE message: every board that answered, in provider order, each in its own quote block, with the menu buttons attached.
- A pressed menu button sends ONE message: that board with the menu buttons.
- The separate menu message and its text are removed. Buttons and `callback_data` are unchanged, so old buttons keep working.
- Boards are fetched in parallel; a failing provider is still marked `failed` and left out of the message.

- Restyled board: "<1, 2, 3...>. GIÁ VÀNG <NAME> · <time>" on one line (boards numbered 1, 2, 3, a blank line between boards), then directly below per quote "Mua 134,8 tr · Bán 136,3 tr" (prices in millions, Vietnamese decimal comma, "—" when missing); "Vang nhan" becomes "Vàng nhẫn".
- Provider order mihong, sjc, doji, pnj (PNJ last) for boards, buttons, GET `/prices` and the validation message "Must be mihong, sjc, doji or pnj.".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `price-broadcast`: one message with the boards and the buttons.
- `telegram-webhook`: a button press sends one message.
- `notify-route`: one message per call.
- `daily-schedule`: one message per destination.
- `prices-route`: provider order and validation message.
- `gold-price-providers`: the quote name "Vàng nhẫn".

## Impact

- Code: `src/services/gold-price.service.ts` (`sendBoards` replaces `sendPrices` and `sendMenu`; `broadcast`), `telegram-update.service.ts`, `gold-message.service.ts` (`MENU_TEXT` removed; `formatPrice`, `PROVIDER_EMOJI`, `formatGoldMessage`), `scheduled.service.ts`, `src/common/gold/types.ts` and `factories.ts` (order), `src/schemas/gold.schema.ts`, `mihong-gold-price.repository.ts`, route descriptions in `notify.route.ts` and `telegram.route.ts`.
- Tests: `test/services/gold.spec.ts`, `test/routes/app.spec.ts`.
- Docs: `README.md`, `docs/architecture.md`.
