# response-envelope Specification

## Purpose

One JSON shape for every answer except the favicon, so clients read success, failure and error codes the same way on every route.

## Requirements

### Requirement: Success envelope
The system SHALL answer every successful request (except `/favicon.svg`, `/favicon.ico` and the `/docs` page) with `{ success: true, data, message, timestamp }`, where `data` is the route's body kept whole, `message` is `data.message` when that is a string and "OK" otherwise, and `timestamp` is the ISO 8601 time of the answer.

#### Scenario: Plain body
- **WHEN** a client sends GET `/health`
- **THEN** the body has `success` true, `message` "OK", the health data under `data` and an ISO `timestamp`

#### Scenario: Body with its own message
- **WHEN** a route answers with a body whose `message` is a string
- **THEN** the envelope's `message` is that string and `data` still holds the whole body

### Requirement: Failure envelope
The system SHALL answer every failure with `{ success: false, error: { code, message, ...extra }, timestamp }`, where `code` is one of `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `UNPROCESSABLE`, `PROVIDER_ERROR`, `TELEGRAM_ERROR`, `NOT_CONFIGURED` or `INTERNAL_ERROR`, and `extra` holds the error's own fields (such as `provider`, `details` or `retryAfterSeconds`).

#### Scenario: Thrown application error
- **WHEN** a route throws a 502 `PROVIDER_ERROR` with `{ provider: "sjc" }`
- **THEN** the response status is 502 and `error` is `{ provider: "sjc", code: "PROVIDER_ERROR", message }`

#### Scenario: Retry-After
- **WHEN** an error carries a numeric `retryAfterSeconds`
- **THEN** the response also has a `Retry-After` header with that number of seconds

### Requirement: Validation failures
The system SHALL answer a request whose parameters or body fail the route's schema with status 422, code `VALIDATION_ERROR`, the first issue as `message` and `details` listing every issue as `{ field, issue }` (`field` "(body)" when the issue has no path), and a body that is not valid JSON with status 422, code `VALIDATION_ERROR` and the message "Malformed JSON.".

#### Scenario: Invalid field
- **WHEN** a client sends POST `/notify` with `{"target":"everyone"}`
- **THEN** the response status is 422 with code `VALIDATION_ERROR` and a `details` entry whose `field` is "target"

#### Scenario: Malformed JSON
- **WHEN** a client sends POST `/notify` with the body `{not json`
- **THEN** the response status is 422 with code `VALIDATION_ERROR`, message "Malformed JSON." and `details` `[{ field: "(body)", issue: "Malformed JSON." }]`

### Requirement: Unknown routes and unexpected errors
The system SHALL answer an unknown path with status 404, code `NOT_FOUND` and the message "Not found.", and any error that is not an HTTP error with status 500, code `INTERNAL_ERROR` and the message "Something went wrong.", logging the error on the server and never sending its message, stack or cause to the client.

#### Scenario: Unknown path
- **WHEN** a client sends GET `/nope`
- **THEN** the response status is 404 with code `NOT_FOUND` and message "Not found."

#### Scenario: Unexpected error
- **WHEN** a handler throws a plain `Error("db password is x")`
- **THEN** the response status is 500 with code `INTERNAL_ERROR` and message "Something went wrong."
- **AND** the body does not contain "db password is x"
