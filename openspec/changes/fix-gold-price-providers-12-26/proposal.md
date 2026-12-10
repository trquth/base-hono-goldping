# Proposal

## Why

GET `/prices/mihong` and GET `/prices/sjc` answer 502 `PROVIDER_ERROR`: both sources changed (checked on 2026-12-10).

- Mi Hong removed `mihong.vn/api/v1/gold/prices/current` (404). Its new site reads `https://api.mihong.com/v1/gold-prices?market=domestic`, a bare JSON array with the same item fields, and needs no session cookie.
- `sjc.com.vn` now answers every automated request, its home page included, with a Cloudflare bot challenge (403 "Just a moment..."). We do not work around it. 24h.com.vn's gold page (`https://www.24h.com.vn/gia-vang-hom-nay-c425.html`, allowed by its robots.txt) publishes the SJC price as plain HTML.

## What Changes

- Mi Hong: new URL, bare-array response, no `Cookie`, `referer` or `x-requested-with` header. The mapping (SJC and code 999, x10) is unchanged.
- SJC: read the `data-seach="sjc"` row of the 24h page (today's buy and sell, thousands of VND, x1000) and its "Hôm nay (dd/mm/yyyy)" date. The board has one quote, "SJC", instead of "SJC HCM" and "SJC Mien Tay". The provider id, label, menu button and callback codes stay the same, so old menu messages keep working.
- `httpRequest` gets a `text` option that returns the body unparsed, for HTML pages.
- **BREAKING (config)**: the `MIHONG_COOKIE` secret is removed from `cloudflare.config.ts`, `.env.example`, `.github/worker-secrets.env` and `deploy.yml`. Delete the GitHub repository secret.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gold-price-providers`: Mi Hong and SJC sources.

## Impact

- `src/lib/mihong.ts`, `src/lib/sjc.ts`, `src/common/http/http-client.ts`, `src/repositories/mihong-gold-price.repository.ts`, `src/repositories/sjc-gold-price.repository.ts`, `src/common/gold/factories.ts`, `src/app.ts`, `src/scheduled.ts`.
- `cloudflare.config.ts`, `.env.example`, `.github/worker-secrets.env`, `.github/workflows/deploy.yml`, `scripts/manage.sh`.
- Tests: `test/repositories/gold-price.spec.ts`, `test/lib/factories.spec.ts`, `test/workflow/deploy.spec.ts`.
- Docs: `docs/architecture.md`, `docs/deployment.md`, `docs/ai-instructions.md`, `README.md`.
