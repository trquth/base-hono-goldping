# daily-schedule Specification

## Purpose

Posts the day's prices every morning without anyone asking.

## Requirements

### Requirement: Daily broadcast
The system SHALL run a cron trigger `0 1 * * *` (01:00 UTC, 08:00 in Vietnam) that broadcasts one message with every provider's board and the menu buttons to the chat and, when `TELEGRAM_GROUP_ID` is set, to the group. A failure to one destination SHALL be logged by error code only and SHALL NOT stop the other or fail the run.

#### Scenario: Chat and group
- **WHEN** the cron fires and both destinations are configured
- **THEN** the chat and the group each get one message with every board and the buttons

#### Scenario: Group off
- **WHEN** the cron fires and `TELEGRAM_GROUP_ID` is `disabled`
- **THEN** only the chat gets the broadcast

#### Scenario: One destination fails
- **WHEN** the cron fires and sending to the group fails
- **THEN** the chat still gets its broadcast and the run does not throw
