# api-key-generator Specification

## Purpose

`pnpm generate:key` (`scripts/generate-api-key.mjs`): a new random `API_KEY` for `.env` and the GitHub secret.

## Requirements

### Requirement: Generate a key
The system SHALL print one new key made of 32 random bytes from `node:crypto` encoded as base64url, which is 43 characters of `A-Z a-z 0-9 - _` with no `+`, `/` or `=`, and SHALL write it nowhere.

#### Scenario: New key
- **WHEN** the user runs `pnpm generate:key`
- **THEN** one line of 43 base64url characters is printed
- **AND** no file is created or changed

#### Scenario: Different each time
- **WHEN** the user runs `pnpm generate:key` twice
- **THEN** the two keys differ

#### Scenario: From the menu
- **WHEN** the user runs `pnpm manage key`
- **THEN** a new key is printed with "Paste it into .env and the GitHub secret API_KEY, then deploy."
