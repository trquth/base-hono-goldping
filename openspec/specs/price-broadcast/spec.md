# price-broadcast Specification

## Purpose

Turns boards into Telegram messages and sends them, followed by the menu whose buttons ask for one board again.

## Requirements

### Requirement: Board message
The system SHALL send each board as one Telegram HTML message in a quote block: the bold title "🎉 GIA VANG <PROVIDER LABEL IN CAPITALS> (<updatedAt>)" (no date part when `updatedAt` is null), a blank line, then per quote "<emoji> <b><label></b>" and "<i>Mua vao</i>: <b><buy></b>    <i>Ban ra</i>: <b><sell></b>", numbers with `,` thousands separators and `_` for a missing price. Every interpolated value SHALL be HTML-escaped.

#### Scenario: Board text
- **WHEN** the SJC board with `updatedAt` "09/12/2026" and quote "SJC" 150000000 / 152000000 is sent
- **THEN** the message contains "🎉 GIA VANG SJC (09/12/2026)" and "<b>150,000,000</b>"

#### Scenario: Missing price
- **WHEN** a quote has `buy` null
- **THEN** its buy is shown as `_`

### Requirement: Menu
The system SHALL follow the boards with the menu "Xem gia <b>VANG</b> hom nay tai" (chat) or "Xem gia <b>VANG</b> hom nay tai:" (group) and one inline button per provider: "🏆 Mi Hong", "🏅 SJC", "🎖️ PNJ", "💎 DOJI", whose `callback_data` is `MIHONG`, `SJC`, `PNJ`, `DOJI` for the chat and `MIHONG_GROUP`, `SJC_GROUP`, `PNJ_GROUP`, `DOJI_GROUP` for the group.

#### Scenario: Chat menu buttons
- **WHEN** a broadcast to the chat ends
- **THEN** the last message has the buttons with `callback_data` `MIHONG`, `SJC`, `PNJ`, `DOJI`

#### Scenario: Group menu buttons
- **WHEN** a broadcast to the group ends
- **THEN** the buttons' `callback_data` are `MIHONG_GROUP`, `SJC_GROUP`, `PNJ_GROUP`, `DOJI_GROUP`

### Requirement: Broadcast
The system SHALL send the boards of the given providers in order, then the menu; a provider that fails SHALL be logged by error code only, marked `failed` and never block the others. When every provider failed it SHALL send no menu and fail with status 502 `PROVIDER_ERROR` "No gold price provider answered.". A Telegram failure SHALL stop the broadcast with status 502 `TELEGRAM_ERROR` "Could not reach Telegram." (with `Retry-After` when Telegram rate-limits).

#### Scenario: One provider fails
- **WHEN** a broadcast runs and Mi Hong fails
- **THEN** the SJC and PNJ boards and the menu are sent and the results are `{ mihong: "failed", sjc: "sent", pnj: "sent" }`

#### Scenario: All providers fail
- **WHEN** a broadcast runs and every provider fails
- **THEN** nothing is sent and it fails with 502 `PROVIDER_ERROR`
