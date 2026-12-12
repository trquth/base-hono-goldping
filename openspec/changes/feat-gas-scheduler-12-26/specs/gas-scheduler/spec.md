# Spec Delta

## Purpose
Change the times at which the Apps Script pushes the prices.

## MODIFIED Requirements

### Requirement: Scheduled push
The system SHALL, on each run of `pushPrices`, send POST `<WORKER_URL>/notify` with the JSON body `{"target":"chat"}` and `Authorization: Bearer <API_KEY>`, and log the per-provider `results` on status 200. `installTriggers` SHALL create one daily time trigger for `pushPrices` per entry of `SCHEDULE` (default 07:00, 13:30 and 20:00), at that hour and near that minute, in the time zone `Asia/Ho_Chi_Minh`.

#### Scenario: Push
- **WHEN** a `pushPrices` trigger fires and the Worker answers 200
- **THEN** one message with every board and the buttons is sent to the chat and the results are logged

#### Scenario: Install triggers
- **WHEN** the owner runs `installTriggers` with `SCHEDULE` 07:00, 13:30 and 20:00
- **THEN** the project has exactly three `pushPrices` triggers, at 07:00, 13:30 and 20:00 Vietnam time (Apps Script fires each within about 15 minutes after its minute)

#### Scenario: Rerun
- **WHEN** the owner runs `installTriggers` again
- **THEN** the old `pushPrices` triggers are removed first, so none is duplicated
