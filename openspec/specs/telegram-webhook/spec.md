# telegram-webhook Specification

## Purpose

Lets the bot's menu buttons work: Telegram posts each button press to the Worker, which answers with that board.

## Requirements

### Requirement: Button press
The system SHALL handle a POST `/telegram/webhook` update with a `callback_query` whose `data` is a menu code (`MIHONG`, `SJC`, `DOJI`, `PNJ`, optionally with `_GROUP`) by answering the callback (`answerCallbackQuery`) and sending ONE message to the destination the code names: that provider's board with the menu buttons.

#### Scenario: Chat button
- **WHEN** Telegram posts a callback with `data` "SJC"
- **THEN** the callback is answered, one message with the SJC board and the buttons is sent to the chat, and the response status is 200

#### Scenario: Group button
- **WHEN** Telegram posts a callback with `data` "DOJI_GROUP"
- **THEN** one message with the DOJI board and the group buttons is sent to the group

### Requirement: Always acknowledge Telegram
The system SHALL answer every authenticated POST `/telegram/webhook` with status 200 and `data` `{ received: true }`, so Telegram does not retry: unknown codes, updates without a callback and unconfigured destinations are ignored, and failures are logged by error code only.

#### Scenario: Unknown code
- **WHEN** Telegram posts a callback with `data` "OTHER" or an update without `callback_query`
- **THEN** nothing is sent and the response status is 200

#### Scenario: Provider fails
- **WHEN** Telegram posts a callback with `data` "MIHONG" and Mi Hong fails
- **THEN** the response status is still 200

### Requirement: Register the webhook
The system SHALL, on an authorized POST `/telegram/set-webhook` with an optional body `{ url }` (https only, else 422 "Must be an https URL."), register `url` or `<this Worker's origin>/telegram/webhook` with Telegram together with `TELEGRAM_WEBHOOK_SECRET`, and answer status 200 with `{ url, pendingUpdateCount, lastErrorMessage }` as Telegram reports it.

#### Scenario: Default URL
- **WHEN** an authorized client sends POST `/telegram/set-webhook` to `https://goldping.example.com` without a body
- **THEN** Telegram is given `https://goldping.example.com/telegram/webhook` and the secret, and the response status is 200

#### Scenario: Non-https URL
- **WHEN** an authorized client sends POST `/telegram/set-webhook` with `{ "url": "http://x.example.com" }`
- **THEN** the response status is 422 with code `VALIDATION_ERROR` and message "Must be an https URL."

### Requirement: Webhook info and errors
The system SHALL answer an authorized GET `/telegram/webhook-info` with the same `{ url, pendingUpdateCount, lastErrorMessage }`. Both webhook admin routes SHALL answer status 503 `NOT_CONFIGURED` "The Telegram bot is not configured." without a bot token and webhook secret, and 502 `TELEGRAM_ERROR` when Telegram fails.

#### Scenario: Bot not configured
- **WHEN** `TELEGRAM_BOT_TOKEN` is `disabled` and an authorized client sends GET `/telegram/webhook-info`
- **THEN** the response status is 503 with code `NOT_CONFIGURED` and message "The Telegram bot is not configured."
