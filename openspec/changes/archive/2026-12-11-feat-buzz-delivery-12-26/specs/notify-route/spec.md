# Spec Delta

## Purpose

A destination needs the buzz key too, since messages go through buzz.

## MODIFIED Requirements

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
