<div align="center">

<img src="assets/icon.svg" width="96" alt="">

# Base Hono Goldping

**Vietnam gold prices (Mi Hong, SJC, DOJI, PNJ) in Telegram.**

A Hono API on Cloudflare Workers, converted from the Google Apps Script project `gold-prices`. It posts the day's gold prices to a Telegram chat and group every morning, on demand through an API, and when someone taps a button of the bot's menu.

<a href="https://hono.dev"><img src="https://img.shields.io/badge/Hono-5-E36002.svg?logo=hono&logoColor=white" alt="Hono" /></a>
<a href="https://workers.cloudflare.com"><img src="https://img.shields.io/badge/Cloudflare-Workers-F38020.svg?logo=cloudflare&logoColor=white" alt="Cloudflare Workers" /></a>
<a href="https://core.telegram.org/bots/api"><img src="https://img.shields.io/badge/Telegram-Bot_API-26A5E4.svg?logo=telegram&logoColor=white" alt="Telegram" /></a>
<a href="https://vitest.dev"><img src="https://img.shields.io/badge/tested_with-Vitest-6E9F18.svg?logo=vitest&logoColor=white" alt="Vitest" /></a>

</div>

---

## ✨ Features

| | What | How |
|---|---|---|
| ⏰ | **Daily broadcast** | Cron `0 1 * * *` (UTC = 08:00 Vietnam) sends one message with every board and the menu buttons to the chat and the group |
| 🔘 | **Menu buttons** | `🏆 Mi Hong`, `🏅 SJC`, `💎 DOJI`, `🎖️ PNJ` attached to each message; a press posts that board, again with the buttons (Telegram webhook) |
| 📣 | `POST /notify` | Send one message with the boards and the buttons now, to `chat` or `group`, for all or some providers |
| 📊 | `GET /prices`, `GET /prices/{provider}` | The current boards as JSON, each quote with `buyChange` / `sellChange` (also saves the prices) |
| 📈 | **Price changes** | The latest prices per provider are kept in Workers KV (`PRICES`); each message shows how a price moved since it last changed: `(+0,5)` / `(−0,2)` |
| 🔗 | `POST /telegram/set-webhook`, `GET /telegram/webhook-info` | Register the bot's webhook |
| 🩺 | `GET /health`, `GET /` | Public liveness |
| 🔔 | `GET /favicon.svg`, `GET /favicon.ico` | Public app icon (`assets/icon.svg`), served as `image/svg+xml` |
| 📖 | `/docs`, `/docs-json` | Swagger UI / OpenAPI 3.1, off unless `SWAGGER_ENABLED=true` |

Providers: **Mi Hong** (SJC and ring gold), **SJC** (read from 24h.com.vn; sjc.com.vn blocks automated requests), **DOJI** (SJC bar in TP HCM, the "DOJI SG" row of the same 24h.com.vn page), **PNJ** (SJC and PNJ, TPHCM). A provider that fails never blocks the others.

One message per notification: one Telegram HTML quote block per board, a blank line between boards (prices in millions of VND per tael), then the buttons. After a price, `(+0,5)` / `(−0,2)` is how much it moved since it last changed (saved in KV, see below):

```txt
🎉 1. GIÁ VÀNG MI HONG · 10/12/2026 12:12
🥇 SJC
Mua 134,8 tr (+0,5) · Bán 136,3 tr (−0,2)
💍 Vàng nhẫn
Mua 134,8 tr · Bán 136,3 tr

🎉 2. GIÁ VÀNG SJC · 10/12/2026
🥇 SJC
Mua 132,5 tr · Bán 136,5 tr
...
[🏆 Mi Hong] [🏅 SJC] [💎 DOJI] [🎖️ PNJ]
```

## 🚀 Quick start

```bash
pnpm install
cp .env.example .env     # fill in API_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_WEBHOOK_SECRET
pnpm start:dev
```

> [!WARNING]
> The old Apps Script had its bot token hard-coded in the repository. Revoke it with @BotFather (`/revoke`) and use a new token here.

| Variable | Required | Purpose |
|---|---|---|
| `API_KEY` | yes | Bearer key (32+ random characters, `pnpm generate:key`) for `/prices`, `/notify`, `/telegram/set-webhook`, `/telegram/webhook-info` |
| `TELEGRAM_BOT_TOKEN` | yes | Bot token from @BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | yes | Secret Telegram echoes on every webhook call (`A-Z a-z 0-9 _ -`) |
| `TELEGRAM_CHAT_ID` | yes | The private chat that gets prices |
| `TELEGRAM_GROUP_ID` | no | `@name` or `-100…` of the group; `disabled` turns it off |
| `NOTIFY_API_KEY` | yes | base-hono-buzz's `NOTIFY_API_KEY`: every Telegram message is sent through buzz (`POST /notify/telegram/messages`); also the deploy report's key |
| `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD` | no | Docs switch and their Basic auth off localhost |

`BUZZ_URL` (the buzz notifier, default `https://buzz.tranquthien.workers.dev`) is a plain text binding in `cloudflare.config.ts`, not a secret; `.env` can set it for local runs (`cf dev`).

A 502 `TELEGRAM_ERROR` from `/notify` says what buzz answered in `error.upstreamStatus` / `error.upstreamCode`: 401 `UNAUTHORIZED` means `NOTIFY_API_KEY` differs from buzz's key, 422 a rejected message, 502 `TELEGRAM_ERROR` that Telegram refused the bot token or chat id, and a status without a code (such as 403) a Cloudflare error page instead of buzz.

Secrets are declared in `cloudflare.config.ts`; local values live in `.env` (gitignored). In production they are GitHub repository secrets of the same names, uploaded by every deploy; every binding is required, so set an unused one to `disabled`.

## 🔗 API

```bash
curl "$WORKER_URL/prices" -H "Authorization: Bearer $API_KEY"

curl -X POST "$WORKER_URL/notify" \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"target":"group","providers":["sjc","pnj"]}'
```

| Field of `POST /notify` | Rule |
|---|---|
| `target` | `chat` (default) or `group`; the ids are fixed by the server |
| `providers` | optional list of `mihong`, `sjc`, `pnj`, `doji`; omitted means all |

Success: `{ "success": true, "data": { "sent": true, "target": "group", "results": { "sjc": "sent", "pnj": "failed" } }, ... }`.

| Status | `error.code` | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | Missing or wrong bearer key / webhook secret |
| 422 | `VALIDATION_ERROR` | Invalid body or provider name |
| 502 | `PROVIDER_ERROR` | No provider answered (`GET /prices/{provider}`: that one failed) |
| 502 | `TELEGRAM_ERROR` | Telegram refused or was unreachable; `Retry-After` when rate limited |
| 503 | `NOT_CONFIGURED` | The target (or the bot) has no secrets set |

## 🚢 Deploy

The Worker is `goldping`, served at `https://goldping.tranquthien.workers.dev`. Pushing a version tag on `main` deploys it through `.github/workflows/deploy.yml`:

1. **Typecheck, test and build** (`verify`): the tagged commit must be on `main`; `pnpm typecheck`, `pnpm test`, `pnpm build`.
2. **Deploy to Cloudflare** (`deploy`, environment `production`): checks the deploy secrets (naming any that is missing), dry-runs, then `cf deploy --prebuilt --secrets-file .github/worker-secrets.env`, which uploads the Worker's secrets with the new version.
3. **Report the result** (`notify`): sends the outcome to Telegram through base-hono-buzz's `notify.yml` (`POST /notify/telegram/build` on `https://buzz.tranquthien.workers.dev`). It never fails the run.

```bash
pnpm release --dry-run   # run the checks, change nothing
pnpm release             # bump, commit, tag and push: the tag deploys
pnpm webhook             # once, after the first deploy: activate the Telegram webhook
```

| Where | Name | Value |
|---|---|---|
| Repository secret | `CLOUDFLARE_API_TOKEN` | Cloudflare API token with **Edit Cloudflare Workers**, scoped to your account |
| Repository secret | `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account id |
| Repository secrets | `API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_CHAT_ID`, `TELEGRAM_GROUP_ID`, `NOTIFY_API_KEY`, `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD` | The Worker's secrets; every deploy uploads them under the same names, so the first deploy creates the Worker with them. Unused: `disabled` |

A value changed by hand on the Worker is replaced at the next deploy, so change the GitHub secret instead. Full steps, the cron and the webhook in `docs/deployment.md`.

## ⏲️ Scheduled pushes from Google Apps Script

Besides the Worker's 08:00 cron, `gas/` holds a Google Apps Script project that calls `POST /notify` (`{"target":"chat"}`) at 07:00, 13:30 and 20:00 Vietnam time (`SCHEDULE` in `gas/Code.gs`). The key lives in its Script Properties, never in the code. Setup: [gas/README.md](gas/README.md) (paste `Code.gs` and `appsscript.json`, set `API_KEY`, run `checkSetup`, then `installTriggers`). After that, `pnpm gas:push` runs `.github/workflows/gas.yml`, which writes the project version into `Code.gs` and pushes `gas/` to Apps Script with clasp (secret `CLASPRC_JSON`, variable `GAS_SCRIPT_ID`).

## 🧰 Commands

| Command | What it does |
|---|---|
| `pnpm start:dev` | Run the Worker locally with `cf dev` |
| `pnpm typecheck` | Generate the `Env` type, then type-check |
| `pnpm build` | Build with `cf build` |
| `pnpm test` | Run the Vitest suite |
| `pnpm generate:key` | Print a new random `API_KEY` (nothing is written; paste it into `.env` and the GitHub secret `API_KEY`) |
| `pnpm release [patch\|minor\|major\|x.y.z] [--dry-run]` | Check, bump, tag and push a release; the tag deploys |
| `pnpm webhook [url] [--info]` | Activate the Telegram webhook on the deployed Worker (`set-webhook`, then `webhook-info`); the key comes from `.env` and is never printed |
| `pnpm gas:push [--watch]` | Run the "Push Apps Script" workflow on main (needs `gh`): pushes `gas/` with the project version |
| `pnpm manage [action]` | Interactive menu of the everyday commands |
| `pnpm run deploy` | Deploy from your machine with `cf deploy` (releases normally go through the tag workflow, which replaces the Worker's secrets with the GitHub ones) |

## 🏗️ Structure

```txt
src/
  index.ts, app.ts, scheduled.ts   Worker entry (fetch + cron), app wiring
  routes/        health, favicon, prices, notify, telegram
  services/      message formatting, broadcast, webhook updates, cron job
  repositories/  GoldPriceRepository (MiHong/SJC/DOJI/PNJ), NotificationRepository (Telegram), webhook
  schemas/       Zod schemas
  lib/           mihong, gia-vang-24h (SJC, DOJI), pnj, telegram, buzz clients
  common/        gold types + factories, http envelope/errors/client, auth, test fakes
assets/icon.svg  the app icon
gas/             Google Apps Script that calls POST /notify on a schedule (see gas/README.md)
.github/         deploy.yml, worker-secrets.env (secret names only)
test/workflow/   checks deploy.yml
openspec/        specs per capability and open changes
```

See `docs/` for the architecture, what changed from the Apps Script, and the rules. Behaviour is specified in `openspec/specs/` (one spec per capability; changes in `openspec/changes/`, see `docs/openspec.md`).
