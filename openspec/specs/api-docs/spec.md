# api-docs Specification

## Purpose

Documents the API with OpenAPI 3.1 and Swagger UI, without exposing it in production by default.

## Requirements

### Requirement: Docs switch
The system SHALL serve the OpenAPI 3.1 document at GET `/docs-json` and Swagger UI at GET `/docs` only when `SWAGGER_ENABLED` is exactly `true`; otherwise both SHALL answer status 404 `NOT_FOUND` "Not found.", even with valid credentials.

#### Scenario: Docs off
- **WHEN** `SWAGGER_ENABLED` is `false` and a client sends GET `/docs-json`
- **THEN** the response status is 404 with code `NOT_FOUND`

### Requirement: Docs login
The system SHALL, when the docs are on, serve them without login to requests whose URL hostname is exactly `localhost`, `127.0.0.1` or `[::1]`, and require Basic auth with `SWAGGER_USER` / `SWAGGER_PASSWORD` (constant-time) from any other host, answering status 401 `UNAUTHORIZED` "Invalid or missing credentials." with `WWW-Authenticate: Basic realm="Gold Ping API docs"` otherwise.

#### Scenario: Localhost
- **WHEN** docs are on and a client sends GET `http://localhost/docs-json`
- **THEN** the response status is 200 with the OpenAPI document titled "Gold Ping API"

#### Scenario: Remote without credentials
- **WHEN** docs are on and a client sends GET `https://goldping.example.com/docs` without Basic auth
- **THEN** the response status is 401 with code `UNAUTHORIZED` and a `WWW-Authenticate` header

### Requirement: Documented security
The system SHALL list the `Bearer` security scheme on every route protected by `API_KEY`, and none on the health and webhook routes.

#### Scenario: Protected route documented
- **WHEN** a client reads `/docs-json`
- **THEN** `/prices` and `/notify` list `Bearer` security and `/health` lists none
