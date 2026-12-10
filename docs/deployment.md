# Deployment

The Worker is named `goldping` (`cloudflare.config.ts`), so it is served at `https://goldping.<account-subdomain>.workers.dev` (`https://goldping.tranquthien.workers.dev`); the package and repository keep the name `base-hono-goldping`. Renaming the Worker deploys a new one: the old Worker keeps running until it is deleted in the dashboard, the URL written in `.github/workflows/deploy.yml` (environment, `live_url`) must be updated, and the Telegram webhook must be registered again.

## Bindings

Declared in `cloudflare.config.ts` under `worker.env`. Local values go in `.env` as `NAME=value` (copy `.env.example`). All are `bindings.secret()` and, being required bindings, must be set in production (use `disabled` for an optional one you do not use). Production values are GitHub repository secrets `GOLDPING_<NAME>`, uploaded by every deploy (below).

| Name | Notes |
|---|---|
| `API_KEY` | bearer key for `/prices`, `/notify` and the webhook admin routes; 32+ random characters (`pnpm generate:key`); empty rejects every protected request |
| `TELEGRAM_BOT_TOKEN` | from @BotFather (create a **new** bot token; the one in the old Apps Script was public) |
| `TELEGRAM_WEBHOOK_SECRET` | 1 to 256 characters of `A-Z a-z 0-9 _ -`; Telegram echoes it in `X-Telegram-Bot-Api-Secret-Token`; empty rejects every webhook call |
| `TELEGRAM_CHAT_ID` | the private chat that gets the prices (a number) |
| `TELEGRAM_GROUP_ID` | the group/channel: `@name` for a public one, `-100…` for a private one; `disabled` turns the group off |
| `MIHONG_COOKIE` | optional Mi Hong `Cookie` header value (for example `laravel_session=…`); `disabled` sends none. Try without it first |
| `SWAGGER_ENABLED` | `true` turns on `/docs` and `/docs-json`; keep `false` in production unless needed |
| `SWAGGER_USER`, `SWAGGER_PASSWORD` | Basic auth for the docs off localhost; set any value even while the docs are off |

## Cron

`triggers: [triggers.scheduled({ schedule: '0 1 * * *' })]` in `cloudflare.config.ts`. Cron runs in **UTC**: `0 1 * * *` is 08:00 in Vietnam. It sends every board and the menu to the chat and to the group. Change the expression there (and here) to change the time; add more `triggers.scheduled(...)` entries for more runs.

## Telegram webhook

After the first deploy (and whenever the Worker URL changes), register the webhook once:

```bash
curl -X POST "$WORKER_URL/telegram/set-webhook" -H "Authorization: Bearer $API_KEY"
# or with another URL: -H "Content-Type: application/json" -d '{"url":"https://gold.example.com/telegram/webhook"}'
curl "$WORKER_URL/telegram/webhook-info" -H "Authorization: Bearer $API_KEY"
```

`set-webhook` registers `<this Worker's origin>/telegram/webhook` together with `TELEGRAM_WEBHOOK_SECRET`. Telegram only delivers webhooks to https URLs, so test locally with a tunnel or by calling the route in tests.

## Deploy with GitHub Actions

`.github/workflows/deploy.yml` (same as `base-hono-buzz`) deploys when a version tag `vX.Y.Z` is pushed, or by hand from the Actions tab on main. Three jobs:

1. `verify` ("Typecheck, test and build"): checks the tagged commit is on main, installs with `pnpm install --frozen-lockfile`, runs `pnpm typecheck`, `pnpm test` and `pnpm build`, and uploads the build (`.cloudflare/output`).
2. `deploy` ("Deploy to Cloudflare", environment `production`, linked to `https://goldping.tranquthien.workers.dev`): downloads that build, runs "Check deploy secrets" (fails with an error naming each missing secret), dry-runs with `cf deploy --prebuilt --dry-run`, then deploys with `cf deploy --prebuilt --secrets-file .github/worker-secrets.env`, which uploads the Worker's secrets with the new version. What was tested is exactly what ships.
3. `notify`: calls `base-hono-buzz`'s reusable workflow (`trquth/base-hono-buzz/.github/workflows/notify.yml@main`), which posts the result to `POST /notify/telegram/build` on `https://buzz.tranquthien.workers.dev` with `GOLDPING_NOTIFY_API_KEY` (buzz's `NOTIFY_API_KEY`). It never fails the run and is skipped quietly while that secret is unset. The buzz repository must let this one call its workflows (public, or Settings → Actions → Access shared with this repository).

Only GitHub's `actions/*` and `pnpm/action-setup` are used, none of them gets a secret, and the Cloudflare credentials and Worker secrets reach only the secrets check and the deploy step. `test/workflow/deploy.spec.ts` checks all of this.

**Worker secrets come from GitHub.** Every deploy uploads them, so the first deploy creates the Worker with them and GitHub is the one place to set them. `.github/worker-secrets.env` names the keys and holds no value; `cf` uploads only those keys and takes each value from the deploy step's environment, which maps the repository secret `GOLDPING_<NAME>` to `<NAME>`. A value changed by hand on the Worker (`cf workers secrets update`) is replaced at the next deploy, so change the GitHub secret instead, then release or re-run the deploy. A new `bindings.secret()` in `cloudflare.config.ts` needs a line in that file, a `GOLDPING_` secret and the two `env:` entries (`test/workflow/deploy.spec.ts` fails until they match).

**One-time setup**

1. Create a Cloudflare API token with **Edit Cloudflare Workers**, scoped to this account.
2. Add these repository secrets (Settings → Secrets and variables → Actions → New repository secret). The first eleven are required; the deploy stops before shipping and names any that is missing. GitHub secrets cannot be empty, so an optional one is `disabled`.

   | Repository secret | Becomes | Value |
   |---|---|---|
   | `GOLDPING_CLOUDFLARE_API_TOKEN` | `CLOUDFLARE_API_TOKEN` (read by `cf`) | the token from step 1 |
   | `GOLDPING_CLOUDFLARE_ACCOUNT_ID` | `CLOUDFLARE_ACCOUNT_ID` (read by `cf`) | your account id |
   | `GOLDPING_API_KEY` | Worker secret `API_KEY` | `pnpm generate:key` |
   | `GOLDPING_TELEGRAM_BOT_TOKEN` | `TELEGRAM_BOT_TOKEN` | a **new** token from @BotFather |
   | `GOLDPING_TELEGRAM_WEBHOOK_SECRET` | `TELEGRAM_WEBHOOK_SECRET` | `A-Z a-z 0-9 _ -`, 1 to 256 characters |
   | `GOLDPING_TELEGRAM_CHAT_ID` | `TELEGRAM_CHAT_ID` | the private chat id |
   | `GOLDPING_TELEGRAM_GROUP_ID` | `TELEGRAM_GROUP_ID` | `@name`, `-100…`, or `disabled` |
   | `GOLDPING_MIHONG_COOKIE` | `MIHONG_COOKIE` | the cookie, or `disabled` |
   | `GOLDPING_SWAGGER_ENABLED` | `SWAGGER_ENABLED` | `false` (or `true`) |
   | `GOLDPING_SWAGGER_USER`, `GOLDPING_SWAGGER_PASSWORD` | `SWAGGER_USER`, `SWAGGER_PASSWORD` | any value; a strong password if the docs are on |
   | `GOLDPING_NOTIFY_API_KEY` (optional) | `NOTIFY_API_KEY` of `notify.yml` | buzz's `NOTIFY_API_KEY`, to get deploy reports |

3. Push a version tag (`pnpm release`) or run the workflow by hand: the first deploy creates the Worker with its secrets. Then register the webhook (above).
4. Optional: to require an approval before each deploy, add required reviewers to the `production` environment (Settings → Environments).

**Release**

```bash
pnpm release --dry-run    # rehearsal: runs the checks, changes nothing
pnpm release              # checks, asks y/N, bumps package.json, commits, tags, pushes main and the tag
```

`scripts/release.sh` works only from an up-to-date, clean `main`. Without a git repository there is nothing to release: `git init`, add the remote and push `main` first.

## Steps by hand

1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck && pnpm build && pnpm test`
3. Deploys go through GitHub Actions (above), which also uploads the Worker's secrets. `pnpm run deploy` (`cf deploy`) still works from a machine for an existing Worker, but the next workflow deploy replaces its secrets with the GitHub ones.
