import type { GoldPriceRepository } from '../repositories/gold-price.repository.ts'
import type { NotificationRepository } from '../repositories/notification.repository.ts'
import type { PriceHistoryRepository } from '../repositories/price-history.repository.ts'
import { broadcast, failureCode } from './gold-price.service.ts'

/** The cron job: one message with every board and the menu buttons to every configured destination (chat and group). Never throws. */
export async function runDailyBroadcast(
  sources: GoldPriceRepository[],
  notifiers: NotificationRepository[],
  history?: PriceHistoryRepository
): Promise<void> {
  const settled = await Promise.allSettled(notifiers.map((n) => broadcast(sources, n, history)))
  settled.forEach((s, i) => {
    if (s.status === 'rejected') console.error(`scheduled broadcast to ${notifiers[i]!.target} failed: ${failureCode(s.reason)}`)
  })
}
