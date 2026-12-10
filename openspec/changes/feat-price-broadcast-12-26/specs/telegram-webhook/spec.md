# Spec Delta

## Purpose

A button press answers with one message.

## MODIFIED Requirements

### Requirement: Button press
The system SHALL handle a POST `/telegram/webhook` update with a `callback_query` whose `data` is a menu code (`MIHONG`, `SJC`, `DOJI`, `PNJ`, optionally with `_GROUP`) by answering the callback (`answerCallbackQuery`) and sending ONE message to the destination the code names: that provider's board with the menu buttons.

#### Scenario: Chat button
- **WHEN** Telegram posts a callback with `data` "SJC"
- **THEN** the callback is answered, one message with the SJC board and the buttons is sent to the chat, and the response status is 200

#### Scenario: Group button
- **WHEN** Telegram posts a callback with `data` "DOJI_GROUP"
- **THEN** one message with the DOJI board and the group buttons is sent to the group
