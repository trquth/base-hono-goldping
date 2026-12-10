import type { GoldPrices } from '../common/gold/types.ts'
import type { PriceRecord, SavedPrice } from '../repositories/price-history.repository.ts'

const EMPTY: SavedPrice = { buy: null, sell: null, buyPrev: null, sellPrev: null }

/** One side under the "last different price" rule: a new value that differs moves the stored one to `prev`. */
function step(stored: number | null, prev: number | null, next: number | null): [number | null, number | null] {
  if (next === null || next === stored) return [stored, prev]
  return [next, stored]
}

/**
 * The record after seeing `board`: per quote and side, a price that moved becomes the stored one and the old one its
 * baseline; an equal or missing price keeps both. Quotes not in the board are kept. The same board twice gives the
 * same record (idempotent), so parallel broadcasts agree.
 */
export function nextRecord(stored: PriceRecord | null, board: GoldPrices, now: Date = new Date()): PriceRecord {
  const quotes: Record<string, SavedPrice> = { ...(stored?.quotes ?? {}) }
  for (const q of board.quotes) {
    const old = quotes[q.label] ?? EMPTY
    const [buy, buyPrev] = step(old.buy, old.buyPrev, q.buy)
    const [sell, sellPrev] = step(old.sell, old.sellPrev, q.sell)
    quotes[q.label] = { buy, sell, buyPrev, sellPrev }
  }
  return { savedAt: now.toISOString(), quotes }
}

/** Whether `next` holds different prices than `stored` (the save can be skipped otherwise). */
export function recordChanged(stored: PriceRecord | null, next: PriceRecord): boolean {
  return JSON.stringify(stored?.quotes ?? null) !== JSON.stringify(next.quotes)
}

function change(current: number | null, prev: number | null): number | null {
  return current === null || prev === null || current === prev ? null : current - prev
}

/** The board with `buyChange` / `sellChange` on each quote: current minus the last different price, or null. */
export function withChanges(board: GoldPrices, record: PriceRecord): GoldPrices {
  return {
    ...board,
    quotes: board.quotes.map((q) => {
      const saved = record.quotes[q.label] ?? EMPTY
      return {
        ...q,
        buyChange: q.buy === null ? null : change(saved.buy, saved.buyPrev),
        sellChange: q.sell === null ? null : change(saved.sell, saved.sellPrev)
      }
    })
  }
}
