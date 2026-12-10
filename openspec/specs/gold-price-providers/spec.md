# gold-price-providers Specification

## Purpose

Reads the current gold price from each source and maps it to one shape, `GoldPrices { provider, updatedAt, quotes: [{ label, emoji, buy, sell }] }`, prices in VND per tael, `null` when the source has none.

## Requirements

### Requirement: Mi Hong source
The system SHALL read Mi Hong's board from GET `https://mihong.vn/api/v1/gold/prices/current` (with `MIHONG_COOKIE` as the `Cookie` header when it is set) and map the items with code `SJC` and `999` to the quotes "SJC" (🥇) and "Vang nhan" (💍), multiplying the per-chi prices by 10; `updatedAt` is the SJC item's `dateTime`.

#### Scenario: Mi Hong board
- **WHEN** Mi Hong answers `{ success: true, data: [{ code: "SJC", buyingPrice: 15000000, sellingPrice: 15200000, dateTime: "09/12/2026 08:00" }, { code: "999", ... }] }`
- **THEN** the board has the quote "SJC" with buy 150000000 and sell 152000000, and `updatedAt` "09/12/2026 08:00"

#### Scenario: Cookie only when set
- **WHEN** `MIHONG_COOKIE` is `disabled`
- **THEN** the request carries no `Cookie` header

### Requirement: SJC source
The system SHALL read SJC's board by POSTing the form `method=GetSJCGoldPriceByDate&toDate=<today in Vietnam, dd/mm/yyyy>` to `https://sjc.com.vn/GoldPrice/Services/PriceService.ashx`, and map the branches "Hồ Chí Minh" and "Miền Tây" to the quotes "SJC HCM" (🥇) and "SJC Mien Tay" (🥈); a missing branch gives `null` prices.

#### Scenario: SJC board
- **WHEN** SJC answers both branches
- **THEN** the board has the quotes "SJC HCM" and "SJC Mien Tay" with their buy and sell values, and `updatedAt` is today's date

#### Scenario: Missing branch
- **WHEN** SJC answers only "Hồ Chí Minh"
- **THEN** the quote "SJC Mien Tay" has buy and sell `null`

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
