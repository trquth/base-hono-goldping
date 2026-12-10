import type { Target } from '../common/gold/types.ts'

/** One inline button; `data` comes back to the webhook when it is pressed. */
export type Button = { text: string; data: string }

export type SendOptions = {
  /** One row of inline buttons under the message. */
  buttons?: Button[]
}

/** Where messages go: one Telegram destination (`chat` or `group`). Services depend on this abstract class only. */
export abstract class NotificationRepository {
  abstract readonly target: Target

  /** Sends Telegram HTML built by a service (every value escaped). Throws 502 TELEGRAM_ERROR when it cannot be delivered. */
  abstract send(html: string, options?: SendOptions): Promise<void>

  /** Answers a pressed inline button so Telegram stops its spinner. */
  abstract acknowledge(callbackQueryId: string): Promise<void>
}
