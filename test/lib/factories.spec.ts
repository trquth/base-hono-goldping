import { describe, expect, it } from 'vitest'
import { KvPriceHistoryRepository } from '../../src/repositories/price-history.repository.ts'
import { createGoldPrices, createNotifiers, createPriceHistory, createWebhook, isSet } from '../../src/common/gold/factories.ts'

describe('isSet', () => {
  it.each([undefined, '', '  ', 'disabled', 'DISABLED'])('treats %j as off', (v) => expect(isSet(v)).toBe(false))
  it('treats a value as on', () => expect(isSet('@GoldPriceDailyGroup')).toBe(true))
})

describe('createNotifiers', () => {
  const base = { TELEGRAM_BOT_TOKEN: '1:t', TELEGRAM_CHAT_ID: '10', TELEGRAM_GROUP_ID: '@group', NOTIFY_API_KEY: 'buzz-key' }

  it('builds the chat and the group', () => {
    expect(createNotifiers(base).map((n) => n.target)).toEqual(['chat', 'group'])
  })

  it('leaves out a destination set to disabled, and everything without a bot token', () => {
    expect(createNotifiers({ ...base, TELEGRAM_GROUP_ID: 'disabled' }).map((n) => n.target)).toEqual(['chat'])
    expect(createNotifiers({ ...base, TELEGRAM_BOT_TOKEN: '' })).toEqual([])
  })

  it('builds nothing without the buzz key, since every message goes through buzz', () => {
    expect(createNotifiers({ ...base, NOTIFY_API_KEY: 'disabled' })).toEqual([])
    expect(createNotifiers({ ...base, NOTIFY_API_KEY: '' })).toEqual([])
  })
})

describe('createPriceHistory', () => {
  it('uses the KV namespace PRICES when it is bound, and nothing otherwise', () => {
    expect(createPriceHistory({ PRICES: {} as KVNamespace })).toBeInstanceOf(KvPriceHistoryRepository)
    expect(createPriceHistory({})).toBeUndefined()
  })
})

describe('createWebhook / createGoldPrices', () => {
  it('needs both the bot token and the webhook secret', () => {
    expect(createWebhook({ TELEGRAM_BOT_TOKEN: '1:t' })).toBeUndefined()
    expect(createWebhook({ TELEGRAM_BOT_TOKEN: '1:t', TELEGRAM_WEBHOOK_SECRET: 's' })).toBeDefined()
  })

  it('builds the three providers', () => {
    expect(createGoldPrices().map((p) => p.provider)).toEqual(['mihong', 'sjc', 'doji', 'pnj'])
  })
})
