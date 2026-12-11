# Coding standards

Same rules as `base-hono-buzz`, with these project specifics.

## Files and names

| Kind | File | Export |
|---|---|---|
| Route | `src/routes/x.route.ts` | `xRoute` (an `OpenAPIHono` instance) |
| Service | `src/services/x.service.ts` | named functions, no classes |
| Repository | `src/repositories/x.repository.ts` | `XRepository` (abstract) + implementations, e.g. `MiHongGoldPriceRepository` in `mihong-gold-price.repository.ts` |
| Fake | `src/common/testing/fakes.ts` | `InMemoryXRepository` |
| Client | `src/lib/x.ts` | named functions (external API clients only) |
| Shared HTTP code | `src/common/http/x.ts` | `ok`, `err`, `ErrorCode`, `validationHook`: import these, never rebuild a response or error by hand |
| Middleware | `src/common/auth/x.middleware.ts` | `xMiddleware` |
| Schema | `src/schemas/x.schema.ts` | `xSchema` |
| Test | `test/<area>/<name>.spec.ts` | |

## Services and repositories

- A service takes the abstract repositories as arguments (`broadcast(sources, notifier)`); it never imports a concrete repository, `lib/*`, `c` or `env`. (`escapeHtml` from `lib/telegram.ts` and the callback types are the only pure helpers a service may import.)
- Repositories contain no business rules, only mapping a source's response to `GoldPrices`. Routes reach them only through `c.var`.
- Tests inject fakes with `createApp({ prices, notifiers, webhook })`.

## Routes

- Define every route with `createRoute` and register it with `.openapi(route, handler)` on an `OpenAPIHono<AppEnv>({ defaultHook: validationHook })`; the schema (`src/schemas/`) is the validation and the docs. Add `security: [{ Bearer: [] }]` to protected routes.
- The one exception is `favicon.route.ts`: it serves an image, so it is a plain `Hono` with no envelope and no OpenAPI entry. Do not add other non-envelope routes without a reason as strong.
- Return through `ok(c, data, status)`; never build a failure body by hand. Throw `err(status, ErrorCode.X, 'Message.')`; `app.onError` shapes the body.
- Every new failure case gets an `ErrorCode` (if none fits) and a test.

## TypeScript

- ESM, strict, `types: []` (no Node globals; Web APIs only). Relative imports include the extension. `import type` for types. No `any` in `src/`.
- Dependencies must be Workers-compatible.

## Outbound HTTP

- Only through `httpRequest` (`src/common/http/http-client.ts`; `json` or `form` body, timeout, errors without the URL). A client in `src/lib/` maps failures to an `AppError` and never lets a raw fetch error escape.
- Telegram: messages are sent through buzz (`lib/buzz.ts`, `sendTelegramMessage`); the Bot API calls left (answer a button, the webhook) are one function per method in `lib/telegram.ts`. The bot token is in the Bot API URL and in buzz's request body, so it never appears in an error, log or response.
- Messages are Telegram HTML built by a service with every interpolated value escaped (`escapeHtml`).

## Tooling

- pnpm. `pnpm typecheck`, `pnpm build`, `pnpm test` (Vitest, `test/**/*.spec.ts`). A test never calls a real provider or Telegram: mock `fetch` (`test/helpers.ts`) or use the fakes.
- Done means `pnpm typecheck && pnpm build && pnpm test` pass.
