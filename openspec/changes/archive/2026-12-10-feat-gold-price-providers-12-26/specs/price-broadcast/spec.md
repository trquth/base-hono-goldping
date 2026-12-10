# Spec Delta

## Purpose

The menu gets a DOJI button.

## MODIFIED Requirements

### Requirement: Menu
The system SHALL follow the boards with the menu "Xem gia <b>VANG</b> hom nay tai" (chat) or "Xem gia <b>VANG</b> hom nay tai:" (group) and one inline button per provider: "🏆 Mi Hong", "🏅 SJC", "🎖️ PNJ", "💎 DOJI", whose `callback_data` is `MIHONG`, `SJC`, `PNJ`, `DOJI` for the chat and `MIHONG_GROUP`, `SJC_GROUP`, `PNJ_GROUP`, `DOJI_GROUP` for the group.

#### Scenario: Chat menu buttons
- **WHEN** a broadcast to the chat ends
- **THEN** the last message has the buttons with `callback_data` `MIHONG`, `SJC`, `PNJ`, `DOJI`

#### Scenario: Group menu buttons
- **WHEN** a broadcast to the group ends
- **THEN** the buttons' `callback_data` are `MIHONG_GROUP`, `SJC_GROUP`, `PNJ_GROUP`, `DOJI_GROUP`
