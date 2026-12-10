# Spec Delta

## Purpose

Follows Mi Hong and SJC to sources that answer again.

## MODIFIED Requirements

### Requirement: Mi Hong source
The system SHALL read Mi Hong's board from GET `https://api.mihong.com/v1/gold-prices?market=domestic`, a JSON array, without any cookie, and map the items with code `SJC` and `999` to the quotes "SJC" (🥇) and "Vang nhan" (💍), multiplying the per-chi prices by 10; `updatedAt` is the SJC item's `dateTime`. An empty array or any other shape SHALL be a provider failure.

#### Scenario: Mi Hong board
- **WHEN** Mi Hong answers `[{ code: "SJC", buyingPrice: 15000000, sellingPrice: 15200000, dateTime: "09/12/2026 08:00" }, { code: "999", ... }]`
- **THEN** the board has the quote "SJC" with buy 150000000 and sell 152000000, and `updatedAt` "09/12/2026 08:00"

#### Scenario: Cookie only when set
- **WHEN** the Mi Hong board is fetched
- **THEN** the request carries no `Cookie` header (no cookie is configured any more)

### Requirement: SJC source
The system SHALL read the SJC price from GET `https://www.24h.com.vn/gia-vang-hom-nay-c425.html` (sjc.com.vn blocks automated requests): the row `data-seach="sjc"`, whose first two prices are today's buy and sell in thousands of VND (x1000), as the single quote "SJC" (🥇); `updatedAt` is the page's "Hôm nay (dd/mm/yyyy)" date, else today's date in Vietnam.

#### Scenario: SJC board
- **WHEN** the page's SJC row shows `132,500` and `136,500` under "Hôm nay (10/12/2026)"
- **THEN** the board has the quote "SJC" with buy 132500000 and sell 136500000, and `updatedAt` "10/12/2026"

#### Scenario: Missing branch
- **WHEN** the page has no SJC row, or the row has no prices
- **THEN** fetching SJC fails with 502 `PROVIDER_ERROR` and `provider` "sjc"

#### Scenario: Bot challenge
- **WHEN** the page answers 403 with a bot challenge
- **THEN** fetching SJC fails with 502 `PROVIDER_ERROR`
