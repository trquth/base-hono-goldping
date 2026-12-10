# Architecture

A Hono app on Cloudflare Workers. It is the port of the Google Apps Script project `gold-prices`: four price sources (Mi Hong, SJC, PNJ, DOJI) and a Telegram bot with an inline menu. Three things start work:

| Trigger | Apps Script | Worker |
|---|---|---|
| Time-driven trigger → `fetchAll` / `fetchAllToGroup` | Apps Script timer | Cron trigger `0 1 * * *` (08:00 Vietnam), `src/scheduled.ts` |
| Menu button press → `doPost` | Web app deployed as webhook | `POST /telegram/webhook` |
| Run by hand in the editor | `callSJCAction()`... | `POST /notify`, `GET /prices` (bearer key) |

## Layers

```
routes → services → repositories (abstract)
   ↘ common/        ├─ GoldPriceRepository   → MiHong / Sjc / Pnj / Doji implementations → lib/mihong.ts, gia-vang-24h.ts, pnj.ts
                    ├─ NotificationRepository → TelegramNotificationRepository ('chat' or 'group') → lib/telegram.ts
                    ├─ TelegramWebhookRepository → TelegramApiWebhookRepository (set / info)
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
  lib/              external API clients: mihong, gia-vang-24h (SJC and DOJI rows of 24h.com.vn), pnj, telegram, provider (shared error + number parsing)
  common/           gold (types, date, factories), http, auth, testing
  types/            raw.d.ts (Vite `?raw` imports)
assets/             icon.svg (the app icon, served by favicon.route.ts, shown in README)
.github/            workflows/deploy.yml, worker-secrets.env (names of the secrets each deploy uploads)
test/               Vitest, mirrors src/; test/workflow checks deploy.yml
```

## Data model

Every provider returns the same shape (`common/gold/types.ts`): `GoldPrices { provider, updatedAt, quotes: [{ label, emoji, buy, sell }] }`, prices in VND per tael, `null` when the source has none. One formatter (`formatGoldMessage`) turns it into the Telegram HTML message, so the three old per-provider templates are one.

| Provider | Source | Quotes |
|---|---|---|
| `mihong` | `GET api.mihong.com/v1/gold-prices?market=domestic` (a bare JSON array, price per chi, x10; no cookie) | SJC, Vang nhan (code 999) |
| `sjc` | `GET www.24h.com.vn/gia-vang-hom-nay-c425.html` (HTML: the `data-seach="sjc"` row, today's buy/sell in thousands of VND; date from "Hôm nay (dd/mm/yyyy)") | SJC |
| `pnj` | `GET edge-api.pnj.io/ecom-frontend/v3/get-gold-price`, location TPHCM (thousands of VND) | SJC, PNJ |
| `doji` | the same 24h.com.vn page as `sjc`, row `data-seach="doji_sg"` ("DOJI SG" = TP HCM) | SJC (TP HCM) |

A provider that does not answer with usable data throws `502 PROVIDER_ERROR` (`{ provider }`). One provider failing never blocks the others in a broadcast.

## Destinations

`chat` (`TELEGRAM_CHAT_ID`) and `group` (`TELEGRAM_GROUP_ID`) are fixed by the server; a caller or a button press never chooses a chat. The group is off when its secret is blank or `disabled`.

## Menu buttons

`broadcast` sends each board, then the menu "Xem gia VANG hom nay tai" with one button per provider. `callback_data` is `MIHONG`, `SJC`, `PNJ`, `DOJI` for the chat and `MIHONG_GROUP`, `SJC_GROUP`, `PNJ_GROUP`, `DOJI_GROUP` for the group (the first three unchanged from the Apps Script, so old menu messages keep working). Pressing one: the webhook answers the callback, sends that board to that destination and shows the menu again.

## HTTP contract

| Route | Auth | What |
|---|---|---|
| `GET /`, `GET /health` | none | liveness |
| `GET /favicon.svg`, `GET /favicon.ico` | none | the app icon (`image/svg+xml`, cached a day); no envelope, not in OpenAPI |
| `GET /prices`, `GET /prices/{provider}` | bearer `API_KEY` | current boards as JSON (`/prices` lists `failed` providers) |
| `POST /notify` | bearer | body `{ target?: 'chat'\|'group', providers?: [...] }`: send boards + menu now |
| `POST /telegram/webhook` | `X-Telegram-Bot-Api-Secret-Token` = `TELEGRAM_WEBHOOK_SECRET` | Telegram updates (always 200 once authenticated) |
| `POST /telegram/set-webhook` | bearer | register the webhook (`{ url? }`, default this Worker) |
| `GET /telegram/webhook-info` | bearer | what Telegram has on file |
| `/docs`, `/docs-json` | `SWAGGER_ENABLED=true`, Basic auth off localhost | OpenAPI 3.1; the Swagger UI page has its own `<head>` linking Swagger's favicons, so its tab keeps the Swagger icon |

Responses (all but the favicon) use one envelope: `{ success, data, message, timestamp }` or `{ success: false, error: { code, message, ... }, timestamp }`. Codes: `UNAUTHORIZED`, `VALIDATION_ERROR`, `PROVIDER_ERROR`, `TELEGRAM_ERROR` (with `Retry-After` on 429), `NOT_CONFIGURED`, `NOT_FOUND`, `INTERNAL_ERROR`.

## Changes from the Apps Script

- **Secrets left the source.** The bot token, chat id, group id and webhook URL (and a Mi Hong `laravel_session` cookie, no longer needed) were hard-coded in `.gs` files. They are now `bindings.secret()`s, set in production from the GitHub repository secrets of the same names by every deploy. **The old bot token was committed in plain text: revoke it with @BotFather (`/revoke`) and use a new one.**
- **Mi Hong and SJC moved.** Mi Hong replaced `mihong.vn/api/v1/gold/prices/current` with `api.mihong.com/v1/gold-prices` (no session cookie, so `MIHONG_COOKIE` is gone). `sjc.com.vn` now answers every automated request with a Cloudflare bot challenge, so the SJC board is read from 24h.com.vn's gold page (allowed by its robots.txt), which has one national SJC quote instead of HCM and Mien Tay. `httpRequest` has a `text` mode for that page.
- **DOJI is new.** The Apps Script had no DOJI board; it reads DOJI's TP HCM price from the 24h.com.vn page the SJC board already uses.
- **PNJ uses one source.** The old HTML scraper (`fetchPNJGoldPrice`) is gone; the JSON API (`PNJ v2`) the chat menu already used serves every path. (The old group button passed scraped HTML to the v2 template, which could not work.)
- **Webhook is authenticated** with Telegram's secret token; the Apps Script endpoint was open to anyone.
- **Telegram HTML instead of MarkdownV2**, so no manual escaping of `.`, `(` and `-`; values are escaped with `escapeHtml`. The text is unchanged (same wording, no diacritics).
- Button presses now also call `answerCallbackQuery`, which stops the spinner.
- Failures are logged by error code only and never block the other providers; an empty or failed provider sends nothing, as before.
