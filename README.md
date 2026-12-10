<div align="center">

<img src="assets/icon.svg" width="96" alt="">

# Base Hono Goldping

**Vietnam gold prices (Mi Hong, SJC, PNJ) in Telegram.**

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
| ⏰ | **Daily broadcast** | Cron `0 1 * * *` (UTC = 08:00 Vietnam) sends every board and the menu to the chat and the group |
| 🔘 | **Menu buttons** | `🏆 Mi Hong`, `🏅 SJC`, `🎖️ PNJ` under the menu message; a press posts that board (Telegram webhook) |
| 📣 | `POST /notify` | Send boards + menu now, to `chat` or `group`, for all or some providers |
| 📊 | `GET /prices`, `GET /prices/{provider}` | The current boards as JSON |
| 🔗 | `POST /telegram/set-webhook`, `GET /telegram/webhook-info` | Register the bot's webhook |
| 🩺 | `GET /health`, `GET /` | Public liveness |
| 🔔 | `GET /favicon.svg`, `GET /favicon.ico` | Public app icon (`assets/icon.svg`), served as `image/svg+xml` |
| 📖 | `/docs`, `/docs-json` | Swagger UI / OpenAPI 3.1, off unless `SWAGGER_ENABLED=true` |

Providers: **Mi Hong** (SJC and ring gold), **SJC** (HCM and Mien Tay), **PNJ** (SJC and PNJ, TPHCM). A provider that fails never blocks the others.

The message (Telegram HTML quote block):

```txt
🎉 GIA VANG SJC (09/12/2026)

🥇 SJC HCM
Mua vao: 150,000,000    Ban ra: 152,000,000
🥈 SJC Mien Tay
Mua vao: 149,900,000    Ban ra: 152,100,000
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
| `MIHONG_COOKIE` | no | Mi Hong session cookie; `disabled` sends none |
| `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD` | no | Docs switch and their Basic auth off localhost |

Secrets are declared in `cloudflare.config.ts`; local values live in `.env` (gitignored). In production they are the GitHub repository secrets `GOLDPING_<NAME>`, uploaded by every deploy; every binding is required, so set an unused one to `disabled`.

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
| `providers` | optional list of `mihong`, `sjc`, `pnj`; omitted means all |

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
curl -X POST "$WORKER_URL/telegram/set-webhook" -H "Authorization: Bearer $API_KEY"   # once, after the first deploy
```

| Where | Name | Value |
|---|---|---|
| Repository secret | `GOLDPING_CLOUDFLARE_API_TOKEN` | Cloudflare API token with **Edit Cloudflare Workers**, scoped to your account |
| Repository secret | `GOLDPING_CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account id |
| Repository secrets | `GOLDPING_API_KEY`, `GOLDPING_TELEGRAM_BOT_TOKEN`, `GOLDPING_TELEGRAM_WEBHOOK_SECRET`, `GOLDPING_TELEGRAM_CHAT_ID`, `GOLDPING_TELEGRAM_GROUP_ID`, `GOLDPING_MIHONG_COOKIE`, `GOLDPING_SWAGGER_ENABLED`, `GOLDPING_SWAGGER_USER`, `GOLDPING_SWAGGER_PASSWORD` | The Worker's secrets; every deploy uploads them (without the `GOLDPING_` prefix), so the first deploy creates the Worker with them. Unused: `disabled` |
| Repository secret (optional) | `GOLDPING_NOTIFY_API_KEY` | base-hono-buzz's `NOTIFY_API_KEY`, for the deploy report; without it the report is skipped |

A value changed by hand on the Worker is replaced at the next deploy, so change the GitHub secret instead. Full steps, the cron and the webhook in `docs/deployment.md`.

## 🧰 Commands

| Command | What it does |
|---|---|
| `pnpm start:dev` | Run the Worker locally with `cf dev` |
| `pnpm typecheck` | Generate the `Env` type, then type-check |
| `pnpm build` | Build with `cf build` |
| `pnpm test` | Run the Vitest suite |
| `pnpm generate:key` | Print a new random `API_KEY` (nothing is written; paste it into `.env` and the GitHub secret `GOLDPING_API_KEY`) |
| `pnpm release [patch\|minor\|major\|x.y.z] [--dry-run]` | Check, bump, tag and push a release; the tag deploys |
| `pnpm manage [action]` | Interactive menu of the everyday commands |
| `pnpm run deploy` | Deploy from your machine with `cf deploy` (releases normally go through the tag workflow, which replaces the Worker's secrets with the GitHub ones) |

## 🏗️ Structure

```txt
src/
  index.ts, app.ts, scheduled.ts   Worker entry (fetch + cron), app wiring
  routes/        health, favicon, prices, notify, telegram
  services/      message formatting, broadcast, webhook updates, cron job
  repositories/  GoldPriceRepository (MiHong/SJC/PNJ), NotificationRepository (Telegram), webhook
  schemas/       Zod schemas
  lib/           mihong, sjc, pnj, telegram clients
  common/        gold types + factories, http envelope/errors/client, auth, test fakes
assets/icon.svg  the app icon
.github/         deploy.yml, worker-secrets.env (secret names only)
test/workflow/   checks deploy.yml
```

See `docs/` for the architecture, what changed from the Apps Script, and the rules.
