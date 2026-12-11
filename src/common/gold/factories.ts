import type { GoldPriceRepository } from '../../repositories/gold-price.repository.ts'
import { MiHongGoldPriceRepository } from '../../repositories/mihong-gold-price.repository.ts'
import type { NotificationRepository } from '../../repositories/notification.repository.ts'
import { KvPriceHistoryRepository, type PriceHistoryRepository } from '../../repositories/price-history.repository.ts'
import { PnjGoldPriceRepository } from '../../repositories/pnj-gold-price.repository.ts'
import { DojiGoldPriceRepository } from '../../repositories/doji-gold-price.repository.ts'
import { SjcGoldPriceRepository } from '../../repositories/sjc-gold-price.repository.ts'
import { TelegramNotificationRepository } from '../../repositories/telegram-notification.repository.ts'
import { TelegramApiWebhookRepository, type TelegramWebhookRepository } from '../../repositories/telegram-webhook.repository.ts'

type NotifierEnv = Partial<
  Pick<Env, 'TELEGRAM_BOT_TOKEN' | 'TELEGRAM_CHAT_ID' | 'TELEGRAM_GROUP_ID' | 'NOTIFY_API_KEY' | 'BUZZ_URL'>
>
type WebhookEnv = Partial<Pick<Env, 'TELEGRAM_BOT_TOKEN' | 'TELEGRAM_WEBHOOK_SECRET'>>

/** Required bindings cannot be left unset, so a blank value or the placeholder `disabled` means "off". */
export function isSet(value: string | undefined): value is string {
  const v = value?.trim()
  return !!v && v.toLowerCase() !== 'disabled'
}

/** Every price source; none needs a secret. */
export function createGoldPrices(): GoldPriceRepository[] {
  return [
    new MiHongGoldPriceRepository(),
    new SjcGoldPriceRepository(),
    new DojiGoldPriceRepository(),
    new PnjGoldPriceRepository()
  ]
}

const DEFAULT_BUZZ_URL = 'https://buzz.tranquthien.workers.dev'

/**
 * One repository per configured destination: the private chat, and the group when its id is set. Messages are sent
 * through buzz, so none is configured without the bot token and buzz's NOTIFY_API_KEY.
 */
export function createNotifiers(env: NotifierEnv): NotificationRepository[] {
  const notifiers: NotificationRepository[] = []
  if (!isSet(env.TELEGRAM_BOT_TOKEN) || !isSet(env.NOTIFY_API_KEY)) return notifiers
  const credentials = { botToken: env.TELEGRAM_BOT_TOKEN }
  const buzz = { baseUrl: isSet(env.BUZZ_URL) ? env.BUZZ_URL.trim() : DEFAULT_BUZZ_URL, apiKey: env.NOTIFY_API_KEY }
  if (isSet(env.TELEGRAM_CHAT_ID)) {
    notifiers.push(new TelegramNotificationRepository('chat', credentials, env.TELEGRAM_CHAT_ID, buzz))
  }
  if (isSet(env.TELEGRAM_GROUP_ID)) {
    notifiers.push(new TelegramNotificationRepository('group', credentials, env.TELEGRAM_GROUP_ID, buzz))
  }
  return notifiers
}

/** The saved latest prices, in the KV namespace PRICES; undefined (no changes shown) when it is not bound. */
export function createPriceHistory(env: Partial<Pick<Env, 'PRICES'>>): PriceHistoryRepository | undefined {
  return env.PRICES ? new KvPriceHistoryRepository(env.PRICES) : undefined
}

export function createWebhook(env: WebhookEnv): TelegramWebhookRepository | undefined {
  if (!isSet(env.TELEGRAM_BOT_TOKEN) || !isSet(env.TELEGRAM_WEBHOOK_SECRET)) return undefined
  return new TelegramApiWebhookRepository({ botToken: env.TELEGRAM_BOT_TOKEN }, env.TELEGRAM_WEBHOOK_SECRET)
}
