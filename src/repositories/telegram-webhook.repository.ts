import { getWebhookInfo, setWebhook, type TelegramCredentials, type WebhookInfo } from '../lib/telegram.ts'

/** The bot's webhook registration. Admin only: used by `/telegram/set-webhook` and `/telegram/webhook-info`. */
export abstract class TelegramWebhookRepository {
  abstract set(url: string): Promise<void>
  abstract info(): Promise<WebhookInfo>
}

export class TelegramApiWebhookRepository extends TelegramWebhookRepository {
  constructor(
    private readonly credentials: TelegramCredentials,
    private readonly secretToken: string
  ) {
    super()
  }

  set(url: string): Promise<void> {
    return setWebhook(this.credentials, url, this.secretToken)
  }

  info(): Promise<WebhookInfo> {
    return getWebhookInfo(this.credentials)
  }
}
