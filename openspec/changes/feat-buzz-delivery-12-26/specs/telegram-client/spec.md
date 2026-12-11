# Spec Delta

## Purpose

Messages are sent through buzz (`buzz-client`); the Bot API calls left are the webhook methods.

## REMOVED Requirements

### Requirement: Send a message
**Reason**: messages are sent through buzz's `POST /notify/telegram/messages`.
**Migration**: `sendTelegramMessage` in `src/lib/buzz.ts` (`buzz-client`).

## MODIFIED Requirements

### Requirement: Telegram failures
The system SHALL turn every failed Bot API call (network error, timeout, non-JSON answer or `ok` not true) into status 502, code `TELEGRAM_ERROR` and the message "Could not reach Telegram.", adding `retryAfterSeconds` when Telegram answers 429 with `retry_after`, and SHALL never put the bot token in an error, log or response.

#### Scenario: Rate limited
- **WHEN** Telegram answers `answerCallbackQuery` with `{ ok: false, error_code: 429, parameters: { retry_after: 7 } }`
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with `retryAfterSeconds` 7
- **AND** the error does not contain the bot token

#### Scenario: Network failure
- **WHEN** Telegram cannot be reached
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with the message "Could not reach Telegram."
