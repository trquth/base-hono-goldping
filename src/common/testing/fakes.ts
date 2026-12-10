import type { GoldPrices, Provider, Target } from '../gold/types.ts'
import type { WebhookInfo } from '../../lib/telegram.ts'
import { GoldPriceRepository } from '../../repositories/gold-price.repository.ts'
import { NotificationRepository, type SendOptions } from '../../repositories/notification.repository.ts'
import { TelegramWebhookRepository } from '../../repositories/telegram-webhook.repository.ts'

/** A price source for tests: answers with a fixed board, or fails. */
export class InMemoryGoldPriceRepository extends GoldPriceRepository {
  constructor(
    readonly provider: Provider,
    private readonly result: GoldPrices | Error
  ) {
    super()
  }

  async fetch(): Promise<GoldPrices> {
    if (this.result instanceof Error) throw this.result
    return this.result
  }
}

/** A Telegram destination for tests: records what was sent, and can be told to fail. */
export class InMemoryNotificationRepository extends NotificationRepository {
  readonly sent: string[] = []
  /** The options of each message in `sent`, same order. */
  readonly sentWith: SendOptions[] = []
  readonly acknowledged: string[] = []

  constructor(
    readonly target: Target = 'chat',
    private readonly failWith?: Error
  ) {
    super()
  }

  async send(html: string, options: SendOptions = {}): Promise<void> {
    if (this.failWith) throw this.failWith
    this.sent.push(html)
    this.sentWith.push(options)
  }

  async acknowledge(callbackQueryId: string): Promise<void> {
    this.acknowledged.push(callbackQueryId)
  }
}

export class InMemoryTelegramWebhookRepository extends TelegramWebhookRepository {
  readonly urls: string[] = []

  async set(url: string): Promise<void> {
    this.urls.push(url)
  }

  async info(): Promise<WebhookInfo> {
    return { url: this.urls.at(-1) ?? '', pendingUpdateCount: 0, lastErrorMessage: null }
  }
}
