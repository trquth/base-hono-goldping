# gas-deploy Specification

## Purpose
GitHub Actions pushes the Apps Script in `gas/` to its Apps Script project, so the editor never has to be updated by hand.

## Requirements

### Requirement: Push on request
The system SHALL run the workflow "Push Apps Script" (`.github/workflows/gas.yml`) only when started on `main`: by `pnpm gas:push` (`scripts/push-gas.sh`, which calls `gh workflow run gas.yml --ref main`) or from the Actions tab. It SHALL push `gas/` with `npx --yes @google/clasp@3.4.1 push --force`, sending only `Code.gs` and `appsscript.json` (`gas/.claspignore`).

#### Scenario: Started by the script
- **WHEN** the user runs `pnpm gas:push`
- **THEN** the workflow runs on `main` and pushes `Code.gs` and `appsscript.json` to the Apps Script project named by `GAS_SCRIPT_ID`

#### Scenario: Other change
- **WHEN** a commit on `main` changes `gas/Code.gs` and nobody starts the workflow
- **THEN** the workflow does not run

#### Scenario: GitHub CLI missing
- **WHEN** the user runs `pnpm gas:push` without the GitHub CLI
- **THEN** the script exits 2 with "the GitHub CLI is not installed: brew install gh, then gh auth login"

### Requirement: Version stamp
The system SHALL, before each push, replace `var VERSION = 'dev';` in `gas/Code.gs` with `package.json`'s version, and stop the job when the placeholder is missing. The script SHALL log that version with each push, and `checkSetup` SHALL log it next to the Worker's version from GET `/health`.

#### Scenario: Stamped push
- **WHEN** the workflow runs with `package.json` at 0.1.1
- **THEN** the pushed `Code.gs` has `var VERSION = '0.1.1';` and `pushPrices` logs "v0.1.1 sent to chat: ..."

### Requirement: Push report
The system SHALL, before pushing, log the version, the files clasp will push (`clasp status`) and the editor link `https://script.google.com/d/<GAS_SCRIPT_ID>/edit` with the Script ID's last 6 characters (only when the id is a repository variable, since a secret is masked), warn when a secret of the same name masks it, and write them to the job summary.

#### Scenario: Where it went
- **WHEN** the workflow runs with the repository variable `GAS_SCRIPT_ID` set
- **THEN** the log and the job summary show the version, `Code.gs` and `appsscript.json`, and the editor link of that project

#### Scenario: Masked id
- **WHEN** `GAS_SCRIPT_ID` is saved both as a variable and as a secret
- **THEN** the run warns to delete the secret, because GitHub masks the id as `***`

### Requirement: Push failure hints
The system SHALL, when the push fails, print a hint for the cause and fail the job: a login without the needed scopes or an expired one, the Apps Script API turned off, or an unknown Script ID.

#### Scenario: Missing scopes
- **WHEN** clasp answers "Request had insufficient authentication scopes"
- **THEN** the job fails with the hint to run clasp login again and update `CLASPRC_JSON`

### Requirement: Credentials
The system SHALL take the clasp credentials from the repository secret `CLASPRC_JSON` and the script id from `GAS_SCRIPT_ID`, a repository variable or else a repository secret (spaces trimmed), stop with an error naming each one that is missing, write the credentials owner-only to `~/.clasprc.json` without printing them, give the secret to no other step, and remove the file at the end of the job even when the push fails.

#### Scenario: Missing settings
- **WHEN** `CLASPRC_JSON` or `GAS_SCRIPT_ID` is not set
- **THEN** the job fails before pushing, naming the missing one

#### Scenario: Cleanup
- **WHEN** the push fails
- **THEN** `~/.clasprc.json` is still removed

### Requirement: Push report to Telegram
The system SHALL report every run of "Push Apps Script" to Telegram through base-hono-buzz's reusable `notify.yml` (POST `/notify/telegram/build` on `https://buzz.tranquthien.workers.dev`, secret `NOTIFY_API_KEY`), as project "Gold Ping · Apps Script": on success with "Pushed Code.gs and appsscript.json, v<version>" and the editor link, on failure with the stage "Push gas/ to Apps Script". Without `NOTIFY_API_KEY` the report is skipped and the run still succeeds.

#### Scenario: Success
- **WHEN** the push of version 0.1.1 succeeds
- **THEN** Telegram gets a success report with "Pushed Code.gs and appsscript.json, v0.1.1" and the editor link

#### Scenario: Failure
- **WHEN** the push fails
- **THEN** Telegram gets a failure report naming the stage "Push gas/ to Apps Script"
