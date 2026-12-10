import type { GoldPrices, Provider } from '../common/gold/types.ts'
import { AppError, ErrorCode, err } from '../common/http/error-code.ts'
import type { GoldPriceRepository } from '../repositories/gold-price.repository.ts'
import type { NotificationRepository } from '../repositories/notification.repository.ts'
import type { PriceHistoryRepository } from '../repositories/price-history.repository.ts'
import { formatGoldMessage, menuButtons } from './gold-message.service.ts'
import { nextRecord, recordChanged, withChanges } from './price-change.service.ts'

export type BroadcastResults = Partial<Record<Provider, 'sent' | 'failed'>>

/** Sends the boards as ONE message (one quote block each, numbered 1, 2, 3..., a blank line after each) with one menu button per provider attached. */
export function sendBoards(boards: GoldPrices[], notifier: NotificationRepository): Promise<void> {
  const html = boards.map((board, i) => formatGoldMessage(board, i + 1)).join('\n\n')
  return notifier.send(html, { buttons: menuButtons(notifier.target) })
}

/** The failure's code for the logs; never the error itself, which could carry more than we want to print. */
export function failureCode(error: unknown): string {
  return error instanceof AppError ? error.code : ErrorCode.INTERNAL_ERROR
}

/**
 * Adds `buyChange` / `sellChange` to each board against the saved prices ("last different price" rule). With `save`
 * (every caller: messages and GET /prices), each provider's record is written only when one of its own prices moved;
 * the others are left untouched, so `savedAt` is the time of that provider's last move. Without `save`, nothing is
 * written. Storage never blocks: a failure is logged by code and that board goes on without changes. No history: the
 * boards are returned as they are.
 */
export async function trackChanges(
  boards: GoldPrices[],
  history: PriceHistoryRepository | undefined,
  { save }: { save: boolean }
): Promise<GoldPrices[]> {
  if (!history) return boards
  return Promise.all(
    boards.map(async (board) => {
      try {
        const stored = await history.get(board.provider)
        const next = nextRecord(stored, board)
        if (save && recordChanged(stored, next)) await history.put(board.provider, next)
        return withChanges(board, next)
      } catch (error) {
        console.error(`price history ${board.provider} failed: ${failureCode(error)}`)
        return board
      }
    })
  )
}

/**
 * Fetches every source, then sends one message with the boards that answered (with their price changes, saved to
 * `history`) and the menu buttons. A source that fails never blocks the others; it is logged by code and marked
 * `failed`. When every source failed it throws 502 PROVIDER_ERROR and sends nothing. A Telegram failure throws 502
 * TELEGRAM_ERROR.
 */
export async function broadcast(
  sources: GoldPriceRepository[],
  notifier: NotificationRepository,
  history?: PriceHistoryRepository
): Promise<BroadcastResults> {
  const settled = await Promise.allSettled(sources.map((s) => s.fetch()))
  const results: BroadcastResults = {}
  const boards: GoldPrices[] = []
  settled.forEach((s, i) => {
    const provider = sources[i]!.provider
    if (s.status === 'fulfilled') {
      boards.push(s.value)
      results[provider] = 'sent'
    } else {
      console.error(`gold ${provider} failed: ${failureCode(s.reason)}`)
      results[provider] = 'failed'
    }
  })
  if (boards.length === 0) {
    throw err(502, ErrorCode.PROVIDER_ERROR, 'No gold price provider answered.', {
      providers: sources.map((s) => s.provider)
    })
  }
  await sendBoards(await trackChanges(boards, history, { save: true }), notifier)
  return results
}
