# Proposal

## Why

The user wants each board title to stand out with a 🎉.

## What Changes

- Every board title starts with "🎉 " before its number, outside the bold: "🎉 <b>1. GIÁ VÀNG SJC</b> · 09/12/2026". It applies to every message (broadcast, cron, Apps Script pushes, button presses), which share one formatter.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `price-broadcast`: the board title starts with 🎉.

## Impact

- Code: `src/services/gold-message.service.ts` (`formatGoldMessage`, `TITLE_EMOJI`).
- Tests: `test/services/gold.spec.ts`.
- Docs: `README.md`, `docs/architecture.md`.
