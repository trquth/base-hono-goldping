# Tasks

## 1. One message

- [x] 1.1 `sendBoards(boards, notifier)` in `src/services/gold-price.service.ts`: boards joined by a newline, with `menuButtons(target)`; remove `sendPrices` and `sendMenu`
- [x] 1.2 `broadcast`: fetch with `Promise.allSettled`, send one message with the boards that answered
- [x] 1.3 `handleTelegramUpdate` (`telegram-update.service.ts`): acknowledge, then `sendBoards([board])`
- [x] 1.4 Remove `MENU_TEXT` (`gold-message.service.ts`); update the comments in `scheduled.service.ts` and the OpenAPI descriptions of `/notify` and `/telegram/webhook`

## 2. Restyle and order

- [x] 2.1 `formatPrice` (millions, "—") and `PROVIDER_EMOJI` in `gold-message.service.ts`; `formatGoldMessage` with the numbered title (no icon) and the time on one line, the quotes directly below, a blank line between boards; buttons built from `PROVIDER_EMOJI`
- [x] 2.2 Provider order mihong, sjc, doji, pnj: `PROVIDERS`, `createGoldPrices()`, the validation message
- [x] 2.3 "Vàng nhẫn" in `mihong-gold-price.repository.ts`

## 3. Tests

- [x] 3.1 `test/services/gold.spec.ts`: one message with both boards and four buttons, a failing provider left out, a button press and the cron send one message; the new template, `formatPrice` table, button emoji and order
- [x] 3.2 `test/routes/app.spec.ts`: `/notify` and the webhook send one message

## 4. Docs and checks

- [x] 4.1 Docs: `README.md`, `docs/architecture.md`
- [x] 4.2 `pnpm typecheck && pnpm build`
