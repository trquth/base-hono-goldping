# Proposal

## Why

Telegram messages should go out through the buzz notifier (base-hono-buzz), which now has `POST /notify/telegram/messages`: one message with the caller's bot to any chat. Delivery then runs through one service the user already operates for their other apps.

## What Changes

- Every price message (POST `/notify`, the cron, the Apps Script pushes, a menu button press) is sent with `POST <BUZZ_URL>/notify/telegram/messages`, Bearer `NOTIFY_API_KEY`, body `{ botToken, chatId, text, parseMode: "HTML", buttons: [[{ text, callbackData }]] }`. The message is still sent by goldping's own bot, so button presses keep reaching goldping's webhook.
- `answerCallbackQuery`, `setWebhook` and `getWebhookInfo` stay direct Bot API calls: buzz has no endpoint for them. `sendMessage` leaves `lib/telegram.ts`.
- New Worker secret `NOTIFY_API_KEY` (buzz's key; the same GitHub secret the deploy report uses), required: without it there is no destination. New text binding `BUZZ_URL` (default `https://buzz.tranquthien.workers.dev`).
- A buzz failure is a 502 `TELEGRAM_ERROR` "Could not reach Telegram.", with buzz's `retryAfterSeconds` passed on.

## Capabilities

### New Capabilities

- `buzz-client`: the call to buzz, its failures, what never leaves in an error.

### Modified Capabilities

- `telegram-client`: no `sendMessage`; failures are described on the remaining methods.
- `price-broadcast`: destinations need the buzz key.

## Impact

- Config: `cloudflare.config.ts` (`NOTIFY_API_KEY` secret, `BUZZ_URL` text), `.github/worker-secrets.env`, `.github/workflows/deploy.yml`, `.env.example`.
- Code: `src/lib/buzz.ts` (new), `src/lib/telegram.ts`, `src/repositories/telegram-notification.repository.ts`, `src/common/gold/factories.ts`.
- Tests: `test/lib/buzz.spec.ts` (new), `test/lib/telegram.spec.ts`, `test/lib/factories.spec.ts`.
- Docs: `README.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`.
- Rollout: buzz must be released with `/notify/telegram/messages` (live is v0.1.5, without it) and `NOTIFY_API_KEY` set as a repository secret before this deploys.
