import type { Target } from '../common/gold/types.ts'
import { sendTelegramMessage, type BuzzCredentials } from '../lib/buzz.ts'
import { answerCallbackQuery, type TelegramCredentials } from '../lib/telegram.ts'
import { NotificationRepository, type SendOptions } from './notification.repository.ts'

/**
 * One Telegram destination. Messages go out through the buzz notifier with our bot (so button presses still reach our
 * webhook); answering a pressed button is a direct Bot API call, which buzz does not offer.
 */
export class TelegramNotificationRepository extends NotificationRepository {
  constructor(
    readonly target: Target,
    private readonly credentials: TelegramCredentials,
    private readonly chatId: string,
    private readonly buzz: BuzzCredentials
  ) {
    super()
  }

  send(html: string, options?: SendOptions): Promise<void> {
    return sendTelegramMessage(this.buzz, {
      botToken: this.credentials.botToken,
      chatId: this.chatId,
      html,
      ...(options?.buttons ? { buttons: options.buttons } : {})
    })
  }

  acknowledge(callbackQueryId: string): Promise<void> {
    return answerCallbackQuery(this.credentials, callbackQueryId)
  }
}
