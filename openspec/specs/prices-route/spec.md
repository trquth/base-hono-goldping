# prices-route Specification

## Purpose

Returns the current boards as JSON, for checks and other apps.

## Requirements

### Requirement: All prices
The system SHALL answer an authorized GET `/prices` with status 200 and `data` `{ prices, failed }`: the boards of every provider that answered, in the order mihong, sjc, doji, pnj, and the providers that failed. Each quote carries `buyChange` and `sellChange` (VND or null) against the saved prices, saving the prices (`price-changes`). When no provider answered it SHALL answer status 502 with code `PROVIDER_ERROR`, the message "No gold price provider answered." and `providers`.

#### Scenario: Every provider answers
- **WHEN** an authorized client sends GET `/prices` and all sources answer
- **THEN** the response status is 200 with four boards and `failed` empty

#### Scenario: One provider fails
- **WHEN** an authorized client sends GET `/prices` and SJC fails
- **THEN** the response status is 200, `prices` has the other three boards and `failed` is `["sjc"]`

#### Scenario: Every provider fails
- **WHEN** an authorized client sends GET `/prices` and no source answers
- **THEN** the response status is 502 with code `PROVIDER_ERROR` and message "No gold price provider answered."

### Requirement: One provider
The system SHALL answer an authorized GET `/prices/{provider}` (`mihong`, `sjc`, `doji` or `pnj`) with status 200 and that board (its quotes carrying `buyChange` and `sellChange`, saving the prices), status 502 `PROVIDER_ERROR` when that source fails, and status 422 `VALIDATION_ERROR` with the message "Must be mihong, sjc, doji or pnj." for any other name.

#### Scenario: One board
- **WHEN** an authorized client sends GET `/prices/doji`
- **THEN** the response status is 200 and `data.provider` is "doji"

#### Scenario: Unknown provider
- **WHEN** an authorized client sends GET `/prices/abc`
- **THEN** the response status is 422 with code `VALIDATION_ERROR` and message "Must be mihong, sjc, doji or pnj."

#### Scenario: Changes in the board
- **WHEN** an authorized client sends GET `/prices/mihong` after Mi Hong's SJC buy rose by 500000
- **THEN** `data.quotes[0].buyChange` is 500000
