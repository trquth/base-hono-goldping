# Spec Delta

## Purpose
Make the two settings of "Push Apps Script" visible in `.env.example`.

## MODIFIED Requirements

### Requirement: Credentials
The system SHALL take the clasp credentials from the repository secret `CLASPRC_JSON` and the script id from `GAS_SCRIPT_ID`, a repository variable or else a repository secret (spaces trimmed), stop with an error naming each one that is missing, write the credentials owner-only to `~/.clasprc.json` without printing them, give the secret to no other step, and remove the file at the end of the job even when the push fails. `.env.example` SHALL name both settings with placeholder values only, as a local reference for the GitHub settings of the same names; they are not Worker bindings.

#### Scenario: Missing settings
- **WHEN** `CLASPRC_JSON` or `GAS_SCRIPT_ID` is not set
- **THEN** the job fails before pushing, naming the missing one

#### Scenario: Cleanup
- **WHEN** the push fails
- **THEN** `~/.clasprc.json` is still removed

#### Scenario: Example file
- **WHEN** a developer opens `.env.example`
- **THEN** `GAS_SCRIPT_ID` and `CLASPRC_JSON` appear with placeholder values and a comment saying they are used only by `.github/workflows/gas.yml`
