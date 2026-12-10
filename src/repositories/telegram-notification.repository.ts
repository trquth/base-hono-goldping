import type { Target } from '../common/gold/types.ts'
import { answerCallbackQuery, sendMessage, type TelegramCredentials } from '../lib/telegram.ts'
import { NotificationRepository, type SendOptions } from './notification.repository.ts'

export class TelegramNotificationRepository extends NotificationRepository {
  constructor(
    readonly target: Target,
    private readonly credentials: TelegramCredentials,
    private readonly chatId: string
  ) {
    super()
  }

  send(html: string, options?: SendOptions): Promise<void> {
    return sendMessage(this.credentials, this.chatId, html, options?.buttons)
  }

  acknowledge(callbackQueryId: string): Promise<void> {
    return answerCallbackQuery(this.credentials, callbackQueryId)
  }
}
