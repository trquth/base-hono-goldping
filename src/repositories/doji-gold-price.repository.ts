import { vietnamToday } from '../common/gold/date.ts'
import type { GoldPrices } from '../common/gold/types.ts'
import { fetch24hPrice } from '../lib/gia-vang-24h.ts'
import { GoldPriceRepository } from './gold-price.repository.ts'

/** DOJI's SJC bar price in TP HCM: the "DOJI SG" row of 24h.com.vn's gold page. */
export class DojiGoldPriceRepository extends GoldPriceRepository {
  readonly provider = 'doji' as const

  async fetch(): Promise<GoldPrices> {
    const { buy, sell, date } = await fetch24hPrice('doji_sg', this.provider)
    return {
      provider: this.provider,
      updatedAt: date ?? vietnamToday(),
      quotes: [{ emoji: '🥇', label: 'SJC (TP HCM)', buy, sell }]
    }
  }
}
