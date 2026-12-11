# Spec Delta

## Purpose

The quote line shows how each price moved.

## MODIFIED Requirements

### Requirement: Board message
The system SHALL format each board as a Telegram HTML quote block: the bold title "<n>. GIÁ VÀNG <PROVIDER LABEL IN CAPITALS>" (n the board's number in the message: 1, 2, 3...; no icon), then on the same line " · <updatedAt>" when set, then directly below per quote "<emoji> <b><label></b>" and "<i>Mua</i> <b><buy></b>[ (<buy change>)] · <i>Bán</i> <b><sell></b>[ (<sell change>)]", a change being shown only when the price differs from its last different value (`price-changes`). Boards in one message are separated by a blank line. Every value is HTML-escaped.

#### Scenario: Board text
- **WHEN** the SJC board with `updatedAt` "09/12/2026" and quote "SJC" 150000000 / 152000000 is sent
- **THEN** the message contains "<b>1. GIÁ VÀNG SJC</b> · 09/12/2026" and "<i>Mua</i> <b>150 tr</b> · <i>Bán</i> <b>152 tr</b>"

#### Scenario: Numbered boards
- **WHEN** a message holds the Mi Hong and SJC boards
- **THEN** their titles start with "1. GIÁ VÀNG MI HONG" and "2. GIÁ VÀNG SJC"
- **AND** a blank line separates the two boards

#### Scenario: Board with changes
- **WHEN** the SJC board is sent after its buy rose from 149500000 to 150000000
- **THEN** the message contains "<i>Mua</i> <b>150 tr</b> (+0,5)"
