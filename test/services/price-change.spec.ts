import { describe, expect, it } from 'vitest'
import type { GoldPrices } from '../../src/common/gold/types.ts'
import { nextRecord, recordChanged, withChanges } from '../../src/services/price-change.service.ts'

const board = (buy: number | null, sell: number | null, label = 'SJC'): GoldPrices => ({
  provider: 'mihong',
  updatedAt: '10/12/2026',
  quotes: [{ label, emoji: '🥇', buy, sell }]
})
const NOW = new Date('2026-12-10T05:00:00Z')

/** Feeds the boards one after another, returning the last record and the changes of the last board. */
function run(...boards: GoldPrices[]) {
  let record = null as ReturnType<typeof nextRecord> | null
  let shown = boards[0]!
  for (const b of boards) {
    record = nextRecord(record, b, NOW)
    shown = withChanges(b, record)
  }
  return { record: record!, quote: shown.quotes[0]! }
}

describe('last different price', () => {
  it('shows no change the first time, and saves the prices with no previous ones', () => {
    const { record, quote } = run(board(134_300_000, 136_000_000))
    expect(record.quotes.SJC).toEqual({ buy: 134_300_000, sell: 136_000_000, buyPrev: null, sellPrev: null })
    expect(quote.buyChange).toBeNull()
    expect(quote.sellChange).toBeNull()
  })

  it('shows an increase and a decrease against the previous price', () => {
    const { record, quote } = run(board(134_300_000, 136_500_000), board(134_800_000, 136_300_000))
    expect(record.quotes.SJC).toEqual({ buy: 134_800_000, sell: 136_300_000, buyPrev: 134_300_000, sellPrev: 136_500_000 })
    expect(quote.buyChange).toBe(500_000)
    expect(quote.sellChange).toBe(-200_000)
  })

  it('keeps the change while the price stays the same, without a new record', () => {
    const first = run(board(134_300_000, 136_000_000), board(134_800_000, 136_000_000))
    const again = nextRecord(first.record, board(134_800_000, 136_000_000), NOW)
    expect(recordChanged(first.record, again)).toBe(false)
    expect(withChanges(board(134_800_000, 136_000_000), again).quotes[0]!.buyChange).toBe(500_000)
  })

  it('moves the baseline on the next change', () => {
    const { record, quote } = run(board(134_300_000, 1), board(134_800_000, 1), board(134_600_000, 1))
    expect(record.quotes.SJC!.buyPrev).toBe(134_800_000)
    expect(quote.buyChange).toBe(-200_000)
  })

  it('ignores a missing price: the saved one and its change are kept, and none is shown for it', () => {
    const { record, quote } = run(board(134_300_000, 136_000_000), board(134_800_000, 136_000_000), board(null, 136_000_000))
    expect(record.quotes.SJC!.buy).toBe(134_800_000)
    expect(record.quotes.SJC!.buyPrev).toBe(134_300_000)
    expect(quote.buyChange).toBeNull()
  })

  it('is idempotent: the same board twice gives the same record and changes', () => {
    const base = run(board(134_300_000, 136_000_000)).record
    const a = nextRecord(base, board(134_800_000, 136_000_000), NOW)
    const b = nextRecord(base, board(134_800_000, 136_000_000), NOW)
    expect(a).toEqual(b)
    expect(nextRecord(a, board(134_800_000, 136_000_000), NOW).quotes).toEqual(a.quotes)
  })

  it('adds a new quote label and keeps labels the board no longer has', () => {
    const first = nextRecord(null, board(1_000_000, 2_000_000, 'SJC'), NOW)
    const second = nextRecord(first, board(3_000_000, 4_000_000, 'Vàng nhẫn'), NOW)
    expect(Object.keys(second.quotes).sort()).toEqual(['SJC', 'Vàng nhẫn'])
    expect(withChanges(board(3_000_000, 4_000_000, 'Vàng nhẫn'), second).quotes[0]!.buyChange).toBeNull()
  })
})
