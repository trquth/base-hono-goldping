import type { Provider } from '../common/gold/types.ts'
import { AppError, ErrorCode, err } from '../common/http/error-code.ts'
import type { GoldPriceRepository } from '../repositories/gold-price.repository.ts'
import type { NotificationRepository } from '../repositories/notification.repository.ts'
import { formatGoldMessage, MENU_TEXT, menuButtons } from './gold-message.service.ts'

export type BroadcastResults = Partial<Record<Provider, 'sent' | 'failed'>>

/** Fetches one board and sends it as a message. */
export async function sendPrices(source: GoldPriceRepository, notifier: NotificationRepository): Promise<void> {
  await notifier.send(formatGoldMessage(await source.fetch()))
}

/** The "Xem gia VANG hom nay tai" message with one button per provider. */
export function sendMenu(notifier: NotificationRepository): Promise<void> {
  return notifier.send(MENU_TEXT[notifier.target], { buttons: menuButtons(notifier.target) })
}

/** The failure's code for the logs; never the error itself, which could carry more than we want to print. */
export function failureCode(error: unknown): string {
  return error instanceof AppError ? error.code : ErrorCode.INTERNAL_ERROR
}

/**
 * Sends every source's board, then the menu. A source that fails never blocks the others; it is logged by code and
 * marked `failed`. When every source failed it throws 502 PROVIDER_ERROR (and sends no menu). A Telegram failure
 * on the first message aborts: nothing else would get through either.
 */
export async function broadcast(sources: GoldPriceRepository[], notifier: NotificationRepository): Promise<BroadcastResults> {
  const results: BroadcastResults = {}
  for (const source of sources) {
    try {
      await sendPrices(source, notifier)
      results[source.provider] = 'sent'
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.TELEGRAM_ERROR) throw error
      console.error(`gold ${source.provider} failed: ${failureCode(error)}`)
      results[source.provider] = 'failed'
    }
  }
  if (!Object.values(results).includes('sent')) {
    throw err(502, ErrorCode.PROVIDER_ERROR, 'No gold price provider answered.', {
      providers: sources.map((s) => s.provider)
    })
  }
  await sendMenu(notifier)
  return results
}
