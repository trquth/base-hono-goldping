# http-client Specification

## Purpose

The one way the Worker calls another service (price providers, Telegram): a timeout, JSON or form bodies, and failures that never leak the URL, which can hold the bot token.

## Requirements

### Requirement: Requests
The system SHALL send every outbound request through `httpRequest(url, options)`, which uses GET unless `method` is given, sends `json` as a JSON body with `content-type: application/json` or `form` as an `application/x-www-form-urlencoded` body, and aborts the request after `timeoutMs` (default 10 000 ms).

#### Scenario: JSON body
- **WHEN** a client calls `httpRequest(url, { method: "POST", json: { a: 1 } })`
- **THEN** the request is a POST with the body `{"a":1}` and the header `content-type: application/json`

#### Scenario: Timeout
- **WHEN** the service does not answer within `timeoutMs`
- **THEN** the request is aborted and the call throws an `HttpClientError` of kind `timeout`

### Requirement: Responses
The system SHALL return `{ status, ok, data }` for any status, including non-2xx, with `data` the parsed JSON body; with `text` the body as a string, unparsed; with `lenient` an empty or non-JSON body gives `data` undefined. Without either, a non-JSON body throws an `HttpClientError` of kind `invalid_json`.

#### Scenario: Error status
- **WHEN** the service answers 500 with a JSON body
- **THEN** the call returns `{ status: 500, ok: false, data }` and does not throw

#### Scenario: Text mode
- **WHEN** a client calls `httpRequest(url, { text: true })` and the service answers an HTML page
- **THEN** `data` is the page as a string

#### Scenario: Not JSON
- **WHEN** the service answers an HTML page and neither `text` nor `lenient` is set
- **THEN** the call throws an `HttpClientError` of kind `invalid_json`

### Requirement: Failures keep no URL
The system SHALL turn a failed fetch into an `HttpClientError` of kind `network` or `timeout` whose message is "HTTP request failed: <kind>" and which keeps no URL, no cause and no original message.

#### Scenario: Network failure
- **WHEN** the fetch to `https://api.telegram.org/bot<token>/sendMessage` fails with a network error
- **THEN** the call throws an `HttpClientError` of kind `network`
- **AND** neither its message nor its fields contain the URL or the token
