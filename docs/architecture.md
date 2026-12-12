# Architecture

A Hono app on Cloudflare Workers. It is the port of the Google Apps Script project `gold-prices`: four price sources (Mi Hong, SJC, DOJI, PNJ) and a Telegram bot with an inline menu. Three things start work:

| Trigger | Apps Script | Worker |
|---|---|---|
| Time-driven trigger → `fetchAll` / `fetchAllToGroup` | Apps Script timer | Cron trigger `0 1 * * *` (08:00 Vietnam), `src/scheduled.ts` |
| Menu button press → `doPost` | Web app deployed as webhook | `POST /telegram/webhook` |
| Run by hand in the editor | `callSJCAction()`... | `POST /notify`, `GET /prices` (bearer key) |
| (new) More pushes during the day | | Google Apps Script in `gas/`: daily time triggers (`SCHEDULE`, default 07:00, 13:30, 20:00 Vietnam time) call `POST /notify` `{"target":"chat"}` with the bearer key from Script Properties |

## Layers

```
routes → services → repositories (abstract)
   ↘ common/        ├─ GoldPriceRepository   → MiHong / Sjc / Pnj / Doji implementations → lib/mihong.ts, gia-vang-24h.ts, pnj.ts
                    ├─ NotificationRepository → TelegramNotificationRepository ('chat' or 'group') → lib/buzz.ts (send), lib/telegram.ts (answer a button)
                    ├─ TelegramWebhookRepository → TelegramApiWebhookRepository (set / info)
                    ├─ PriceHistoryRepository → KvPriceHistoryRepository (KV namespace PRICES, key latest:<provider>)
                    └─ In-memory fakes (common/testing/fakes.ts, tests)

common/gold/factories.ts builds the repositories from the environment (createGoldPrices, createNotifiers, createWebhook)
src/scheduled.ts (cron) and src/app.ts (HTTP) both use the services; src/index.ts exports { fetch, scheduled }
```

## Folders

```
src/
  index.ts          default export { fetch, scheduled }
  app.ts            createApp, AppEnv, AppDeps, route and auth wiring
  scheduled.ts      cron handler
  routes/           health, favicon, prices, notify, telegram
  services/         gold-message (HTML + callback codes), gold-price (broadcast), telegram-update, scheduled
  repositories/     abstract classes + implementations (see above)
  schemas/          Zod schemas: gold.schema.ts, telegram.schema.ts
  lib/              external API clients: mihong, gia-vang-24h (SJC and DOJI rows of 24h.com.vn), pnj, telegram (Bot API: answer a button, webhook), buzz (sends messages), provider (shared error + number parsing)
  common/           gold (types, date, factories), http, auth, testing
  types/            raw.d.ts (Vite `?raw` imports)
assets/             icon.svg (the app icon, served by favicon.route.ts, shown in README)
gas/                Google Apps Script scheduler (Code.gs, appsscript.json): calls POST /notify on a schedule; not part of the Worker build
.github/            workflows/deploy.yml, worker-secrets.env (names of the secrets each deploy uploads)
test/               Vitest, mirrors src/; test/workflow checks deploy.yml
```

## Data model

Every provider returns the same shape (`common/gold/types.ts`): `GoldPrices { provider, updatedAt, quotes: [{ label, emoji, buy, sell, buyChange?, sellChange? }] }`, prices in VND per tael, `null` when the source has none; the changes are added from the saved prices (below). One formatter (`formatGoldMessage`) turns it into the Telegram HTML message, so the three old per-provider templates are one.

| Provider | Source | Quotes |
|---|---|---|
| `mihong` | `GET api.mihong.com/v1/gold-prices?market=domestic` (a bare JSON array, price per chi, x10; no cookie) | SJC, Vàng nhẫn (code 999) |
| `sjc` | `GET www.24h.com.vn/gia-vang-hom-nay-c425.html` (HTML: the `data-seach="sjc"` row, today's buy/sell in thousands of VND; date from "Hôm nay (dd/mm/yyyy)") | SJC |
| `doji` | the same 24h.com.vn page as `sjc`, row `data-seach="doji_sg"` ("DOJI SG" = TP HCM) | SJC (TP HCM) |
| `pnj` | `GET edge-api.pnj.io/ecom-frontend/v3/get-gold-price`, location TPHCM (thousands of VND) | SJC, PNJ |

Providers are always in this order (`PROVIDERS`): boards, buttons, `GET /prices`.

A provider that does not answer with usable data throws `502 PROVIDER_ERROR` (`{ provider }`). One provider failing never blocks the others in a broadcast.

## Price changes

`services/price-change.service.ts` (pure) and `trackChanges` in `gold-price.service.ts`. The latest prices of each provider are kept in Workers KV (`PRICES`, key `latest:<provider>`): per quote label `buy`, `sell` and the previous **different** values `buyPrev` / `sellPrev`. Rule ("last different price"): a price that moved becomes the stored one and the old one its baseline; an equal or missing price keeps both, so a change stays shown until the next move. The change is current minus baseline, shown after the price as `(+0,5)` / `(−0,2)` in millions (`formatChange`; Telegram cannot colour text, so no colours or icons).

- Saved by every message: `broadcast` (POST `/notify`, the cron, the Apps Script pushes) and a button press. The rule is idempotent, so the cron's parallel chat and group broadcasts agree.
- `GET /prices` and `/prices/{provider}` add `buyChange` / `sellChange` and save the prices too, like a message. Only the providers whose prices moved are written (one key each); the others keep their record, so `savedAt` is the time of that provider's last move and a call where nothing moved writes nothing.
- KV is never a blocker: a read or write failure is logged by code and the message goes without changes; without the binding no change is shown.

## Destinations

`chat` (`TELEGRAM_CHAT_ID`) and `group` (`TELEGRAM_GROUP_ID`) are fixed by the server; a caller or a button press never chooses a chat. The group is off when its secret is blank or `disabled`.

## Delivery through buzz

Every message is sent through the buzz notifier (base-hono-buzz, `BUZZ_URL`): `lib/buzz.ts` posts `{ botToken, chatId, text, parseMode: "HTML", buttons: [[{ text, callbackData }]] }` to `POST /notify/telegram/messages` with `Authorization: Bearer <NOTIFY_API_KEY>`. Buzz sends it with goldping's own bot, so button presses still come to `/telegram/webhook`. `answerCallbackQuery`, `setWebhook` and `getWebhookInfo` stay direct Bot API calls (`lib/telegram.ts`): buzz has none of them. Without `NOTIFY_API_KEY` no destination is configured (503 `NOT_CONFIGURED`). Any buzz failure (unreachable, 401, 422, Telegram rejecting the message) is 502 `TELEGRAM_ERROR` "Could not reach Telegram.", with `upstreamStatus` (buzz's HTTP status) and `upstreamCode` (buzz's error code) when buzz answered, and buzz's `retryAfterSeconds` passed on; the bot token, the key and the chat id never appear in an error.

Both Workers are on `tranquthien.workers.dev`, and Cloudflare refuses a Worker's fetch to another Worker on the same zone (error 1042), so `cloudflare.config.ts` sets the compatibility flag `global_fetch_strictly_public`: the call to buzz is routed like a request from the internet. Removing it makes every message fail with `upstreamStatus` 403 or similar and no `upstreamCode`.

## Menu buttons

Every notification is ONE message: `broadcast` fetches the providers in parallel and sends the boards that answered (one quote block each, in provider order) with one button per provider attached; there is no separate menu message. `callback_data` is `MIHONG`, `SJC`, `DOJI`, `PNJ` for the chat and `MIHONG_GROUP`, `SJC_GROUP`, `DOJI_GROUP`, `PNJ_GROUP` for the group (`MIHONG`, `SJC` and `PNJ` unchanged from the Apps Script, so old menu messages keep working). Pressing one: the webhook answers the callback, sends one message with that board and the buttons to that destination.

## HTTP contract

| Route | Auth | What |
|---|---|---|
| `GET /`, `GET /health` | none | liveness |
| `GET /favicon.svg`, `GET /favicon.ico` | none | the app icon (`image/svg+xml`, cached a day); no envelope, not in OpenAPI |
| `GET /prices`, `GET /prices/{provider}` | bearer `API_KEY` | current boards as JSON (`/prices` lists `failed` providers) |
| `POST /notify` | bearer | body `{ target?: 'chat'\|'group', providers?: [...] }`: send one message with the boards + buttons now |
| `POST /telegram/webhook` | `X-Telegram-Bot-Api-Secret-Token` = `TELEGRAM_WEBHOOK_SECRET` | Telegram updates (always 200 once authenticated) |
| `POST /telegram/set-webhook` | bearer | register the webhook (`{ url? }`, default this Worker) |
| `GET /telegram/webhook-info` | bearer | what Telegram has on file |
| `/docs`, `/docs-json` | `SWAGGER_ENABLED=true`, Basic auth off localhost | OpenAPI 3.1; the Swagger UI page has its own `<head>` linking Swagger's favicons, so its tab keeps the Swagger icon |

Responses (all but the favicon) use one envelope: `{ success, data, message, timestamp }` or `{ success: false, error: { code, message, ... }, timestamp }`. Codes: `UNAUTHORIZED`, `VALIDATION_ERROR`, `PROVIDER_ERROR`, `TELEGRAM_ERROR` (with `Retry-After` on 429), `NOT_CONFIGURED`, `NOT_FOUND`, `INTERNAL_ERROR`.

## Changes from the Apps Script

- **Secrets left the source.** The bot token, chat id, group id and webhook URL (and a Mi Hong `laravel_session` cookie, no longer needed) were hard-coded in `.gs` files. They are now `bindings.secret()`s, set in production from the GitHub repository secrets of the same names by every deploy. **The old bot token was committed in plain text: revoke it with @BotFather (`/revoke`) and use a new one.**
- **Mi Hong and SJC moved.** Mi Hong replaced `mihong.vn/api/v1/gold/prices/current` with `api.mihong.com/v1/gold-prices` (no session cookie, so `MIHONG_COOKIE` is gone). `sjc.com.vn` now answers every automated request with a Cloudflare bot challenge, so the SJC board is read from 24h.com.vn's gold page (allowed by its robots.txt), which has one national SJC quote instead of HCM and Mien Tay. `httpRequest` has a `text` mode for that page.
- **Price changes are new**: the Apps Script kept no history; the Worker saves the latest prices in KV and shows how each moved.
- **DOJI is new.** The Apps Script had no DOJI board; it reads DOJI's TP HCM price from the 24h.com.vn page the SJC board already uses.
- **PNJ uses one source.** The old HTML scraper (`fetchPNJGoldPrice`) is gone; the JSON API (`PNJ v2`) the chat menu already used serves every path. (The old group button passed scraped HTML to the v2 template, which could not work.)
- **Webhook is authenticated** with Telegram's secret token; the Apps Script endpoint was open to anyone.
- **Telegram HTML instead of MarkdownV2**, so no manual escaping of `.`, `(` and `-`; values are escaped with `escapeHtml`. The text is restyled: Vietnamese with diacritics, each board titled "🎉 1. GIÁ VÀNG <NAME> · <time>" (numbered 1, 2, 3..., 🎉 before each title) with its quotes directly below and a blank line between boards, and "Mua 134,8 tr · Bán 136,3 tr" with prices in millions (`formatPrice`).
- **Messages go through buzz** instead of `sendMessage` (above).
- Button presses now also call `answerCallbackQuery`, which stops the spinner.
- Failures are logged by error code only and never block the other providers; an empty or failed provider sends nothing, as before.
