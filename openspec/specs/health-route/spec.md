# health-route Specification

## Purpose

A public liveness check for uptime monitors and deploy checks.

## Requirements

### Requirement: Liveness
The system SHALL answer GET `/health` and GET `/` without credentials with status 200 and the success envelope whose `data` is `{ status: "ok", version }`, `version` being the `package.json` version.

#### Scenario: Health
- **WHEN** a client sends GET `/health` without an Authorization header
- **THEN** the response status is 200 and `data.status` is "ok"

#### Scenario: Root
- **WHEN** a client sends GET `/`
- **THEN** the response is the same as GET `/health`

### Requirement: Unknown routes
The system SHALL answer any unknown path with status 404, code `NOT_FOUND` and the message "Not found.".

#### Scenario: Unknown path
- **WHEN** a client sends GET `/nope`
- **THEN** the response status is 404 with code `NOT_FOUND`
