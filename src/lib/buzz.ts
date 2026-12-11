import { ErrorCode, err } from '../common/http/error-code.ts'
import { httpRequest } from '../common/http/http-client.ts'

/** The buzz notifier (base-hono-buzz) and its NOTIFY_API_KEY. */
export type BuzzCredentials = { baseUrl: string; apiKey: string }

/** One inline button; `data` comes back as `callback_query.data` to this Worker's webhook (the bot is ours). */
export type BuzzButton = { text: string; data: string }

export type BuzzTelegramMessage = {
  botToken: string
  chatId: string
  /** Telegram HTML, every value already escaped by the caller. */
  html: string
  /** One row of inline buttons. */
  buttons?: BuzzButton[]
}

const REQUEST_TIMEOUT_MS = 15_000
const ERROR_MESSAGE = 'Could not reach Telegram.'

type BuzzResponse = {
  success?: boolean
  error?: { code?: unknown; retryAfterSeconds?: unknown }
}

/** Only an error code like `UNAUTHORIZED` is passed on: never free text, which could echo a secret. */
const UPSTREAM_CODE = /^[A-Z_]{1,40}$/

/**
 * Sends one Telegram message with our bot through buzz's POST /notify/telegram/messages (link previews off there).
 * Any failure (unreachable, 401, 422, Telegram rejecting it) is a 502 TELEGRAM_ERROR that never carries the bot token,
 * the buzz key or the chat id. When buzz (or a Cloudflare error page in its place) answered, the error carries
 * `upstreamStatus` and, for buzz's own errors, `upstreamCode`; `retryAfterSeconds` is passed on when Telegram rate-limits.
 */
export async function sendTelegramMessage(
  { baseUrl, apiKey }: BuzzCredentials,
  { botToken, chatId, html, buttons }: BuzzTelegramMessage
): Promise<void> {
  let body: BuzzResponse | undefined
  let ok = false
  let status = 0
  try {
    const res = await httpRequest<BuzzResponse>(`${baseUrl.replace(/\/+$/, '')}/notify/telegram/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}` },
      json: {
        botToken,
        chatId,
        text: html,
        parseMode: 'HTML',
        ...(buttons && buttons.length > 0
          ? { buttons: [buttons.map((b) => ({ text: b.text, callbackData: b.data }))] }
          : {})
      },
      timeoutMs: REQUEST_TIMEOUT_MS,
      lenient: true
    })
    body = res.data
    ok = res.ok
    status = res.status
  } catch {
    throw err(502, ErrorCode.TELEGRAM_ERROR, ERROR_MESSAGE)
  }
  if (ok && body?.success === true) return

  const code = body?.error?.code
  const retryAfter = body?.error?.retryAfterSeconds
  throw err(502, ErrorCode.TELEGRAM_ERROR, ERROR_MESSAGE, {
    upstreamStatus: status,
    ...(typeof code === 'string' && UPSTREAM_CODE.test(code) ? { upstreamCode: code } : {}),
    ...(typeof retryAfter === 'number' ? { retryAfterSeconds: retryAfter } : {})
  })
}
