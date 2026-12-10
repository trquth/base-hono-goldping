import { ErrorCode, err } from '../common/http/error-code.ts'
import { httpRequest } from '../common/http/http-client.ts'

export type TelegramCredentials = { botToken: string }

/** One inline button; `data` comes back as `callback_query.data` (Telegram allows 1 to 64 bytes). */
export type TelegramButton = { text: string; data: string }

export type WebhookInfo = {
  url: string
  pendingUpdateCount: number
  lastErrorMessage: string | null
}

const REQUEST_TIMEOUT_MS = 10_000
const ERROR_MESSAGE = 'Could not reach Telegram.'

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

type TelegramResponse = {
  ok?: boolean
  error_code?: number
  parameters?: { retry_after?: number }
  result?: unknown
}

function telegramError(extra?: Record<string, unknown>) {
  return err(502, ErrorCode.TELEGRAM_ERROR, ERROR_MESSAGE, extra)
}

/**
 * Calls one Bot API method. Any failure is a 502 TELEGRAM_ERROR whose message and fields never contain the bot token
 * (it is part of the URL; `httpRequest` keeps no URL in its errors).
 */
async function call(
  { botToken }: TelegramCredentials,
  method: string,
  json?: Record<string, unknown>
): Promise<TelegramResponse> {
  let body: TelegramResponse
  try {
    const res = await httpRequest<TelegramResponse>(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: 'POST',
      json: json ?? {},
      timeoutMs: REQUEST_TIMEOUT_MS
    })
    body = res.data
  } catch {
    throw telegramError()
  }
  if (body?.ok === true) return body

  const retryAfter = body?.error_code === 429 ? body.parameters?.retry_after : undefined
  throw telegramError(typeof retryAfter === 'number' ? { retryAfterSeconds: retryAfter } : undefined)
}

/**
 * Sends `html` (Telegram HTML, every value already escaped by the caller) with link previews off, and one row of inline
 * buttons when given.
 */
export async function sendMessage(
  credentials: TelegramCredentials,
  chatId: string,
  html: string,
  buttons?: TelegramButton[]
): Promise<void> {
  await call(credentials, 'sendMessage', {
    chat_id: chatId,
    text: html,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(buttons && buttons.length > 0
      ? { reply_markup: { inline_keyboard: [buttons.map((b) => ({ text: b.text, callback_data: b.data }))] } }
      : {})
  })
}

/** Stops the spinner on a pressed inline button. */
export async function answerCallbackQuery(credentials: TelegramCredentials, callbackQueryId: string): Promise<void> {
  await call(credentials, 'answerCallbackQuery', { callback_query_id: callbackQueryId })
}

/** Points the bot at `url`; Telegram then sends `secretToken` back in `X-Telegram-Bot-Api-Secret-Token`. */
export async function setWebhook(credentials: TelegramCredentials, url: string, secretToken: string): Promise<void> {
  await call(credentials, 'setWebhook', { url, secret_token: secretToken, allowed_updates: ['callback_query'] })
}

export async function getWebhookInfo(credentials: TelegramCredentials): Promise<WebhookInfo> {
  const { result } = await call(credentials, 'getWebhookInfo')
  const info = (result ?? {}) as { url?: string; pending_update_count?: number; last_error_message?: string }
  return {
    url: info.url ?? '',
    pendingUpdateCount: info.pending_update_count ?? 0,
    lastErrorMessage: info.last_error_message ?? null
  }
}
