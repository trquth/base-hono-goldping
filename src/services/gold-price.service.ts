import type { GoldPrices, Provider } from '../common/gold/types.ts'
import { AppError, ErrorCode, err } from '../common/http/error-code.ts'
import type { GoldPriceRepository } from '../repositories/gold-price.repository.ts'
import type { NotificationRepository } from '../repositories/notification.repository.ts'
import { formatGoldMessage, menuButtons } from './gold-message.service.ts'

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
 * Fetches every source, then sends one message with the boards that answered and the menu buttons. A source that
 * fails never blocks the others; it is logged by code and marked `failed`. When every source failed it throws
 * 502 PROVIDER_ERROR and sends nothing. A Telegram failure throws 502 TELEGRAM_ERROR.
 */
export async function broadcast(sources: GoldPriceRepository[], notifier: NotificationRepository): Promise<BroadcastResults> {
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
  await sendBoards(boards, notifier)
  return results
}
