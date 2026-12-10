import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/common/http/error-code.ts'
import { answerCallbackQuery, escapeHtml, getWebhookInfo, sendMessage, setWebhook } from '../../src/lib/telegram.ts'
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

describe('sendMessage', () => {
  it('posts HTML to the chat with previews off and no keyboard by default', async () => {
    const fetch = mockFetch({ '/sendMessage': () => json({ ok: true }) })
    await sendMessage(creds, '-1001', '<b>hi</b>')
    const [url, init] = fetch.mock.calls[0]!
    expect(String(url)).toBe('https://api.telegram.org/bot123456:SECRET-TOKEN/sendMessage')
    expect(JSON.parse(String(init!.body))).toEqual({
      chat_id: '-1001',
      text: '<b>hi</b>',
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  })

  it('sends one row of inline buttons', async () => {
    const fetch = mockFetch({ '/sendMessage': () => json({ ok: true }) })
    await sendMessage(creds, '1', 'menu', [{ text: 'SJC', data: 'SJC' }])
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body)).reply_markup).toEqual({
      inline_keyboard: [[{ text: 'SJC', callback_data: 'SJC' }]]
    })
  })

  it('maps a failure to TELEGRAM_ERROR without the token, with retry-after on 429', async () => {
    mockFetch({ '/sendMessage': () => json({ ok: false, error_code: 429, parameters: { retry_after: 7 } }, 429) })
    const error = (await sendMessage(creds, '1', 'x').catch((e) => e)) as AppError
    expect(error).toBeInstanceOf(AppError)
    expect(error.code).toBe('TELEGRAM_ERROR')
    expect(error.extra).toEqual({ retryAfterSeconds: 7 })
    expect(JSON.stringify([error.message, error.extra])).not.toContain('SECRET-TOKEN')
  })

  it('maps a network failure to TELEGRAM_ERROR', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('connect failed for https://api.telegram.org/bot123456:SECRET-TOKEN/sendMessage')
    })
    const error = (await sendMessage(creds, '1', 'x').catch((e) => e)) as AppError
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
