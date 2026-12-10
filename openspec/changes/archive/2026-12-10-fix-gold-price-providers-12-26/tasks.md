# Tasks

## 1. Mi Hong

- [x] 1.1 `src/lib/mihong.ts`: `fetchMiHongItems()` reads `https://api.mihong.com/v1/gold-prices?market=domestic`, accepts a non-empty array, sends only `accept`.
- [x] 1.2 `src/repositories/mihong-gold-price.repository.ts`: drop the cookie constructor; `createGoldPrices()` in `src/common/gold/factories.ts` takes no env (callers in `src/app.ts`, `src/scheduled.ts`).
- [x] 1.3 Remove `MIHONG_COOKIE` from `cloudflare.config.ts`, `.env.example`, `.github/worker-secrets.env`, `.github/workflows/deploy.yml`, `scripts/manage.sh`; `test/workflow/deploy.spec.ts` expects 8 Worker secrets.

## 2. SJC

- [x] 2.1 `src/common/http/http-client.ts`: `text` option returning the raw body; test in `test/repositories/gold-price.spec.ts`.
- [x] 2.2 `src/lib/sjc.ts`: `parseSjcRow(html)` and `fetchSjcPrice()` from the 24h page; `providerError('sjc')` when the row or prices are missing.
- [x] 2.3 `src/repositories/sjc-gold-price.repository.ts`: one quote "SJC", `updatedAt` from the page or `vietnamToday()`.

## 3. Tests, docs and gates

- [x] 3.1 `test/repositories/gold-price.spec.ts` covers every scenario of the `gold-price-providers` delta (Mi Hong array, failures; SJC row, date fallback, challenge page, missing row).
- [x] 3.2 Live check of the three providers through the repositories.
- [x] 3.3 Docs: `docs/architecture.md` (provider table, changes from the Apps Script), `docs/deployment.md`, `docs/ai-instructions.md`, `README.md`.
- [x] 3.4 `openspec validate --all --strict`, `pnpm typecheck && pnpm build && pnpm test`.
