# Tasks

## 1. Fix

- [x] 1.1 `compatibilityFlags: ['global_fetch_strictly_public']` in `cloudflare.config.ts`; `pnpm typecheck`
- [x] 1.2 `sendTelegramMessage` (`src/lib/buzz.ts`): `upstreamStatus` and `upstreamCode` on a failure buzz answered

## 2. Tests

- [x] 2.1 `test/config.spec.ts`: the flag is set (fails without the fix)
- [x] 2.2 `test/lib/buzz.spec.ts`: 401, 403 page, 429 relay, a free-text `error.code` dropped, unreachable without upstream fields, no secret in any error

## 3. Docs and checks

- [x] 3.1 Docs: `docs/architecture.md`, `docs/deployment.md`, `README.md`
- [x] 3.2 `pnpm typecheck && pnpm build`
