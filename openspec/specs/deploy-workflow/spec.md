# deploy-workflow Specification

## Purpose

Deploys the Worker from GitHub on a version tag, with its secrets, and reports the result.

## Requirements

### Requirement: Release trigger
The system SHALL deploy through `.github/workflows/deploy.yml` only on a pushed tag matching `vX.Y.Z` whose commit is on `main`, or a manual run on `main`; deploys SHALL never overlap or cancel each other.

#### Scenario: Version tag
- **WHEN** the tag `v1.2.3` on a commit of `main` is pushed
- **THEN** the workflow runs verify, deploy and notify

#### Scenario: Other tags
- **WHEN** a tag `vtest`, `v1.2` or `v1.2.3-rc` is pushed
- **THEN** the workflow does not run

### Requirement: Verify then ship the same build
The system SHALL type-check, test and build in a `verify` job (frozen lockfile), and the `deploy` job (environment `production`, `https://goldping.tranquthien.workers.dev`) SHALL deploy exactly that build with `cf deploy --prebuilt --secrets-file .github/worker-secrets.env` after a dry run.

#### Scenario: Failing test
- **WHEN** `pnpm test` fails in `verify`
- **THEN** nothing is deployed

### Requirement: Worker secrets from GitHub
The system SHALL upload, with every deploy, every `bindings.secret()` of `cloudflare.config.ts`, named in `.github/worker-secrets.env` (keys only, never values) and read from the repository secret of the same name; the Cloudflare credentials SHALL be the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. A "Check deploy secrets" step SHALL stop the deploy and name each missing secret. Secrets SHALL reach only that step and the deploy step, and no step SHALL print them.

#### Scenario: Missing secret
- **WHEN** the repository secret `TELEGRAM_BOT_TOKEN` is not set
- **THEN** the deploy job fails before deploying with an error naming `TELEGRAM_BOT_TOKEN`

#### Scenario: New binding
- **WHEN** a `bindings.secret()` is added to `cloudflare.config.ts` without a line in `.github/worker-secrets.env` and the workflow's `env:` blocks
- **THEN** `test/workflow/deploy.spec.ts` fails

### Requirement: Deploy report
The system SHALL report every run's result (success, failure with the failed stage, or cancelled) to Telegram through base-hono-buzz's reusable `notify.yml` at `https://buzz.tranquthien.workers.dev`, with the repository secret `NOTIFY_API_KEY`; the report SHALL never fail the run and is skipped while that secret is unset.

#### Scenario: Failed deploy reported
- **WHEN** the deploy step fails
- **THEN** the report has status `failure` and failed stage "Deploy to Cloudflare"
