# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Gold Ping

A Hono app on Cloudflare Workers, converted from the Google Apps Script project `gold-prices`. It fetches Vietnam gold prices (Mi Hong, SJC, PNJ, DOJI) and sends them to Telegram: on a daily cron, on demand through an API, and when someone presses a button of the bot's menu (Telegram webhook). Structure and tooling follow `base-hono-buzz`.

@docs/README.md
@docs/architecture.md
@docs/coding-standards.md
@docs/ai-instructions.md
@docs/deployment.md
@docs/openspec.md
@AGENTS.md

## Commands

This project uses **pnpm**; `AGENTS.md` writes commands for npm, so translate them.

- `pnpm install`
- `pnpm typecheck`: `cf workers types && tsc`; also regenerates `.cloudflare/types` (`Env`), so run it after editing `cloudflare.config.ts`
- `pnpm build`: `cf build`
- `pnpm run deploy`: `cf deploy` (plain `pnpm deploy` is a different built-in pnpm command)
- `pnpm start:dev`: `cf dev`, humans only
- `pnpm test`: Vitest (`vitest run`), including `test/workflow/deploy.spec.ts`, which checks `deploy.yml` and `.github/worker-secrets.env` against `cloudflare.config.ts`; a single file: `pnpm test test/lib/telegram.spec.ts`; a single test: add `-t "<name>"`
- `pnpm generate:key`: print a new random `API_KEY` (writes nothing)
- `pnpm webhook [url] [--info]`: activate the Telegram webhook on the deployed Worker (`scripts/set-webhook.sh`). It changes the live bot's webhook: run it only when the user asks
- `pnpm release [patch|minor|major|x.y.z] [--dry-run]`: bumps, commits, tags and pushes main and the tag, which deploys (`scripts/release.sh`). Never run it without `--dry-run` unless the user asked: it pushes to origin
- `pnpm manage [action]`: interactive menu over the commands above (`scripts/manage.sh`)
- No linter is configured yet.

## Rules

1. **Read the rule files above that touch your task before you start.**
2. **Keep them true.** If a task changes the architecture, coding rules, bindings or deployment, update the matching file in `docs/` as part of the task.
3. **Keep `README.md` current** whenever setup, commands, env vars or routes change.
