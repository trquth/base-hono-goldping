# Spec Delta

## Purpose

The Mi Hong ring gold quote is named in Vietnamese with diacritics.

## MODIFIED Requirements

### Requirement: Mi Hong source
The system SHALL read Mi Hong's board from GET `https://api.mihong.com/v1/gold-prices?market=domestic`, a JSON array, without any cookie, and map the items with code `SJC` and `999` to the quotes "SJC" (🥇) and "Vàng nhẫn" (💍), multiplying the per-chi prices by 10; `updatedAt` is the SJC item's `dateTime`. An empty array or any other shape SHALL be a provider failure.

#### Scenario: Mi Hong board
- **WHEN** Mi Hong answers `[{ code: "SJC", buyingPrice: 15000000, sellingPrice: 15200000, dateTime: "09/12/2026 08:00" }, { code: "999", ... }]`
- **THEN** the board has the quote "SJC" with buy 150000000 and sell 152000000, and `updatedAt` "09/12/2026 08:00"

#### Scenario: Cookie only when set
- **WHEN** the Mi Hong board is fetched
- **THEN** the request carries no `Cookie` header (no cookie is configured any more)
