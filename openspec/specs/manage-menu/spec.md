# manage-menu Specification

## Purpose

`pnpm manage` (`scripts/manage.sh`): one menu over the everyday commands. It only calls the existing pnpm scripts and `scripts/release.sh`, so their own checks and confirmations still apply.

## Requirements

### Requirement: Menu and actions
The system SHALL show, with no argument, a numbered menu of the actions `dev`, `docs`, `health`, `env`, `key`, `check`, `typecheck`, `test`, `build`, `install`, `release-dry`, `release`, `webhook` and `gas`, run one chosen by number or name, return to the menu afterwards and quit on `q`; with an argument it SHALL run that one action and exit with its status.

#### Scenario: Direct action
- **WHEN** the user runs `pnpm manage check`
- **THEN** it runs `pnpm typecheck`, `pnpm test` and `pnpm build` in order, stopping at the first failure, and exits non-zero if one failed

#### Scenario: Unknown action
- **WHEN** the user runs `pnpm manage nope`
- **THEN** it lists the actions and exits 2 with "unknown action 'nope'"

#### Scenario: Help
- **WHEN** the user runs `pnpm manage help`
- **THEN** it prints "Usage: pnpm manage [action]" and every action with its label

### Requirement: Environment status without values
The system SHALL, for the `env` action, report each Worker secret (`API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_CHAT_ID`, `TELEGRAM_GROUP_ID`, `NOTIFY_API_KEY`, `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD`) as set or missing, from the shell or `.env`, and never print a value.

#### Scenario: Status
- **WHEN** the user runs `pnpm manage env` with `API_KEY` set in `.env`
- **THEN** the line for `API_KEY` says "set" and the key's value is not printed

#### Scenario: No .env
- **WHEN** there is no `.env` file
- **THEN** it warns "No .env file. Create one: cp .env.example .env"

### Requirement: Releases go through release.sh
The system SHALL run `release-dry` as `scripts/release.sh <version> --dry-run` and `release` as `scripts/release.sh <version>` after warning that it deploys to production, asking first for the version or bump with the same default as `pnpm release`.

#### Scenario: Rehearse
- **WHEN** the user picks `release-dry` and presses Enter at the version prompt
- **THEN** it runs `scripts/release.sh` with the default version or bump and `--dry-run`

#### Scenario: Release
- **WHEN** the user picks `release`
- **THEN** it warns that the release pushes the tag and starts the deploy, then runs `scripts/release.sh`, which asks y/N before pushing
