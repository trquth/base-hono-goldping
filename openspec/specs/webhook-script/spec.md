# webhook-script Specification

## Purpose
`pnpm webhook` (`scripts/set-webhook.sh`): activates the Telegram webhook of the deployed Worker in one command.

## Requirements

### Requirement: Activate
The system SHALL, on `pnpm webhook [worker-url] [--webhook-url <url>]`, send POST `<worker>/telegram/set-webhook` (body `{"url": <url>}` with `--webhook-url`, else `{}`), then GET `<worker>/telegram/webhook-info`, and print both answers. The Worker URL is the argument, else `WORKER_URL` from the shell or `.env`, else `https://goldping.tranquthien.workers.dev`. With `--info` it SHALL only read the webhook info.

#### Scenario: Default Worker
- **WHEN** the user runs `pnpm webhook` with no `WORKER_URL` set
- **THEN** POST `https://goldping.tranquthien.workers.dev/telegram/set-webhook` is sent with `{}`, then GET `/telegram/webhook-info`, and both answers are printed

#### Scenario: Info only
- **WHEN** the user runs `pnpm webhook --info`
- **THEN** only GET `/telegram/webhook-info` is sent

#### Scenario: Non-https webhook URL
- **WHEN** the user runs `pnpm webhook --webhook-url http://x.example.com`
- **THEN** nothing is sent and the script exits 2 with "the webhook URL must be https"

### Requirement: Key handling
The system SHALL read `API_KEY` from the shell, else from `.env` (read with grep, never sourced), pass the `Authorization: Bearer` header to curl through stdin so the key is never a command-line argument, and never print it. Without a key it SHALL exit 2 with "API_KEY is not set: add it to .env (the same value as the GitHub secret API_KEY)." before sending anything.

#### Scenario: No key
- **WHEN** `API_KEY` is neither in the shell nor in `.env`
- **THEN** nothing is sent and the script exits 2 with that message

#### Scenario: Key not shown
- **WHEN** the script runs
- **THEN** the key appears neither in its output nor in the curl command line

### Requirement: Failures
The system SHALL exit 1 when either call does not answer 200, with a hint: 401 "the API_KEY in .env differs from the Worker's (GitHub secret API_KEY); make them the same and redeploy", 503 "TELEGRAM_BOT_TOKEN or TELEGRAM_WEBHOOK_SECRET is not set on the Worker", 422 "the webhook URL must be https", 502 "Telegram did not answer; try again", and no answer "could not reach the Worker; check the URL and that it is deployed".

#### Scenario: Wrong key
- **WHEN** the Worker answers POST `/telegram/set-webhook` with 401
- **THEN** the script exits 1 and names the API_KEY mismatch

#### Scenario: Delivery error on file
- **WHEN** the webhook info has a non-null `lastErrorMessage`
- **THEN** the script warns "Telegram reports a delivery error (lastErrorMessage above)."
