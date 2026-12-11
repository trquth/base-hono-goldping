import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, type AppDeps } from '../../src/app.ts'
import { PROVIDERS, type Provider } from '../../src/common/gold/types.ts'
import { ErrorCode, err } from '../../src/common/http/error-code.ts'
import {
  InMemoryGoldPriceRepository,
  InMemoryNotificationRepository,
  InMemoryPriceHistoryRepository,
  InMemoryTelegramWebhookRepository
} from '../../src/common/testing/fakes.ts'
import { board, read } from '../helpers.ts'

const KEY = 'k'.repeat(32)
const SECRET = 'whsec_123'
const env = { API_KEY: KEY, TELEGRAM_WEBHOOK_SECRET: SECRET } as unknown as Env

function setup(over: AppDeps = {}) {
  const chat = new InMemoryNotificationRepository('chat')
  const group = new InMemoryNotificationRepository('group')
  const webhook = new InMemoryTelegramWebhookRepository()
  const app = createApp({
    prices: [
      new InMemoryGoldPriceRepository('mihong', board('mihong')),
      new InMemoryGoldPriceRepository('sjc', err(502, ErrorCode.PROVIDER_ERROR, 'x')),
      new InMemoryGoldPriceRepository('doji', board('doji')),
      new InMemoryGoldPriceRepository('pnj', board('pnj'))
    ],
    notifiers: [chat, group],
    webhook,
    ...over
  })
  const call = (path: string, init: RequestInit = {}, headers: Record<string, string> = { authorization: `Bearer ${KEY}` }) =>
    app.request(path, { ...init, headers: { 'content-type': 'application/json', ...headers } }, env)
  const post = (path: string, body: unknown, headers?: Record<string, string>) =>
    call(path, { method: 'POST', body: JSON.stringify(body) }, headers)
  return { app, chat, group, webhook, call, post }
}

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => vi.restoreAllMocks())

describe('health', () => {
  it('answers on / and /health without auth', async () => {
    const { call } = setup()
    for (const path of ['/', '/health']) {
      const res = await call(path, {}, {})
      expect(res.status).toBe(200)
      expect((await read(res)).data.status).toBe('ok')
    }
  })

  it('answers 404 for an unknown path', async () => {
    expect((await setup().call('/nope', {}, {})).status).toBe(404)
  })
})

describe('auth', () => {
  it.each([
    ['GET', '/prices'],
    ['GET', '/prices/sjc'],
    ['GET', '/prices/doji'],
    ['POST', '/notify'],
    ['POST', '/telegram/set-webhook'],
    ['GET', '/telegram/webhook-info']
  ])('%s %s needs the bearer key', async (method, path) => {
    const { call } = setup()
    for (const headers of [{}, { authorization: 'Bearer wrong' }] as Record<string, string>[]) {
      const res = await call(path, { method }, headers)
      expect(res.status).toBe(401)
      expect((await read(res)).error.code).toBe('UNAUTHORIZED')
    }
  })
})

describe('GET /prices', () => {
  it('lists the boards that answered and the providers that failed', async () => {
    const res = await setup().call('/prices')
    expect(res.status).toBe(200)
    const { data } = await read(res)
    expect(data.prices.map((p: { provider: string }) => p.provider)).toEqual(['mihong', 'doji', 'pnj'])
    expect(data.failed).toEqual(['sjc'])
  })

  it('answers 502 when no provider answered', async () => {
    const fail = (p: Provider) => new InMemoryGoldPriceRepository(p, err(502, ErrorCode.PROVIDER_ERROR, 'x'))
    const res = await setup({ prices: PROVIDERS.map(fail) }).call('/prices')
    expect(res.status).toBe(502)
    expect((await read(res)).error.code).toBe('PROVIDER_ERROR')
  })

  it('returns one board, 502 when that provider fails and 422 for an unknown one', async () => {
    const { call } = setup()
    expect((await read(await call('/prices/mihong'))).data.provider).toBe('mihong')
    const failed = await call('/prices/sjc')
    expect(failed.status).toBe(502)
    expect((await read(failed)).error).toMatchObject({ code: 'PROVIDER_ERROR' })
    expect((await read(await call('/prices/doji'))).data.provider).toBe('doji')
    const unknown = await call('/prices/gold')
    expect(unknown.status).toBe(422)
    expect((await read(unknown)).error.message).toBe('Must be mihong, sjc, doji or pnj.')
  })
})

describe('price changes', () => {
  // Mi Hong's SJC buy was 149 500 000 before it moved to 150 000 000 (board('mihong')).
  const saved = () => {
    const history = new InMemoryPriceHistoryRepository()
    history.records.set('mihong', {
      savedAt: '2026-12-10T00:00:00.000Z',
      quotes: { SJC: { buy: 149_500_000, sell: 152_000_000, buyPrev: null, sellPrev: null } }
    })
    return history
  }

  it('GET /prices and /prices/{provider} return the changes and save the prices', async () => {
    const history = saved()
    const { call } = setup({ history })
    const first = (await read(await call('/prices'))).data
    expect(first.prices[0].quotes[0]).toMatchObject({ label: 'SJC', buyChange: 500_000, sellChange: null })
    expect(history.records.get('mihong')!.quotes.SJC).toMatchObject({ buy: 150_000_000, buyPrev: 149_500_000 })
    const writes = history.writes
    expect(writes).toBeGreaterThan(0)
    // Unchanged prices: the same change is shown and nothing new is written.
    const second = (await read(await call('/prices'))).data
    expect(second.prices[0].quotes[0].buyChange).toBe(500_000)
    expect((await read(await call('/prices/mihong'))).data.quotes[0].buyChange).toBe(500_000)
    expect(history.writes).toBe(writes)
  })

  it('POST /notify saves the prices and shows the changes', async () => {
    const history = saved()
    const { post, chat } = setup({ history })
    expect((await post('/notify', {})).status).toBe(200)
    expect(chat.sent[0]).toContain('<i>Mua</i> <b>150 tr</b> (+0,5)')
    expect(history.records.get('mihong')!.quotes.SJC).toMatchObject({ buy: 150_000_000, buyPrev: 149_500_000 })
    expect([...history.records.keys()].sort()).toEqual(['doji', 'mihong', 'pnj'])
    // Nothing moved since: a second /notify writes no provider.
    const writes = history.writes
    expect((await post('/notify', {})).status).toBe(200)
    expect(history.writes).toBe(writes)
  })
})

describe('POST /notify', () => {
  it('sends to the private chat by default and reports each provider', async () => {
    const { post, chat, group } = setup()
    const res = await post('/notify', {})
    expect(res.status).toBe(200)
    expect((await read(res)).data).toEqual({ sent: true, target: 'chat', results: { mihong: 'sent', sjc: 'failed', doji: 'sent', pnj: 'sent' } })
    expect(chat.sent).toHaveLength(1)
    expect(group.sent).toEqual([])
  })

  it('sends only the named providers to the group', async () => {
    const { post, group } = setup()
    const res = await post('/notify', { target: 'group', providers: ['pnj'] })
    expect((await read(res)).data.results).toEqual({ pnj: 'sent' })
    expect(group.sent).toHaveLength(1)
  })

  it('ignores a caller-supplied chat id', async () => {
    const { post, chat } = setup()
    expect((await post('/notify', { chat_id: '999' })).status).toBe(200)
    expect(chat.sent).toHaveLength(1)
  })

  it('answers 503 NOT_CONFIGURED when the target has no destination', async () => {
    const { post } = setup({ notifiers: [new InMemoryNotificationRepository('chat')] })
    const res = await post('/notify', { target: 'group' })
    expect(res.status).toBe(503)
    expect((await read(res)).error.code).toBe('NOT_CONFIGURED')
  })

  it('answers 503 NOT_CONFIGURED for the chat when the buzz key is disabled', async () => {
    const app = createApp({ prices: [new InMemoryGoldPriceRepository('sjc', board('sjc'))] })
    const configured = { ...env, TELEGRAM_BOT_TOKEN: '1:t', TELEGRAM_CHAT_ID: '10', NOTIFY_API_KEY: 'disabled' } as Env
    const res = await app.request(
      '/notify',
      {
        method: 'POST',
        body: JSON.stringify({ target: 'chat' }),
        headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` }
      },
      configured
    )
    expect(res.status).toBe(503)
    expect((await read(res)).error).toMatchObject({ code: 'NOT_CONFIGURED', message: 'Telegram chat is not configured.' })
  })

  it('answers 422 for an invalid body', async () => {
    const { post } = setup()
    for (const body of [{ target: 'everyone' }, { providers: [] }, { providers: ['gold'] }]) {
      const res = await post('/notify', body)
      expect(res.status).toBe(422)
      expect((await read(res)).error.code).toBe('VALIDATION_ERROR')
    }
  })

  it('passes a Telegram failure through as 502 TELEGRAM_ERROR with Retry-After', async () => {
    const down = new InMemoryNotificationRepository('chat', err(502, ErrorCode.TELEGRAM_ERROR, 'x', { retryAfterSeconds: 5 }))
    const res = await setup({ notifiers: [down] }).post('/notify', {})
    expect(res.status).toBe(502)
    expect(res.headers.get('retry-after')).toBe('5')
    expect((await read(res)).error.code).toBe('TELEGRAM_ERROR')
  })
})

describe('POST /telegram/webhook', () => {
  const update = { update_id: 1, callback_query: { id: 'cb1', data: 'MIHONG', from: { id: 1 } } }

  it('needs Telegram\'s secret token; the API key is not enough', async () => {
    const { post } = setup()
    for (const headers of [{}, { authorization: `Bearer ${KEY}` }, { 'x-telegram-bot-api-secret-token': 'wrong' }] as Record<string, string>[]) {
      expect((await post('/telegram/webhook', update, headers)).status).toBe(401)
    }
  })

  it('fails closed when no secret is configured', async () => {
    const { app } = setup()
    const res = await app.request(
      '/telegram/webhook',
      { method: 'POST', body: '{}', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': '' } },
      { API_KEY: KEY } as unknown as Env
    )
    expect(res.status).toBe(401)
  })

  it('handles a pressed button and answers 200', async () => {
    const { post, chat } = setup()
    const res = await post('/telegram/webhook', update, { 'x-telegram-bot-api-secret-token': SECRET })
    expect(res.status).toBe(200)
    expect(chat.acknowledged).toEqual(['cb1'])
    expect(chat.sent).toHaveLength(1)
  })

  it('answers 200 for updates it does not use, and when the provider fails', async () => {
    const { post, chat } = setup()
    const headers = { 'x-telegram-bot-api-secret-token': SECRET }
    expect((await post('/telegram/webhook', { update_id: 2, message: { text: 'hi' } }, headers)).status).toBe(200)
    expect((await post('/telegram/webhook', { callback_query: { id: 'c', data: 'SJC' } }, headers)).status).toBe(200)
    expect(chat.sent).toEqual([])
  })
})

describe('webhook admin', () => {
  it("registers this Worker's /telegram/webhook by default", async () => {
    const { app, webhook } = setup()
    const res = await app.request('/telegram/set-webhook', { method: 'POST', headers: { authorization: `Bearer ${KEY}` } }, env)
    expect(res.status).toBe(200)
    expect(webhook.urls).toEqual(['http://localhost/telegram/webhook'])
    expect((await read(res)).data.url).toBe('http://localhost/telegram/webhook')
  })

  it('registers a given https URL and rejects others', async () => {
    const { post, webhook } = setup()
    expect((await post('/telegram/set-webhook', { url: 'https://gold.example.dev/telegram/webhook' })).status).toBe(200)
    expect(webhook.urls).toEqual(['https://gold.example.dev/telegram/webhook'])
    expect((await post('/telegram/set-webhook', { url: 'http://insecure.dev' })).status).toBe(422)
  })

  it('reports the webhook on file, and 503 when the bot is not configured', async () => {
    const { call, webhook } = setup()
    webhook.urls.push('https://x.dev/w')
    expect((await read(await call('/telegram/webhook-info'))).data.url).toBe('https://x.dev/w')

    const bare = createApp({ prices: [], notifiers: [] })
    const res = await bare.request('/telegram/webhook-info', { headers: { authorization: `Bearer ${KEY}` } }, env)
    expect(res.status).toBe(503)
  })
})

describe('docs', () => {
  it('are off (404) unless SWAGGER_ENABLED is "true"', async () => {
    expect((await setup().call('/docs', {}, {})).status).toBe(404)
  })

  it('serve the OpenAPI document when on, on localhost', async () => {
    const { app } = setup()
    const res = await app.request('http://localhost/docs-json', {}, { ...env, SWAGGER_ENABLED: 'true' } as unknown as Env)
    expect(res.status).toBe(200)
    const doc = await read(res)
    expect(Object.keys(doc.paths)).toEqual(
      expect.arrayContaining(['/prices', '/prices/{provider}', '/notify', '/telegram/webhook', '/telegram/set-webhook', '/telegram/webhook-info'])
    )
  })
})
