import { httpRequest } from '../common/http/http-client.ts'
import { digitsToNumber, providerError } from './provider.ts'

/**
 * sjc.com.vn sits behind a Cloudflare bot challenge, so the SJC price is read from 24h.com.vn's gold page
 * (allowed by its robots.txt). Its table lists SJC in thousands of VND per tael.
 */
const SJC_PAGE = 'https://www.24h.com.vn/gia-vang-hom-nay-c425.html'

export type SjcPrice = {
  /** VND per tael. */
  buy: number
  sell: number
  /** `dd/mm/yyyy` of the page's "Hôm nay" column, `null` if it is not shown. */
  date: string | null
}

/** Reads today's SJC buy and sell from the 24h page; `null` when the row or its prices are missing. */
export function parseSjcRow(html: string): SjcPrice | null {
  const start = html.indexOf('data-seach="sjc"')
  if (start < 0) return null
  const end = html.indexOf('</tr>', start)
  const row = html.slice(start, end < 0 ? undefined : end)
  // The first two fixW spans are today's buy and sell; the plain cells after them are yesterday's.
  const [buy, sell] = [...row.matchAll(/class="fixW">([^<]*)</g)].map((m) => digitsToNumber(m[1]))
  if (!buy || !sell) return null
  const date = /Hôm nay \((\d{2}\/\d{2}\/\d{4})\)/.exec(html)?.[1] ?? null
  return { buy: buy * 1000, sell: sell * 1000, date }
}

/** Today's SJC price. */
export async function fetchSjcPrice(): Promise<SjcPrice> {
  try {
    const res = await httpRequest(SJC_PAGE, { text: true, headers: { accept: 'text/html' } })
    const price = res.ok ? parseSjcRow(res.data) : null
    if (price) return price
  } catch {
    // fall through to the one provider error
  }
  throw providerError('sjc')
}
