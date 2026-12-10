# app-icon Specification

## Purpose

Gives Gold Ping a recognizable icon in browser tabs and in its README.

## Requirements

### Requirement: Favicon routes
The system SHALL answer GET `/favicon.svg` and GET `/favicon.ico` with status 200, the app icon (`assets/icon.svg`) as the body, `Content-Type: image/svg+xml` and `Cache-Control: public, max-age=86400`, without requiring any credentials, outside the JSON envelope and the OpenAPI document.

#### Scenario: SVG favicon
- **WHEN** a client sends GET `/favicon.svg` without an Authorization header
- **THEN** the response status is 200, the `Content-Type` is `image/svg+xml` and the body is an `<svg` document

#### Scenario: Default favicon path
- **WHEN** a client sends GET `/favicon.ico`
- **THEN** the response status is 200 with the same icon

#### Scenario: Not documented
- **WHEN** a client reads `/docs-json`
- **THEN** it has no `/favicon.svg` or `/favicon.ico` path

### Requirement: Swagger UI keeps the Swagger icon
The system SHALL link Swagger's default favicons (`https://cdn.jsdelivr.net/npm/swagger-ui-dist/favicon-32x32.png` and `favicon-16x16.png`) in the `<head>` of the Swagger UI page, and not the app icon.

#### Scenario: Swagger icon on the docs page
- **WHEN** docs are enabled and a client on localhost sends GET `/docs`
- **THEN** the page links both Swagger favicons and does not reference `/favicon.svg`
