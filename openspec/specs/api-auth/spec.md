# api-auth Specification

## Purpose

Keeps every route that is not public behind a secret: the bearer `API_KEY` for callers, and Telegram's secret token for the webhook.

## Requirements

### Requirement: Bearer API key
The system SHALL require `Authorization: Bearer <API_KEY>` on `/prices`, `/prices/*`, `/notify`, `/telegram/set-webhook` and `/telegram/webhook-info`, compare it in constant time, and answer every failure with status 401, code `UNAUTHORIZED` and the message "Invalid or missing API key.". An empty or unset `API_KEY` SHALL reject every request.

#### Scenario: Missing key
- **WHEN** a client sends GET `/prices` without an Authorization header
- **THEN** the response status is 401 with code `UNAUTHORIZED` and message "Invalid or missing API key."

#### Scenario: Wrong key
- **WHEN** a client sends POST `/notify` with `Authorization: Bearer wrong`
- **THEN** the response status is 401 with code `UNAUTHORIZED`

#### Scenario: Key not configured
- **WHEN** `API_KEY` is empty and a client sends GET `/prices` with any bearer key
- **THEN** the response status is 401 with code `UNAUTHORIZED`

#### Scenario: Auth before validation
- **WHEN** a client sends POST `/notify` with an invalid body and no key
- **THEN** the response status is 401, not 422

### Requirement: Webhook secret
The system SHALL accept POST `/telegram/webhook` only when the `X-Telegram-Bot-Api-Secret-Token` header equals `TELEGRAM_WEBHOOK_SECRET` (constant-time), and otherwise answer status 401 with code `UNAUTHORIZED` and the message "Invalid or missing webhook secret.". An empty or unset secret SHALL reject every call. The bearer key SHALL NOT be accepted in its place.

#### Scenario: Missing secret header
- **WHEN** a client sends POST `/telegram/webhook` without the secret header
- **THEN** the response status is 401 with code `UNAUTHORIZED` and message "Invalid or missing webhook secret."

#### Scenario: Bearer key is not enough
- **WHEN** a client sends POST `/telegram/webhook` with a valid `Authorization: Bearer <API_KEY>` and no secret header
- **THEN** the response status is 401

### Requirement: Server-fixed destinations
The system SHALL send only to the chat and group ids set in `TELEGRAM_CHAT_ID` and `TELEGRAM_GROUP_ID`; no request body, button or Telegram update SHALL choose a chat id.

#### Scenario: Caller-supplied chat id is ignored
- **WHEN** an authorized client sends POST `/notify` with `{ "chat_id": "123" }`
- **THEN** the unknown key is stripped and the boards go to the configured chat
