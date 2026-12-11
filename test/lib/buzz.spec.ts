import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../src/common/http/error-code.ts'
import { sendTelegramMessage } from '../../src/lib/buzz.ts'
import { TelegramNotificationRepository } from '../../src/repositories/telegram-notification.repository.ts'
import { json, mockFetch } from '../helpers.ts'

const buzz = { baseUrl: 'https://buzz.example.dev/', apiKey: 'BUZZ-SECRET-KEY' }
const message = { botToken: '123456:SECRET-TOKEN', chatId: '-1009876', html: '<b>hi</b>' }
const SECRETS = ['BUZZ-SECRET-KEY', 'SECRET-TOKEN', '-1009876']

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const sent = { success: true, data: { sent: true, messageId: 42 }, message: 'OK', timestamp: 't' }
const failure = (code: string, extra: Record<string, unknown> = {}) => ({
  success: false,
  error: { code, message: 'x', ...extra },
  timestamp: 't'
})

async function failureOf(promise: Promise<unknown>): Promise<AppError> {
  const error = (await promise.catch((e: unknown) => e)) as AppError
  expect(error).toBeInstanceOf(AppError)
  expect(error.status).toBe(502)
  expect(error.code).toBe('TELEGRAM_ERROR')
  expect(error.message).toBe('Could not reach Telegram.')
  const text = JSON.stringify([error.message, error.extra])
  for (const secret of SECRETS) expect(text).not.toContain(secret)
  return error
}

describe('sendTelegramMessage', () => {
  it('posts HTML with the bearer key to /notify/telegram/messages, without buttons by default', async () => {
    const fetch = mockFetch({ '/notify/telegram/messages': () => json(sent) })
    await sendTelegramMessage(buzz, message)
    const [url, init] = fetch.mock.calls[0]!
    expect(String(url)).toBe('https://buzz.example.dev/notify/telegram/messages')
    expect(init!.method).toBe('POST')
    expect((init!.headers as Record<string, string>).authorization).toBe('Bearer BUZZ-SECRET-KEY')
    expect(JSON.parse(String(init!.body))).toEqual({
      botToken: '123456:SECRET-TOKEN',
      chatId: '-1009876',
      text: '<b>hi</b>',
      parseMode: 'HTML'
    })
  })

  it('sends the buttons as one row of callbackData buttons', async () => {
    const fetch = mockFetch({ '/notify/telegram/messages': () => json(sent) })
    await sendTelegramMessage(buzz, {
      ...message,
      buttons: [
        { text: '🏆 Mi Hong', data: 'MIHONG' },
        { text: '🏅 SJC', data: 'SJC' }
      ]
    })
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body)).buttons).toEqual([
      [
        { text: '🏆 Mi Hong', callbackData: 'MIHONG' },
        { text: '🏅 SJC', callbackData: 'SJC' }
      ]
    ])
  })

  it('passes on retryAfterSeconds when Telegram rate-limits', async () => {
    mockFetch({ '/notify/telegram/messages': () => json(failure('TELEGRAM_ERROR', { retryAfterSeconds: 7 }), 502) })
    const error = await failureOf(sendTelegramMessage(buzz, message))
    expect(error.extra).toEqual({ upstreamStatus: 502, upstreamCode: 'TELEGRAM_ERROR', retryAfterSeconds: 7 })
  })

  it.each([
    ['a wrong key (401)', () => json(failure('UNAUTHORIZED'), 401), { upstreamStatus: 401, upstreamCode: 'UNAUTHORIZED' }],
    ['a rejected body (422)', () => json(failure('VALIDATION_ERROR'), 422), { upstreamStatus: 422, upstreamCode: 'VALIDATION_ERROR' }],
    ['Telegram rejecting it (502)', () => json(failure('TELEGRAM_ERROR'), 502), { upstreamStatus: 502, upstreamCode: 'TELEGRAM_ERROR' }],
    ['a 200 without success', () => json({ success: false }), { upstreamStatus: 200 }],
    // What a Worker gets instead of buzz's JSON when Cloudflare refuses the fetch (error 1042).
    ['a Cloudflare error page (403)', () => new Response('<html>error code: 1042</html>', { status: 403 }), { upstreamStatus: 403 }]
  ])('maps %s to TELEGRAM_ERROR with what buzz answered and no secret', async (_name, respond, extra) => {
    mockFetch({ '/notify/telegram/messages': respond })
    const error = await failureOf(sendTelegramMessage(buzz, message))
    expect(error.extra).toEqual(extra)
  })

  it('passes on only a code-like error.code, never free text', async () => {
    mockFetch({
      '/notify/telegram/messages': () => json(failure('bad token 123456:SECRET-TOKEN for chat -1009876'), 502)
    })
    const error = await failureOf(sendTelegramMessage(buzz, message))
    expect(error.extra).toEqual({ upstreamStatus: 502 })
  })

  it('maps buzz being unreachable to TELEGRAM_ERROR without any secret', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('connect failed: Bearer BUZZ-SECRET-KEY 123456:SECRET-TOKEN -1009876')
    })
    const error = await failureOf(sendTelegramMessage(buzz, message))
    expect(error.extra).toEqual({})
  })
})

describe('TelegramNotificationRepository', () => {
  const repo = new TelegramNotificationRepository('chat', { botToken: '123456:SECRET-TOKEN' }, '-1009876', buzz)

  it('sends through buzz with our bot and chat', async () => {
    const fetch = mockFetch({ '/notify/telegram/messages': () => json(sent) })
    await repo.send('<b>x</b>', { buttons: [{ text: 'SJC', data: 'SJC' }] })
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toMatchObject({
      botToken: '123456:SECRET-TOKEN',
      chatId: '-1009876',
      buttons: [[{ text: 'SJC', callbackData: 'SJC' }]]
    })
  })

  it('answers a pressed button directly with the Bot API', async () => {
    const fetch = mockFetch({ '/answerCallbackQuery': () => json({ ok: true }) })
    await repo.acknowledge('cb1')
    expect(String(fetch.mock.calls[0]![0])).toBe('https://api.telegram.org/bot123456:SECRET-TOKEN/answerCallbackQuery')
  })
})
