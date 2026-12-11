import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/common/http/error-code.ts'
import { answerCallbackQuery, escapeHtml, getWebhookInfo, setWebhook } from '../../src/lib/telegram.ts'
import { json, mockFetch } from '../helpers.ts'

const creds = { botToken: '123456:SECRET-TOKEN' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('escapeHtml', () => {
  it('escapes &, < and >', () => {
    expect(escapeHtml('a <b> & c')).toBe('a &lt;b&gt; &amp; c')
  })
})

describe('Telegram failures', () => {
  it('maps a failure to TELEGRAM_ERROR without the token, with retry-after on 429', async () => {
    mockFetch({ '/answerCallbackQuery': () => json({ ok: false, error_code: 429, parameters: { retry_after: 7 } }, 429) })
    const error = (await answerCallbackQuery(creds, 'cb').catch((e: unknown) => e)) as AppError
    expect(error).toBeInstanceOf(AppError)
    expect(error.code).toBe('TELEGRAM_ERROR')
    expect(error.extra).toEqual({ retryAfterSeconds: 7 })
    expect(JSON.stringify([error.message, error.extra])).not.toContain('SECRET-TOKEN')
  })

  it('maps a network failure to TELEGRAM_ERROR', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('connect failed for https://api.telegram.org/bot123456:SECRET-TOKEN/answerCallbackQuery')
    })
    const error = (await answerCallbackQuery(creds, 'cb').catch((e: unknown) => e)) as AppError
    expect(error.code).toBe('TELEGRAM_ERROR')
    expect(error.message).not.toContain('SECRET-TOKEN')
  })
})

describe('webhook calls', () => {
  it('answers a callback query', async () => {
    const fetch = mockFetch({ '/answerCallbackQuery': () => json({ ok: true }) })
    await answerCallbackQuery(creds, 'cb1')
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toEqual({ callback_query_id: 'cb1' })
  })

  it('sets the webhook with the secret token', async () => {
    const fetch = mockFetch({ '/setWebhook': () => json({ ok: true }) })
    await setWebhook(creds, 'https://x.dev/telegram/webhook', 'sekret')
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toMatchObject({
      url: 'https://x.dev/telegram/webhook',
      secret_token: 'sekret'
    })
  })

  it('reads the webhook info', async () => {
    mockFetch({
      '/getWebhookInfo': () => json({ ok: true, result: { url: 'https://x.dev/w', pending_update_count: 2, last_error_message: 'boom' } })
    })
    expect(await getWebhookInfo(creds)).toEqual({ url: 'https://x.dev/w', pendingUpdateCount: 2, lastErrorMessage: 'boom' })
  })
})
