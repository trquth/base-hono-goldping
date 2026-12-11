# Tasks

## 1. Config

- [x] 1.1 `NOTIFY_API_KEY: bindings.secret()` and `BUZZ_URL: bindings.text('https://buzz.tranquthien.workers.dev')` in `cloudflare.config.ts`; `pnpm typecheck` regenerates `Env`
- [x] 1.2 `NOTIFY_API_KEY` in `.github/worker-secrets.env`, both `env:` blocks of `.github/workflows/deploy.yml`, `.env.example`, and the `env` action of `scripts/manage.sh`

## 2. Client and wiring

- [x] 2.1 `sendTelegramMessage` in `src/lib/buzz.ts` (new): POST `/notify/telegram/messages`, Bearer key, HTML, one row of `callbackData` buttons; failures → 502 `TELEGRAM_ERROR` with `retryAfterSeconds`
- [x] 2.2 `TelegramNotificationRepository.send` (`src/repositories/telegram-notification.repository.ts`) calls buzz; `acknowledge` stays `answerCallbackQuery`
- [x] 2.3 `sendMessage` and `TelegramButton` removed from `src/lib/telegram.ts`
- [x] 2.4 `createNotifiers` (`src/common/gold/factories.ts`) needs `NOTIFY_API_KEY` and passes `BUZZ_URL`

## 3. Tests

- [x] 3.1 `test/lib/buzz.spec.ts`: request shape, buttons, 401, 422, 502 with `retryAfterSeconds`, `success: false`, network failure, no secret in errors
- [x] 3.2 `test/lib/telegram.spec.ts`: `sendMessage` tests removed, failure tests on `answerCallbackQuery`
- [x] 3.3 `test/lib/factories.spec.ts`: no notifiers without `NOTIFY_API_KEY`
- [x] 3.4 `test/workflow/deploy.spec.ts` passes with the new secret

## 4. Docs and checks

- [x] 4.1 Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `CLAUDE.md`
- [x] 4.2 `pnpm typecheck && pnpm build`
