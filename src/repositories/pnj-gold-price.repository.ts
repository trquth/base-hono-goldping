import type { GoldPrices, GoldQuote } from '../common/gold/types.ts'
import { fetchPnjPrices, type PnjResponse } from '../lib/pnj.ts'
import { digitsToNumber } from '../lib/provider.ts'
import { GoldPriceRepository } from './gold-price.repository.ts'

const LOCATION = 'TPHCM'
/** PNJ quotes in thousands of VND. */
const THOUSAND = 1000
const UPDATED_AT = /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/

export class PnjGoldPriceRepository extends GoldPriceRepository {
  readonly provider = 'pnj' as const

  async fetch(): Promise<GoldPrices> {
    const data = await fetchPnjPrices()
    const types = data.locations?.find((l) => l.name === LOCATION)?.gold_type ?? []
    return {
      provider: this.provider,
      updatedAt: updatedAt(data),
      quotes: [quote('🥇', 'SJC', types), quote('🥈', 'PNJ', types)]
    }
  }
}

function updatedAt(data: PnjResponse): string | null {
  const m = UPDATED_AT.exec(data.updated_text ?? '')
  return m ? `${m[1]}/${m[2]}/${m[3]} : ${m[4]}:${m[5]}:${m[6]}` : null
}

function quote(emoji: string, label: string, types: { name?: string; gia_mua?: string; gia_ban?: string }[]): GoldQuote {
  const type = types.find((t) => t.name === label)
  const buy = digitsToNumber(type?.gia_mua)
  const sell = digitsToNumber(type?.gia_ban)
  return { emoji, label, buy: buy ? buy * THOUSAND : null, sell: sell ? sell * THOUSAND : null }
}
