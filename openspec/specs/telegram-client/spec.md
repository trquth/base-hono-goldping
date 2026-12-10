# telegram-client Specification

## Purpose

The Telegram Bot API calls the Worker makes (`src/lib/telegram.ts`), one function per method, with failures that never expose the bot token.

## Requirements

### Requirement: Send a message
The system SHALL send a message with `sendMessage(credentials, chatId, html, buttons?)` as a POST to the Bot API method `sendMessage` with `parse_mode` "HTML" and `disable_web_page_preview` true, adding one row of inline buttons (`text`, `callback_data`) when buttons are given and no keyboard otherwise.

#### Scenario: Message without buttons
- **WHEN** a service calls `sendMessage` with a chat id and HTML only
- **THEN** Telegram receives `chat_id`, `text`, `parse_mode: "HTML"` and `disable_web_page_preview: true` and no `reply_markup`

#### Scenario: Message with buttons
- **WHEN** a service calls `sendMessage` with the buttons MIHONG, SJC and PNJ
- **THEN** `reply_markup.inline_keyboard` holds one row of three buttons whose `callback_data` are those codes

### Requirement: Webhook methods
The system SHALL stop a pressed button's spinner with `answerCallbackQuery`, register the webhook with `setWebhook(url, secretToken)` sending `secret_token` and `allowed_updates: ["callback_query"]`, and read `getWebhookInfo` as `{ url, pendingUpdateCount, lastErrorMessage }` (`""`, 0 and null when Telegram omits them).

#### Scenario: Answer a callback
- **WHEN** the webhook handles a button press with callback id "abc"
- **THEN** Telegram receives `answerCallbackQuery` with `callback_query_id` "abc"

#### Scenario: Register the webhook
- **WHEN** `setWebhook` is called with a URL and the webhook secret
- **THEN** Telegram receives that `url`, `secret_token` and `allowed_updates: ["callback_query"]`

#### Scenario: Read the webhook info
- **WHEN** Telegram answers `getWebhookInfo` with no URL and no error
- **THEN** the result is `{ url: "", pendingUpdateCount: 0, lastErrorMessage: null }`

### Requirement: Telegram failures
The system SHALL turn every failed Bot API call (network error, timeout, non-JSON answer or `ok` not true) into status 502, code `TELEGRAM_ERROR` and the message "Could not reach Telegram.", adding `retryAfterSeconds` when Telegram answers 429 with `retry_after`, and SHALL never put the bot token in an error, log or response.

#### Scenario: Rate limited
- **WHEN** Telegram answers `{ ok: false, error_code: 429, parameters: { retry_after: 7 } }`
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with `retryAfterSeconds` 7
- **AND** the error does not contain the bot token

#### Scenario: Network failure
- **WHEN** Telegram cannot be reached
- **THEN** the call throws a 502 `TELEGRAM_ERROR` with the message "Could not reach Telegram."

### Requirement: Escape HTML
The system SHALL provide `escapeHtml(text)`, which replaces `&`, `<` and `>` with `&amp;`, `&lt;` and `&gt;`, and every value put into a Telegram message SHALL go through it.

#### Scenario: Escape
- **WHEN** `escapeHtml("a < b & c > d")` is called
- **THEN** it returns "a &lt; b &amp; c &gt; d"
