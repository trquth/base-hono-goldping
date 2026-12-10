import { afterEach, describe, expect, it, vi } from 'vitest'
import { vietnamToday } from '../../src/common/gold/date.ts'
import { AppError } from '../../src/common/http/error-code.ts'
import { MiHongGoldPriceRepository } from '../../src/repositories/mihong-gold-price.repository.ts'
import { PnjGoldPriceRepository } from '../../src/repositories/pnj-gold-price.repository.ts'
import { SjcGoldPriceRepository } from '../../src/repositories/sjc-gold-price.repository.ts'
import { json, mockFetch } from '../helpers.ts'

afterEach(() => vi.unstubAllGlobals())

describe('MiHongGoldPriceRepository', () => {
  const data = [
    { code: 'SJC', buyingPrice: 15_000_000, sellingPrice: 15_200_000, dateTime: '09/12/2026 08:00' },
    { code: '999', buyingPrice: 14_900_000, sellingPrice: 15_100_000 }
  ]

  it('maps SJC and ring gold per tael (x10) and sends the cookie only when set', async () => {
    const fetch = mockFetch({ 'mihong.vn': () => json({ success: true, data }) })
    const prices = await new MiHongGoldPriceRepository('laravel_session=abc').fetch()
    expect(prices).toEqual({
      provider: 'mihong',
      updatedAt: '09/12/2026 08:00',
      quotes: [
        { emoji: '🥇', label: 'SJC', buy: 150_000_000, sell: 152_000_000 },
        { emoji: '💍', label: 'Vang nhan', buy: 149_000_000, sell: 151_000_000 }
      ]
    })
    expect(new Headers(fetch.mock.calls[0]![1]!.headers).get('cookie')).toBe('laravel_session=abc')

    await new MiHongGoldPriceRepository().fetch()
    expect(new Headers(fetch.mock.calls[1]![1]!.headers).has('cookie')).toBe(false)
  })

  it.each([
    ['success false', () => json({ success: false })],
    ['http error', () => json({ success: true, data }, 500)],
    ['not json', () => new Response('<html>')]
  ])('throws PROVIDER_ERROR on %s', async (_name, respond) => {
    mockFetch({ 'mihong.vn': respond })
    const error = (await new MiHongGoldPriceRepository().fetch().catch((e) => e)) as AppError
    expect(error.code).toBe('PROVIDER_ERROR')
    expect(error.extra).toEqual({ provider: 'mihong' })
  })
})

describe('SjcGoldPriceRepository', () => {
  it("posts today's date as a form and maps the HCM and Mien Tay branches", async () => {
    const fetch = mockFetch({
      'sjc.com.vn': () =>
        json({
          success: true,
          data: [
            { BranchName: 'Hồ Chí Minh', BuyValue: 150_000_000, SellValue: 152_000_000 },
            { BranchName: 'Miền Tây', BuyValue: 149_900_000, SellValue: 152_100_000 }
          ]
        })
    })
    const prices = await new SjcGoldPriceRepository().fetch()
    const init = fetch.mock.calls[0]![1]!
    expect(init.method).toBe('POST')
    expect(String(init.body)).toBe(new URLSearchParams({ method: 'GetSJCGoldPriceByDate', toDate: vietnamToday() }).toString())
    expect(prices.quotes).toEqual([
      { emoji: '🥇', label: 'SJC HCM', buy: 150_000_000, sell: 152_000_000 },
      { emoji: '🥈', label: 'SJC Mien Tay', buy: 149_900_000, sell: 152_100_000 }
    ])
  })

  it('leaves a missing branch as null prices instead of failing', async () => {
    mockFetch({ 'sjc.com.vn': () => json({ success: true, data: [{ BranchName: 'Hồ Chí Minh', BuyValue: 1, SellValue: 2 }] }) })
    const prices = await new SjcGoldPriceRepository().fetch()
    expect(prices.quotes[1]).toMatchObject({ label: 'SJC Mien Tay', buy: null, sell: null })
  })
})

describe('PnjGoldPriceRepository', () => {
  const body = {
    updated_text: 'Cap nhat 09/12/2026 08:30:15 (GMT+7)',
    locations: [
      { name: 'Ha Noi', gold_type: [{ name: 'SJC', gia_mua: '1', gia_ban: '1' }] },
      {
        name: 'TPHCM',
        gold_type: [
          { name: 'SJC', gia_mua: '150.000', gia_ban: '152.000' },
          { name: 'PNJ', gia_mua: '149.500', gia_ban: '151.500' }
        ]
      }
    ]
  }

  it('maps the TPHCM board (thousands of VND) and the update time', async () => {
    mockFetch({ 'pnj.io': () => json(body) })
    expect(await new PnjGoldPriceRepository().fetch()).toEqual({
      provider: 'pnj',
      updatedAt: '09/12/2026 : 08:30:15',
      quotes: [
        { emoji: '🥇', label: 'SJC', buy: 150_000_000, sell: 152_000_000 },
        { emoji: '🥈', label: 'PNJ', buy: 149_500_000, sell: 151_500_000 }
      ]
    })
  })

  it('throws PROVIDER_ERROR when the response has no locations', async () => {
    mockFetch({ 'pnj.io': () => json({}) })
    const error = (await new PnjGoldPriceRepository().fetch().catch((e) => e)) as AppError
    expect(error.code).toBe('PROVIDER_ERROR')
  })
})

describe('vietnamToday', () => {
  it('uses Vietnam time, which is a day ahead of UTC late in the evening', () => {
    expect(vietnamToday(new Date('2026-12-09T20:00:00Z'))).toBe('10/12/2026')
    expect(vietnamToday(new Date('2026-12-09T01:00:00Z'))).toBe('09/12/2026')
  })
})
