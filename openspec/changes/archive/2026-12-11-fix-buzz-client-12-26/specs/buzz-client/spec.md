# Spec Delta

## Purpose

Buzz is reachable from the Worker, and a failure says what buzz answered.

## ADDED Requirements

### Requirement: Reach buzz from a Worker
The system SHALL set the compatibility flag `global_fetch_strictly_public` in `cloudflare.config.ts`, because goldping and buzz share the `tranquthien.workers.dev` zone and Cloudflare otherwise refuses a Worker's fetch to another Worker on the same zone with error 1042.

#### Scenario: Flag set
- **WHEN** `cloudflare.config.ts` is read
- **THEN** its `compatibilityFlags` contain `global_fetch_strictly_public`

## MODIFIED Requirements

### Requirement: Buzz failures
The system SHALL turn every failed buzz call (network error, timeout, non-JSON answer, a non-2xx status such as 401, 422 or 502, or `success` not true) into status 502, code `TELEGRAM_ERROR` and the message "Could not reach Telegram.", adding `retryAfterSeconds` when buzz's error has it, `upstreamStatus` (buzz's HTTP status) whenever buzz answered, and `upstreamCode` when buzz's `error.code` is 1 to 40 of `A-Z` and `_`, and SHALL never put the bot token, the buzz key or the chat id in an error, log or response.

#### Scenario: Rate limited
- **WHEN** buzz answers 502 `{ success: false, error: { code: "TELEGRAM_ERROR", retryAfterSeconds: 7 } }`
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with `retryAfterSeconds` 7, `upstreamStatus` 502 and `upstreamCode` "TELEGRAM_ERROR"

#### Scenario: Wrong key
- **WHEN** buzz answers 401 `UNAUTHORIZED`
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with the message "Could not reach Telegram.", `upstreamStatus` 401 and `upstreamCode` "UNAUTHORIZED"
- **AND** the error contains neither the bot token nor the buzz key

#### Scenario: Cloudflare error page
- **WHEN** the call gets a non-JSON 403 page instead of buzz's answer
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with `upstreamStatus` 403 and no `upstreamCode`

#### Scenario: Buzz unreachable
- **WHEN** buzz cannot be reached
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with the message "Could not reach Telegram." and no `upstreamStatus`
