import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, err, AppError } from '../../src/common/http/error-code.ts'
import { InMemoryGoldPriceRepository, InMemoryNotificationRepository, InMemoryPriceHistoryRepository } from '../../src/common/testing/fakes.ts'
import { callbackData, formatChange, formatGoldMessage, formatPrice, menuButtons, parseCallbackData } from '../../src/services/gold-message.service.ts'
import { broadcast } from '../../src/services/gold-price.service.ts'
import { runDailyBroadcast } from '../../src/services/scheduled.service.ts'
import { handleTelegramUpdate } from '../../src/services/telegram-update.service.ts'
import { board } from '../helpers.ts'

const providerFailure = () => err(502, ErrorCode.PROVIDER_ERROR, 'x')

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => vi.restoreAllMocks())

describe('formatGoldMessage', () => {
  it('writes a quote block with the numbered title, the time and prices in millions, "—" for a missing one', () => {
    expect(formatGoldMessage(board('mihong'))).toBe(
      '<blockquote>🎉 <b>1. GIÁ VÀNG MI HONG</b> · 09/12/2026\n' +
        '🥇 <b>SJC</b>\n<i>Mua</i> <b>150 tr</b> · <i>Bán</i> <b>152 tr</b>\n' +
        '💍 <b>Vàng nhẫn</b>\n<i>Mua</i> <b>—</b> · <i>Bán</i> <b>—</b></blockquote>'
    )
  })

  it.each([
    [134_800_000, '134,8 tr'],
    [136_350_000, '136,35 tr'],
    [150_000_000, '150 tr'],
    [1_234_500_000, '1.234,5 tr'],
    [999_999, '1 tr'],
    [132_456_789, '132,46 tr'],
    [null, '—']
  ])('formatPrice(%j) is %j', (value, text) => expect(formatPrice(value)).toBe(text))

  it('gives each button its provider emoji', () => {
    expect(menuButtons('chat').map((b) => b.text)).toEqual(['🏆 Mi Hong', '🏅 SJC', '💎 DOJI', '🎖️ PNJ'])
  })

  it('escapes values from the source and drops the date when there is none', () => {
    const msg = formatGoldMessage(
      board('pnj', { updatedAt: null, quotes: [{ label: '<b>&', emoji: '🥇', buy: 1, sell: 2 }] })
    )
    expect(msg).toContain('<b>1. GIÁ VÀNG PNJ</b>\n🥇')
    expect(msg.split('\n')[0]).not.toContain(' · ')
    expect(msg).toContain('&lt;b&gt;&amp;')
  })
})

describe('callback data', () => {
  it.each([
    ['mihong', 'chat', 'MIHONG'],
    ['sjc', 'group', 'SJC_GROUP'],
    ['pnj', 'chat', 'PNJ'],
    ['doji', 'group', 'DOJI_GROUP']
  ] as const)('round-trips %s for %s', (provider, target, data) => {
    expect(callbackData(provider, target)).toBe(data)
    expect(parseCallbackData(data)).toEqual({ provider, target })
  })

  it.each(['', 'GOLD', '_GROUP', 'sjc'])('rejects %j', (data) => expect(parseCallbackData(data)).toBeNull())
})

describe('price changes in the message', () => {
  it.each([
    [500_000, ' (+0,5)'],
    [-200_000, ' (−0,2)'],
    [1_250_000, ' (+1,25)'],
    [3_000, ' (+0,01)'],
    [-3_000, ' (−0,01)'],
    [0, ''],
    [null, ''],
    [undefined, '']
  ])('formatChange(%j) is %j', (delta, text) => expect(formatChange(delta)).toBe(text))

  it('puts each change right after its price, and nothing when there is none', () => {
    const msg = formatGoldMessage(
      board('sjc', { quotes: [{ label: 'SJC', emoji: '🥇', buy: 134_800_000, sell: 136_300_000, buyChange: 500_000, sellChange: -200_000 }] })
    )
    expect(msg).toContain('<i>Mua</i> <b>134,8 tr</b> (+0,5) · <i>Bán</i> <b>136,3 tr</b> (−0,2)')
    expect(formatGoldMessage(board('sjc'))).toContain('<i>Mua</i> <b>150 tr</b> · <i>Bán</i> <b>152 tr</b>')
  })
})

describe('broadcast with saved prices', () => {
  const sjc = (buy: number) => new InMemoryGoldPriceRepository('sjc', board('sjc', { quotes: [{ label: 'SJC', emoji: '🥇', buy, sell: 152_000_000 }] }))

  it('writes only the providers whose prices moved', async () => {
    const history = new InMemoryPriceHistoryRepository()
    const old = (buy: number) => ({ savedAt: '2026-12-10T00:00:00.000Z', quotes: { SJC: { buy, sell: 152_000_000, buyPrev: null, sellPrev: null } } })
    history.records.set('sjc', old(149_500_000))
    history.records.set('doji', old(150_000_000))
    const doji = new InMemoryGoldPriceRepository('doji', board('doji', { quotes: [{ label: 'SJC', emoji: '🥇', buy: 150_000_000, sell: 152_000_000 }] }))
    const chat = new InMemoryNotificationRepository('chat')
    await broadcast([sjc(150_000_000), doji], chat, history)
    expect(history.writes).toBe(1)
    expect(history.records.get('sjc')!.quotes.SJC).toMatchObject({ buy: 150_000_000, buyPrev: 149_500_000 })
    expect(history.records.get('sjc')!.savedAt).not.toBe('2026-12-10T00:00:00.000Z')
    expect(history.records.get('doji')).toEqual(old(150_000_000))
  })

  it('saves the prices, then shows how they moved on the next broadcast', async () => {
    const history = new InMemoryPriceHistoryRepository()
    const chat = new InMemoryNotificationRepository('chat')
    await broadcast([sjc(149_500_000)], chat, history)
    expect(chat.sent[0]).not.toContain('(+')
    expect(history.records.get('sjc')!.quotes.SJC!.buy).toBe(149_500_000)
    await broadcast([sjc(150_000_000)], chat, history)
    expect(chat.sent[1]).toContain('<i>Mua</i> <b>150 tr</b> (+0,5) · <i>Bán</i> <b>152 tr</b>')
    expect(history.writes).toBe(2)
    await broadcast([sjc(150_000_000)], chat, history)
    expect(chat.sent[2]).toContain('<b>150 tr</b> (+0,5)')
    expect(history.writes).toBe(2)
  })

  it('still sends, without changes, when the saved prices cannot be read', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    const results = await broadcast([sjc(150_000_000)], chat, new InMemoryPriceHistoryRepository(new Error('kv down')))
    expect(results).toEqual({ sjc: 'sent' })
    expect(chat.sent).toHaveLength(1)
    expect(chat.sent[0]).not.toContain('(+')
  })

  it('a button press saves too', async () => {
    const history = new InMemoryPriceHistoryRepository()
    const chat = new InMemoryNotificationRepository('chat')
    await handleTelegramUpdate({ callback_query: { id: 'p', data: 'SJC' } }, [sjc(150_000_000)], [chat], history)
    expect(history.records.has('sjc')).toBe(true)
  })
})

describe('broadcast', () => {
  it('sends one message with every board and one button per provider', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    const results = await broadcast([new InMemoryGoldPriceRepository('mihong', board('mihong')), new InMemoryGoldPriceRepository('sjc', board('sjc'))], chat)
    expect(results).toEqual({ mihong: 'sent', sjc: 'sent' })
    expect(chat.sent).toHaveLength(1)
    expect(chat.sent[0]).toContain('GIÁ VÀNG MI HONG')
    expect(chat.sent[0]).toContain('GIÁ VÀNG SJC')
    expect(chat.sent[0]).toMatch(/^<blockquote>🎉 <b>1\. /)
    expect(chat.sent[0]).toContain('</blockquote>\n\n<blockquote>🎉 <b>2. ')
    for (const block of chat.sent[0]!.split('\n\n')) expect(block).toMatch(/^<blockquote>🎉 <b>\d\. GIÁ VÀNG /)
    expect(chat.sent[0]).toContain('<b>1. GIÁ VÀNG MI HONG</b>')
    expect(chat.sent[0]).toContain('<b>2. GIÁ VÀNG SJC</b>')
    expect(chat.sent[0]!.indexOf('MI HONG')).toBeLessThan(chat.sent[0]!.indexOf('GIÁ VÀNG SJC'))
    expect(chat.sent[0]).not.toContain('Xem gia')
    expect(chat.sentWith[0]!.buttons!.map((b) => b.data)).toEqual(['MIHONG', 'SJC', 'DOJI', 'PNJ'])
  })

  it('a failing provider does not block the others and is marked failed', async () => {
    const group = new InMemoryNotificationRepository('group')
    const results = await broadcast(
      [new InMemoryGoldPriceRepository('mihong', providerFailure()), new InMemoryGoldPriceRepository('sjc', board('sjc'))],
      group
    )
    expect(results).toEqual({ mihong: 'failed', sjc: 'sent' })
    expect(group.sent).toHaveLength(1)
    expect(group.sent[0]).toContain('GIÁ VÀNG SJC')
    expect(group.sent[0]).not.toContain('MI HONG')
    expect(group.sentWith[0]!.buttons!.map((b) => b.data)).toContain('SJC_GROUP')
  })

  it('throws PROVIDER_ERROR and sends nothing when every provider fails', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    const error = (await broadcast([new InMemoryGoldPriceRepository('pnj', providerFailure())], chat).catch((e) => e)) as AppError
    expect(error.code).toBe('PROVIDER_ERROR')
    expect(chat.sent).toEqual([])
  })

  it('rethrows a Telegram failure instead of hiding it', async () => {
    const chat = new InMemoryNotificationRepository('chat', err(502, ErrorCode.TELEGRAM_ERROR, 'x'))
    const error = (await broadcast([new InMemoryGoldPriceRepository('sjc', board('sjc'))], chat).catch((e) => e)) as AppError
    expect(error.code).toBe('TELEGRAM_ERROR')
  })
})

describe('handleTelegramUpdate', () => {
  const sources = [new InMemoryGoldPriceRepository('sjc', board('sjc')), new InMemoryGoldPriceRepository('pnj', providerFailure())]

  it('answers the button, sends that board with the menu buttons to the button\'s own destination, as one message', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    const group = new InMemoryNotificationRepository('group')
    await handleTelegramUpdate({ callback_query: { id: 'cb1', data: 'SJC_GROUP' } }, sources, [chat, group])
    expect(group.acknowledged).toEqual(['cb1'])
    expect(group.sent).toHaveLength(1)
    expect(group.sent[0]).toContain('GIÁ VÀNG SJC')
    expect(group.sentWith[0]!.buttons!.map((b) => b.data)).toEqual(['MIHONG_GROUP', 'SJC_GROUP', 'DOJI_GROUP', 'PNJ_GROUP'])
    expect(chat.sent).toEqual([])
  })

  it('never throws when the provider fails', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    await expect(handleTelegramUpdate({ callback_query: { id: 'cb2', data: 'PNJ' } }, sources, [chat])).resolves.toBeUndefined()
    expect(chat.acknowledged).toEqual(['cb2'])
    expect(chat.sent).toEqual([])
  })

  it.each([{}, { callback_query: { id: 'x' } }, { callback_query: { id: 'x', data: 'NOPE' } }])('ignores %j', async (update) => {
    const chat = new InMemoryNotificationRepository('chat')
    await handleTelegramUpdate(update, sources, [chat])
    expect(chat.acknowledged).toEqual([])
    expect(chat.sent).toEqual([])
  })

  it('ignores a button for a destination that is not configured', async () => {
    const chat = new InMemoryNotificationRepository('chat')
    await handleTelegramUpdate({ callback_query: { id: 'g', data: 'SJC_GROUP' } }, sources, [chat])
    expect(chat.acknowledged).toEqual([])
  })
})

describe('runDailyBroadcast', () => {
  it('broadcasts to every destination and never throws, even if one fails', async () => {
    const chat = new InMemoryNotificationRepository('chat', err(502, ErrorCode.TELEGRAM_ERROR, 'x'))
    const group = new InMemoryNotificationRepository('group')
    await expect(runDailyBroadcast([new InMemoryGoldPriceRepository('sjc', board('sjc'))], [chat, group])).resolves.toBeUndefined()
    expect(group.sent).toHaveLength(1)
  })
})
