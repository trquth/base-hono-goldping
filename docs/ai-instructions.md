# AI instructions

- Read [architecture.md](architecture.md) and [coding-standards.md](coding-standards.md) before changing code; stack rules (`cf` CLI, no wrangler config, bindings) are in [AGENTS.md](../AGENTS.md).
- **Never log, store or echo a secret**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_CHAT_ID`, `TELEGRAM_GROUP_ID`, `API_KEY`, `SWAGGER_USER`, `SWAGGER_PASSWORD`. Local values live in `.env` (gitignored); deployed values in GitHub repository secrets of the same names, which the deploy uploads to the Worker. `.github/worker-secrets.env` names the keys only and must never hold a value; a workflow never echoes a secret or writes one to a file. Never copy a value from the old Apps Script project into this one: its bot token must be revoked. Error messages and snapshots must not contain secrets; Telegram URLs embed the bot token, so outbound calls go through `httpRequest`, which keeps no URL in its errors. Log failures by `ErrorCode` only.
- Secrets are `bindings.secret()` in `cloudflare.config.ts`; after editing it run `pnpm typecheck` to regenerate `Env`, and add a new secret to `.github/worker-secrets.env` and both `env:` blocks of `deploy.yml` (`test/workflow/deploy.spec.ts` checks this). Required bindings cannot be left unset: an optional one uses the placeholder `disabled` (see `isSet` in `common/gold/factories.ts`).
- Do not create Cloudflare resources (KV, D1, R2) or set IDs unless asked. Do not start `pnpm start:dev` to verify work; use `app.request` in tests.
- A destination (chat or group) is fixed by the server. Never let a request, a button or a Telegram update choose a chat id.
- `/telegram/webhook` is protected by the webhook secret, everything else that is not health or the favicon by `API_KEY`. Do not add public routes; a new path under `/prices` or `/notify` is covered by `app.use('/…/*', authMiddleware)`, any other new path needs its own `app.use` in `src/app.ts`.
- Adding a provider: a client in `src/lib/`, a repository, a case in `PROVIDERS`/`PROVIDER_LABEL`/`CODE`/`BUTTON_LABEL`, a line in `createGoldPrices`, tests with mocked `fetch`, then `docs/` and `README.md`.
- Every new failure case gets an `ErrorCode` and a test. A bug fix comes with a test that fails without the fix.
- List every planned change and wait for the user's confirmation before editing.
- Features go through OpenSpec ([openspec.md](openspec.md)): propose, user confirms, apply, user reviews, archive. A change that alters behaviour updates the matching capability's spec. Stop for review after each applied change.
- Update `docs/` and `README.md` in the same task when behaviour, setup, routes, bindings or secrets change.
- Done means `pnpm typecheck && pnpm build && pnpm test` pass.
