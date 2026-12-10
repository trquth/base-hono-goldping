import type { GoldPriceRepository } from '../../repositories/gold-price.repository.ts'
import { MiHongGoldPriceRepository } from '../../repositories/mihong-gold-price.repository.ts'
import type { NotificationRepository } from '../../repositories/notification.repository.ts'
import { PnjGoldPriceRepository } from '../../repositories/pnj-gold-price.repository.ts'
import { SjcGoldPriceRepository } from '../../repositories/sjc-gold-price.repository.ts'
import { TelegramNotificationRepository } from '../../repositories/telegram-notification.repository.ts'
import { TelegramApiWebhookRepository, type TelegramWebhookRepository } from '../../repositories/telegram-webhook.repository.ts'

type NotifierEnv = Partial<Pick<Env, 'TELEGRAM_BOT_TOKEN' | 'TELEGRAM_CHAT_ID' | 'TELEGRAM_GROUP_ID'>>
type WebhookEnv = Partial<Pick<Env, 'TELEGRAM_BOT_TOKEN' | 'TELEGRAM_WEBHOOK_SECRET'>>

/** Required bindings cannot be left unset, so a blank value or the placeholder `disabled` means "off". */
export function isSet(value: string | undefined): value is string {
  const v = value?.trim()
  return !!v && v.toLowerCase() !== 'disabled'
}

/** Every price source; none needs a secret except Mi Hong's optional cookie. */
export function createGoldPrices(env: Partial<Pick<Env, 'MIHONG_COOKIE'>>): GoldPriceRepository[] {
  return [
    new MiHongGoldPriceRepository(isSet(env.MIHONG_COOKIE) ? env.MIHONG_COOKIE : undefined),
    new SjcGoldPriceRepository(),
    new PnjGoldPriceRepository()
  ]
}

/** One repository per configured destination: the private chat, and the group when its id is set. */
export function createNotifiers(env: NotifierEnv): NotificationRepository[] {
  const notifiers: NotificationRepository[] = []
  if (!isSet(env.TELEGRAM_BOT_TOKEN)) return notifiers
  const credentials = { botToken: env.TELEGRAM_BOT_TOKEN }
  if (isSet(env.TELEGRAM_CHAT_ID)) notifiers.push(new TelegramNotificationRepository('chat', credentials, env.TELEGRAM_CHAT_ID))
  if (isSet(env.TELEGRAM_GROUP_ID)) notifiers.push(new TelegramNotificationRepository('group', credentials, env.TELEGRAM_GROUP_ID))
  return notifiers
}

export function createWebhook(env: WebhookEnv): TelegramWebhookRepository | undefined {
  if (!isSet(env.TELEGRAM_BOT_TOKEN) || !isSet(env.TELEGRAM_WEBHOOK_SECRET)) return undefined
  return new TelegramApiWebhookRepository({ botToken: env.TELEGRAM_BOT_TOKEN }, env.TELEGRAM_WEBHOOK_SECRET)
}
