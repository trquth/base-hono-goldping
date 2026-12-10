# release-script Specification

## Purpose

`pnpm release` (`scripts/release.sh`): cut a version from `main`, tag it and push it, which deploys the Worker, with checks before anything leaves the machine.

## Requirements

### Requirement: Choose the version
The system SHALL release the version given as `x.y.z` (a leading `v` allowed), or `patch`, `minor` or `major` counted from the higher of `package.json`'s version and the last `vX.Y.Z` tag, or `current` (`package.json`'s version); with no argument it SHALL use `current` when `package.json` is ahead of the last tag and `patch` otherwise.

#### Scenario: Patch
- **WHEN** the last tag is v1.1.0, `package.json` is 1.1.0 and the user runs `pnpm release patch`
- **THEN** the release is v1.1.1

#### Scenario: Bad argument
- **WHEN** the user runs `pnpm release 1.2`
- **THEN** the script exits 2 with "expected x.y.z (e.g. 1.2.0) or patch | minor | major, got '1.2'"

### Requirement: Repository checks
The system SHALL stop before changing anything unless the repository is on `main`, the working tree is clean (an edited `version` in `package.json` only is allowed), `main` is not behind or diverged from origin, the tag is unused locally and on origin, and the version is above the last release and not below `package.json`.

#### Scenario: Wrong branch
- **WHEN** the user runs `pnpm release` on branch `feature`
- **THEN** the script stops with "releases are cut from main; you are on 'feature'. Run: git checkout main"

#### Scenario: Uncommitted changes
- **WHEN** the working tree has uncommitted changes other than the `version` field
- **THEN** a real release stops and lists them, and a dry run only warns

#### Scenario: Tag exists
- **WHEN** the tag v1.1.1 already exists
- **THEN** the script stops with "tag v1.1.1 already exists. Pick a higher version."

### Requirement: Checks, confirmation and push
The system SHALL run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test` and `pnpm build` (unless `--skip-checks`), print a summary, ask "Release vX.Y.Z? [y/N]" (unless `--yes`; without a terminal it refuses), commit "chore(release): vX.Y.Z" when the version changes (unless `--no-bump`), tag the commit and push `main` and the tag with `git push --atomic`.

#### Scenario: Release
- **WHEN** the user runs `pnpm release patch`, the checks pass and the user answers y
- **THEN** `package.json` is set to the new version, committed as "chore(release): v<version>", tagged and pushed with main

#### Scenario: Cancel
- **WHEN** the user answers anything but y or yes
- **THEN** the script prints "Cancelled, nothing was changed." and exits 1

#### Scenario: Push fails
- **WHEN** the push is rejected
- **THEN** the local tag and release commit are removed and the script says nothing was deployed

### Requirement: Dry run
The system SHALL, with `--dry-run`, run the repository checks and the install, typecheck, test and build steps, print what it would commit, tag and push, and change nothing: no `package.json` edit, no commit, no tag, no push.

#### Scenario: Rehearsal
- **WHEN** the user runs `pnpm release --dry-run`
- **THEN** the checks run and "Would run: git tag v<version> && git push --atomic origin main v<version>" is printed
- **AND** no commit, tag or push is made
