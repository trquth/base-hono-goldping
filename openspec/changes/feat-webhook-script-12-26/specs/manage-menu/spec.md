# Spec Delta

## Purpose

The menu can activate the Telegram webhook.

## MODIFIED Requirements

### Requirement: Menu and actions
The system SHALL show, with no argument, a numbered menu of the actions `dev`, `docs`, `health`, `env`, `key`, `check`, `typecheck`, `test`, `build`, `install`, `release-dry`, `release` and `webhook`, run one chosen by number or name, return to the menu afterwards and quit on `q`; with an argument it SHALL run that one action and exit with its status.

#### Scenario: Direct action
- **WHEN** the user runs `pnpm manage check`
- **THEN** it runs `pnpm typecheck`, `pnpm test` and `pnpm build` in order, stopping at the first failure, and exits non-zero if one failed

#### Scenario: Unknown action
- **WHEN** the user runs `pnpm manage nope`
- **THEN** it lists the actions and exits 2 with "unknown action 'nope'"

#### Scenario: Help
- **WHEN** the user runs `pnpm manage help`
- **THEN** it prints "Usage: pnpm manage [action]" and every action with its label
