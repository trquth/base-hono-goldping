# Spec Delta

## Purpose

Adds DOJI's TP HCM price as a fourth source.

## ADDED Requirements

### Requirement: DOJI source
The system SHALL read DOJI's TP HCM price from the same 24h.com.vn page as SJC: the row `data-seach="doji_sg"` ("DOJI SG"), whose first two prices are today's buy and sell in thousands of VND (x1000), as the single quote "SJC (TP HCM)" (🥇) of provider `doji`; `updatedAt` is the page's "Hôm nay (dd/mm/yyyy)" date, else today's date in Vietnam.

#### Scenario: DOJI board
- **WHEN** the page's DOJI SG row shows `132,500` and `136,500` under "Hôm nay (10/12/2026)"
- **THEN** the `doji` board has the quote "SJC (TP HCM)" with buy 132500000 and sell 136500000, and `updatedAt` "10/12/2026"

#### Scenario: Missing DOJI row
- **WHEN** the page has no DOJI SG row, or the row has no prices, or the page answers 403
- **THEN** fetching DOJI fails with 502 `PROVIDER_ERROR` and `provider` "doji"
