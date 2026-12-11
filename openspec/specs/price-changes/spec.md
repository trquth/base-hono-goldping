# price-changes Specification

## Purpose
Shows how each price moved: the Worker saves the latest prices per provider and compares new prices with the price they had before they last changed.

## Requirements

### Requirement: Saved prices
The system SHALL keep, per provider, the latest prices in the Workers KV namespace `PRICES` under the key `latest:<provider>`: for each quote label `buy`, `sell` and their previous different values `buyPrev` / `sellPrev` (null until a price has changed once). Every board sent to Telegram (POST `/notify`, the cron, the Apps Script pushes, a menu button press) and every call of GET `/prices` or `/prices/{provider}` SHALL update it.

#### Scenario: First save
- **WHEN** a board is broadcast and no record exists for its provider
- **THEN** the record holds the board's prices and null previous values

#### Scenario: Stored per provider
- **WHEN** the Mi Hong and SJC boards are broadcast
- **THEN** the keys `latest:mihong` and `latest:sjc` are written

### Requirement: Write only on a move
The system SHALL write a provider's record only when one of that provider's prices moved, so `savedAt` is the time of its last move; the records of providers whose prices did not move are not written, and a call where nothing moved writes nothing.

#### Scenario: Only the moved provider
- **WHEN** a broadcast of SJC and DOJI runs and only SJC's buy price moved
- **THEN** `latest:sjc` is written and `latest:doji` keeps its record and `savedAt`

#### Scenario: No write without a move
- **WHEN** POST `/notify` is called twice and no price moved in between
- **THEN** the second call writes nothing and `savedAt` keeps the time of the first

### Requirement: Last different price
The system SHALL compare each new buy and sell price with the stored one: when it differs, the stored price becomes the previous one and the new price is stored; when it is equal or missing (null), the stored values are kept. The change of a price SHALL be the current minus the previous price, or none when there is no previous price or they are equal.

#### Scenario: Increase
- **WHEN** the stored buy is 134300000 and the new buy is 134800000
- **THEN** the change is +500000 and the record holds buy 134800000 with previous 134300000

#### Scenario: Unchanged keeps the change
- **WHEN** the buy is 134800000 again
- **THEN** the change is still +500000 and nothing is written

#### Scenario: Second move
- **WHEN** the buy then becomes 134600000
- **THEN** the previous buy is 134800000 and the change is −200000

#### Scenario: Same prices twice
- **WHEN** the cron sends the same boards to the chat and the group at once
- **THEN** both messages show the same changes

### Requirement: Change display
The system SHALL show a change right after its price, as a plain signed amount in brackets in the millions format of the prices, with no icon: "(+0,5)" or "(−0,2)". A non-zero change that rounds to 0 SHALL show as "(+0,01)" or "(−0,01)". Nothing is shown when there is no change.

#### Scenario: Quote line
- **WHEN** a quote's buy 134800000 rose by 500000 and its sell 136300000 fell by 200000
- **THEN** the line is "<i>Mua</i> <b>134,8 tr</b> (+0,5) · <i>Bán</i> <b>136,3 tr</b> (−0,2)"

#### Scenario: No change yet
- **WHEN** a provider is broadcast for the first time
- **THEN** its quote lines show no change

### Requirement: Changes in the API
The system SHALL add `buyChange` and `sellChange` (VND, or null) to each quote of GET `/prices` and GET `/prices/{provider}`, computed with the same rule, and SHALL save the prices like a message.

#### Scenario: Saved by the API
- **WHEN** an authorized client sends GET `/prices` twice after a price moved
- **THEN** the first call writes the new price with the old one as its baseline, both answers show the change, and the second call writes nothing

### Requirement: Storage never blocks
The system SHALL send the boards even when KV cannot be read or written, without changes, logging the failure by error code only. Without a `PRICES` binding no change is shown.

#### Scenario: KV down
- **WHEN** reading the saved prices fails during a broadcast
- **THEN** the message is sent without changes and the response status is unchanged
