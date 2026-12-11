# Spec Delta

## Purpose

The environment status lists the buzz key.

## MODIFIED Requirements

### Requirement: Environment status without values
The system SHALL, for the `env` action, report each Worker secret (`API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_CHAT_ID`, `TELEGRAM_GROUP_ID`, `NOTIFY_API_KEY`, `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD`) as set or missing, from the shell or `.env`, and never print a value.

#### Scenario: Status
- **WHEN** the user runs `pnpm manage env` with `API_KEY` set in `.env`
- **THEN** the line for `API_KEY` says "set" and the key's value is not printed

#### Scenario: No .env
- **WHEN** there is no `.env` file
- **THEN** it warns "No .env file. Create one: cp .env.example .env"
