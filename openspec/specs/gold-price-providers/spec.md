# gold-price-providers Specification

## Purpose

Reads the current gold price from each source and maps it to one shape, `GoldPrices { provider, updatedAt, quotes: [{ label, emoji, buy, sell }] }`, prices in VND per tael, `null` when the source has none.

## Requirements

### Requirement: Mi Hong source
The system SHALL read Mi Hong's board from GET `https://api.mihong.com/v1/gold-prices?market=domestic`, a JSON array, without any cookie, and map the items with code `SJC` and `999` to the quotes "SJC" (🥇) and "Vàng nhẫn" (💍), multiplying the per-chi prices by 10; `updatedAt` is the SJC item's `dateTime`. An empty array or any other shape SHALL be a provider failure.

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

### Requirement: PNJ source
The system SHALL read PNJ's board from GET `https://edge-api.pnj.io/ecom-frontend/v3/get-gold-price`, take the location "TPHCM", and map its types "SJC" (🥇) and "PNJ" (🥈), multiplying the thousand-VND prices by 1000; `updatedAt` comes from `updated_text` as `dd/mm/yyyy : hh:mm:ss`.

#### Scenario: PNJ board
- **WHEN** PNJ answers TPHCM with SJC `150.000` / `152.000`
- **THEN** the quote "SJC" has buy 150000000 and sell 152000000

### Requirement: Provider failure
The system SHALL turn any source that does not answer usable data (network error, timeout, non-2xx, unexpected shape) into status 502, code `PROVIDER_ERROR`, the message "Could not get the <label> gold price." and `{ provider }`, without the source URL or response.

#### Scenario: Source down
- **WHEN** a source answers status 500 or non-JSON
- **THEN** fetching it fails with 502 `PROVIDER_ERROR` and `provider` set to that provider

### Requirement: DOJI source
The system SHALL read DOJI's TP HCM price from the same 24h.com.vn page as SJC: the row `data-seach="doji_sg"` ("DOJI SG"), whose first two prices are today's buy and sell in thousands of VND (x1000), as the single quote "SJC (TP HCM)" (🥇) of provider `doji`; `updatedAt` is the page's "Hôm nay (dd/mm/yyyy)" date, else today's date in Vietnam.

#### Scenario: DOJI board
- **WHEN** the page's DOJI SG row shows `132,500` and `136,500` under "Hôm nay (10/12/2026)"
- **THEN** the `doji` board has the quote "SJC (TP HCM)" with buy 132500000 and sell 136500000, and `updatedAt` "10/12/2026"

#### Scenario: Missing DOJI row
- **WHEN** the page has no DOJI SG row, or the row has no prices, or the page answers 403
- **THEN** fetching DOJI fails with 502 `PROVIDER_ERROR` and `provider` "doji"
