# notify-route Specification

## Purpose

Sends the boards and the menu to Telegram on demand.

## Requirements

### Requirement: Send now
The system SHALL accept an authorized POST `/notify` with the JSON body `{ target?: "chat" | "group", providers?: ["mihong" | "sjc" | "doji" | "pnj", ...] }` (target defaults to `chat`, providers to all), broadcast to that destination as one message with the boards and the menu buttons, and answer status 200 with `data` `{ sent: true, target, results }`.

#### Scenario: Default target
- **WHEN** an authorized client sends POST `/notify` with `{}`
- **THEN** one message with every board and the buttons goes to the chat and the response status is 200 with `target` "chat"

#### Scenario: Some providers to the group
- **WHEN** an authorized client sends POST `/notify` with `{ "target": "group", "providers": ["sjc", "doji"] }`
- **THEN** one message with only the SJC and DOJI boards and the buttons goes to the group, and `results` has `sjc` and `doji`

### Requirement: Notify errors
The system SHALL answer status 422 `VALIDATION_ERROR` for an invalid body ("Must be chat or group.", "Must be mihong, sjc, doji or pnj.", "Name at least one provider.", "Malformed JSON."), status 503 `NOT_CONFIGURED` "Telegram <target> is not configured." when that destination has no bot token, no id or no buzz key (`NOTIFY_API_KEY`), and the broadcast's 502 errors otherwise.

#### Scenario: Unknown target
- **WHEN** an authorized client sends POST `/notify` with `{ "target": "everyone" }`
- **THEN** the response status is 422 with code `VALIDATION_ERROR` and message "Must be chat or group."

#### Scenario: Group not configured
- **WHEN** `TELEGRAM_GROUP_ID` is `disabled` and an authorized client sends POST `/notify` with `{ "target": "group" }`
- **THEN** the response status is 503 with code `NOT_CONFIGURED` and message "Telegram group is not configured."

#### Scenario: No buzz key
- **WHEN** `NOTIFY_API_KEY` is `disabled` and an authorized client sends POST `/notify` with `{ "target": "chat" }`
- **THEN** the response status is 503 with code `NOT_CONFIGURED` and message "Telegram chat is not configured."
