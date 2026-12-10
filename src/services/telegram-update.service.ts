import type { GoldPriceRepository } from '../repositories/gold-price.repository.ts'
import type { NotificationRepository } from '../repositories/notification.repository.ts'
import type { TelegramUpdate } from '../schemas/telegram.schema.ts'
import { parseCallbackData } from './gold-message.service.ts'
import { failureCode, sendBoards } from './gold-price.service.ts'

/**
 * Handles a pressed menu button: answers the callback, sends that provider's board to the button's own destination
 * (the server fixes it, never the clicker's chat) as one message with the menu buttons. Anything else in the update is ignored.
 * It never throws: Telegram must get a 200, or it retries the same update.
 */
export async function handleTelegramUpdate(
  update: TelegramUpdate,
  sources: GoldPriceRepository[],
  notifiers: NotificationRepository[]
): Promise<void> {
  const callback = update.callback_query
  const parsed = callback?.data ? parseCallbackData(callback.data) : null
  if (!callback || !parsed) return

  const notifier = notifiers.find((n) => n.target === parsed.target)
  const source = sources.find((s) => s.provider === parsed.provider)
  if (!notifier || !source) return

  try {
    await notifier.acknowledge(callback.id)
    await sendBoards([await source.fetch()], notifier)
  } catch (error) {
    console.error(`telegram callback ${parsed.provider} failed: ${failureCode(error)}`)
  }
}
