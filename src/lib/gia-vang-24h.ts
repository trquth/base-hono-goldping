import type { Provider } from '../common/gold/types.ts'
import { httpRequest } from '../common/http/http-client.ts'
import { digitsToNumber, providerError } from './provider.ts'

/**
 * 24h.com.vn's gold page (allowed by its robots.txt). Its table has one row per brand, keyed by `data-seach`
 * (`sjc`, `doji_sg` = DOJI TP HCM, ...), in thousands of VND per tael. sjc.com.vn sits behind a Cloudflare bot
 * challenge, so SJC is read here too.
 */
export const GIA_VANG_24H_PAGE = 'https://www.24h.com.vn/gia-vang-hom-nay-c425.html'

export type Price24h = {
  /** VND per tael. */
  buy: number
  sell: number
  /** `dd/mm/yyyy` of the page's "Hôm nay" column, `null` if it is not shown. */
  date: string | null
}

/** Reads today's buy and sell of the row `data-seach="<rowKey>"`; `null` when the row or its prices are missing. */
export function parse24hRow(html: string, rowKey: string): Price24h | null {
  const start = html.indexOf(`data-seach="${rowKey}"`)
  if (start < 0) return null
  const end = html.indexOf('</tr>', start)
  const row = html.slice(start, end < 0 ? undefined : end)
  // The first two fixW spans are today's buy and sell; the plain cells after them are yesterday's.
  const [buy, sell] = [...row.matchAll(/class="fixW">([^<]*)</g)].map((m) => digitsToNumber(m[1]))
  if (!buy || !sell) return null
  const date = /Hôm nay \((\d{2}\/\d{2}\/\d{4})\)/.exec(html)?.[1] ?? null
  return { buy: buy * 1000, sell: sell * 1000, date }
}

/** Today's price of one row of the page; any failure is `providerError(provider)`. */
export async function fetch24hPrice(rowKey: string, provider: Provider): Promise<Price24h> {
  try {
    const res = await httpRequest(GIA_VANG_24H_PAGE, { text: true, headers: { accept: 'text/html' } })
    const price = res.ok ? parse24hRow(res.data, rowKey) : null
    if (price) return price
  } catch {
    // fall through to the one provider error
  }
  throw providerError(provider)
}
