# Spec Delta

## Purpose

A broadcast is one message: the boards, restyled with emojis and prices in millions, with the menu buttons attached and no separate menu message. Providers are ordered mihong, sjc, doji, pnj.

## MODIFIED Requirements

### Requirement: Board message
The system SHALL format each board as a Telegram HTML quote block: the bold title "<n>. GIÁ VÀNG <PROVIDER LABEL IN CAPITALS>" (n the board's number in the message: 1, 2, 3...; no icon), then on the same line " · <updatedAt>" when set, then directly below per quote "<emoji> <b><label></b>" and "<i>Mua</i> <b><buy></b> · <i>Bán</i> <b><sell></b>". Prices SHALL be in millions: decimal comma, at most 2 decimals, thousands dot, " tr" (134800000 → "134,8 tr"), "—" when missing. Boards in one message are separated by a blank line. Every value is HTML-escaped.

#### Scenario: Board text
- **WHEN** the SJC board with `updatedAt` "09/12/2026" and quote "SJC" 150000000 / 152000000 is sent
- **THEN** the message contains "<b>1. GIÁ VÀNG SJC</b> · 09/12/2026" and "<i>Mua</i> <b>150 tr</b> · <i>Bán</i> <b>152 tr</b>"

#### Scenario: Missing price
- **WHEN** a quote has `buy` null
- **THEN** its buy is shown as "—"

#### Scenario: Numbered boards
- **WHEN** a message holds the Mi Hong and SJC boards
- **THEN** their titles start with "1. GIÁ VÀNG MI HONG" and "2. GIÁ VÀNG SJC"
- **AND** a blank line separates the two boards

#### Scenario: Millions
- **WHEN** a price is 136350000 or 1234500000
- **THEN** it is shown as "136,35 tr" or "1.234,5 tr"

### Requirement: Menu
The system SHALL attach to every message of boards one row of inline buttons, one per provider: "🏆 Mi Hong", "🏅 SJC", "💎 DOJI", "🎖️ PNJ", whose `callback_data` is `MIHONG`, `SJC`, `DOJI`, `PNJ` for the chat and `MIHONG_GROUP`, `SJC_GROUP`, `DOJI_GROUP`, `PNJ_GROUP` for the group. It SHALL NOT send a separate menu message.

#### Scenario: Chat menu buttons
- **WHEN** a broadcast to the chat is sent
- **THEN** its one message has the buttons with `callback_data` `MIHONG`, `SJC`, `DOJI`, `PNJ`
- **AND** no "Xem gia VANG hom nay tai" message is sent

#### Scenario: Group menu buttons
- **WHEN** a broadcast to the group is sent
- **THEN** the buttons' `callback_data` are `MIHONG_GROUP`, `SJC_GROUP`, `DOJI_GROUP`, `PNJ_GROUP`

### Requirement: Broadcast
The system SHALL fetch the given providers, then send ONE message with the boards that answered, in provider order, and the menu buttons; a provider that fails SHALL be logged by error code only, marked `failed`, left out of the message and never block the others. When every provider failed it SHALL send nothing and fail with status 502 `PROVIDER_ERROR` "No gold price provider answered.". A Telegram failure SHALL fail with status 502 `TELEGRAM_ERROR` "Could not reach Telegram." (with `Retry-After` when Telegram rate-limits).

#### Scenario: One provider fails
- **WHEN** a broadcast runs and Mi Hong fails
- **THEN** one message with the SJC, DOJI and PNJ boards and the buttons is sent, and the results are `{ mihong: "failed", sjc: "sent", doji: "sent", pnj: "sent" }`

#### Scenario: All providers fail
- **WHEN** a broadcast runs and every provider fails
- **THEN** nothing is sent and it fails with 502 `PROVIDER_ERROR`
