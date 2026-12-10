# gas-scheduler Specification

## Purpose
A Google Apps Script project in `gas/` that pushes the prices to the Telegram chat several times a day by calling the Worker's API.

## Requirements

### Requirement: Scheduled push
The system SHALL, on each run of `pushPrices`, send POST `<WORKER_URL>/notify` with the JSON body `{"target":"chat"}` and `Authorization: Bearer <API_KEY>`, and log the per-provider `results` on status 200. `installTriggers` SHALL create one daily time trigger for `pushPrices` per hour in `HOURS` (default 11, 14, 17), in the time zone `Asia/Ho_Chi_Minh`.

#### Scenario: Push
- **WHEN** a `pushPrices` trigger fires and the Worker answers 200
- **THEN** one message with every board and the buttons is sent to the chat and the results are logged

#### Scenario: Install triggers
- **WHEN** the owner runs `installTriggers` with `HOURS` [11, 14, 17]
- **THEN** the project has exactly three `pushPrices` triggers, at 11, 14 and 17 h Vietnam time

#### Scenario: Rerun
- **WHEN** the owner runs `installTriggers` again
- **THEN** the old `pushPrices` triggers are removed first, so none is duplicated

### Requirement: Secrets in Script Properties
The system SHALL read `API_KEY` (required) and `WORKER_URL` (optional, default `https://goldping.tranquthien.workers.dev`) from Script Properties, never from the code, and SHALL never log the key. Without `API_KEY` a run SHALL fail with "API_KEY is not set: add it under Project Settings → Script Properties." before sending anything.

#### Scenario: Key missing
- **WHEN** `pushPrices` or `checkSetup` runs without the `API_KEY` property
- **THEN** it fails with that message and no request is sent

#### Scenario: Setup check
- **WHEN** the owner runs `checkSetup`
- **THEN** GET `/health` and GET `/prices` are called, their statuses are logged, and nothing is sent to Telegram

### Requirement: Push failures
The system SHALL, when POST `/notify` does not answer 200, log the status, the error `code` and a hint (401: the key differs from the Worker's; 503: Telegram chat not configured; 502: no provider answered or Telegram failed), never the key, and then throw, so the run is marked failed and Apps Script notifies the owner.

#### Scenario: Wrong key
- **WHEN** the Worker answers 401 `UNAUTHORIZED`
- **THEN** the log says the key differs from the Worker's and the run fails
