# Spec Delta

## Purpose

The DOJI menu button works.

## MODIFIED Requirements

### Requirement: Button press
The system SHALL handle a POST `/telegram/webhook` update with a `callback_query` whose `data` is a menu code (`MIHONG`, `SJC`, `PNJ`, `DOJI`, optionally with `_GROUP`) by answering the callback (`answerCallbackQuery`), sending that provider's board to the destination the code names, and sending the menu again.

#### Scenario: Chat button
- **WHEN** Telegram posts a callback with `data` "SJC"
- **THEN** the callback is answered, the SJC board and the menu are sent to the chat, and the response status is 200

#### Scenario: Group button
- **WHEN** Telegram posts a callback with `data` "DOJI_GROUP"
- **THEN** the DOJI board and the group menu are sent to the group
