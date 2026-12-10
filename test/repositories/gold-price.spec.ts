import { afterEach, describe, expect, it, vi } from 'vitest'
import { vietnamToday } from '../../src/common/gold/date.ts'
import { AppError } from '../../src/common/http/error-code.ts'
import { httpRequest } from '../../src/common/http/http-client.ts'
import { DojiGoldPriceRepository } from '../../src/repositories/doji-gold-price.repository.ts'
import { MiHongGoldPriceRepository } from '../../src/repositories/mihong-gold-price.repository.ts'
import { PnjGoldPriceRepository } from '../../src/repositories/pnj-gold-price.repository.ts'
import { SjcGoldPriceRepository } from '../../src/repositories/sjc-gold-price.repository.ts'
import { json, mockFetch } from '../helpers.ts'

afterEach(() => vi.unstubAllGlobals())

describe('MiHongGoldPriceRepository', () => {
  // The shape api.mihong.com answers: a bare array, prices per chi.
  const data = [
    { code: 'SJC', buyingPrice: 15_000_000, sellingPrice: 15_200_000, dateTime: '09/12/2026 08:00', sellChange: 0 },
    { code: '999', buyingPrice: 14_900_000, sellingPrice: 15_100_000, dateTime: '09/12/2026 08:00' },
    { code: '985', buyingPrice: 11_750_000, sellingPrice: 11_950_000 }
  ]

  it('reads the domestic board from api.mihong.com and maps SJC and ring gold per tael (x10)', async () => {
    const fetch = mockFetch({ 'api.mihong.com': () => json(data) })
    const prices = await new MiHongGoldPriceRepository().fetch()
    expect(prices).toEqual({
      provider: 'mihong',
      updatedAt: '09/12/2026 08:00',
      quotes: [
        { emoji: '🥇', label: 'SJC', buy: 150_000_000, sell: 152_000_000 },
        { emoji: '💍', label: 'Vang nhan', buy: 149_000_000, sell: 151_000_000 }
      ]
    })
    expect(String(fetch.mock.calls[0]![0])).toBe('https://api.mihong.com/v1/gold-prices?market=domestic')
    expect(new Headers(fetch.mock.calls[0]![1]!.headers).has('cookie')).toBe(false)
  })

  it.each([
    ['an empty list', () => json([])],
    ['an object instead of a list', () => json({ success: false, messages: ['Invalid'] })],
    ['an http error', () => json(data, 404)],
    ['not json', () => new Response('<html>')]
  ])('throws PROVIDER_ERROR on %s', async (_name, respond) => {
    mockFetch({ 'api.mihong.com': respond })
    const error = (await new MiHongGoldPriceRepository().fetch().catch((e) => e)) as AppError
    expect(error.code).toBe('PROVIDER_ERROR')
    expect(error.extra).toEqual({ provider: 'mihong' })
  })
})

// Trimmed from https://www.24h.com.vn/gia-vang-hom-nay-c425.html: today's then yesterday's buy and sell, thousand VND per tael.
const row = (key: string, name: string, buy: string, sell: string) => `<tr data-seach="${key}" onclick="active_gia_vang_theo_ma('${key}');" class=""> <td width="213px" class="colorGrey pdL10"> <h2>${name}</h2> </td>
<td width="136px" class="colorGrey"><span class="fixW">${buy}</span> <span class="colorGreen"></span> </td>
<td width="154px" class="colorGrey"> <span class="fixW">${sell}</span> <span class="colorGreen"></span> </td>
<td width="100px" class="colorBlur">131,000</td> <td class="colorBlur">135,000</td> </tr>`
const SJC_ROW = row('sjc', 'SJC', '132,500', '136,500')
const DOJI_ROW = row('doji_sg', 'DOJI SG', '132,400', '136,600')
const page = (rows: string) => `<html><table class="tabTit"><tr><td></td><td>Hôm nay (10/12/2026)</td><td>Hôm qua (09/12/2026)</td></tr></table>
<table class="gia-vang-search-data-table"><tbody>${rows}
<tr data-seach="doji_hn"><td><h2>DOJI HN</h2></td><td><span class="fixW">1</span></td><td><span class="fixW">2</span></td></tr>
</tbody></table></html>`

describe.each([
  {
    name: 'SjcGoldPriceRepository',
    make: () => new SjcGoldPriceRepository(),
    provider: 'sjc',
    key: 'sjc',
    own: SJC_ROW,
    other: DOJI_ROW,
    quote: { emoji: '🥇', label: 'SJC', buy: 132_500_000, sell: 136_500_000 }
  },
  {
    name: 'DojiGoldPriceRepository',
    make: () => new DojiGoldPriceRepository(),
    provider: 'doji',
    key: 'doji_sg',
    own: DOJI_ROW,
    other: SJC_ROW,
    quote: { emoji: '🥇', label: 'SJC (TP HCM)', buy: 132_400_000, sell: 136_600_000 }
  }
])('$name (24h.com.vn)', ({ make, provider, key, own, other, quote }) => {
  it("reads today's price of its own row (thousands of VND) and the page's date", async () => {
    const fetch = mockFetch({ '24h.com.vn': () => new Response(page(other + own)) })
    expect(await make().fetch()).toEqual({ provider, updatedAt: '10/12/2026', quotes: [quote] })
    expect(String(fetch.mock.calls[0]![0])).toBe('https://www.24h.com.vn/gia-vang-hom-nay-c425.html')
    expect(fetch.mock.calls[0]![1]!.method).toBe('GET')
  })

  it("falls back to today's date when the page shows none", async () => {
    mockFetch({ '24h.com.vn': () => new Response(page(own).replace('Hôm nay (10/12/2026)', 'Hôm nay')) })
    expect((await make().fetch()).updatedAt).toBe(vietnamToday())
  })

  it.each([
    ['a missing row', () => new Response(page(other))],
    ['a row without prices', () => new Response(page(`<tr data-seach="${key}"><td><h2>x</h2></td></tr>`))],
    ['a bot challenge', () => new Response('<title>Just a moment...</title>', { status: 403 })],
    ['an http error', () => new Response(page(own), { status: 500 })]
  ])('throws PROVIDER_ERROR on %s', async (_name, respond) => {
    mockFetch({ '24h.com.vn': respond })
    const error = (await make().fetch().catch((e) => e)) as AppError
    expect(error.code).toBe('PROVIDER_ERROR')
    expect(error.extra).toEqual({ provider })
  })
})

describe('httpRequest text mode', () => {
  it('returns the body as text without parsing it', async () => {
    mockFetch({ 'example.com': () => new Response('<html>ok</html>', { status: 201 }) })
    expect(await httpRequest('https://example.com/', { text: true })).toEqual({ status: 201, ok: true, data: '<html>ok</html>' })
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
