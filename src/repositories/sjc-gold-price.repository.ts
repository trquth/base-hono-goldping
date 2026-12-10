import { vietnamToday } from '../common/gold/date.ts'
import type { GoldPrices } from '../common/gold/types.ts'
import { fetch24hPrice } from '../lib/gia-vang-24h.ts'
import { GoldPriceRepository } from './gold-price.repository.ts'

/** SJC bar price, read from 24h.com.vn (one national quote; sjc.com.vn blocks automated requests). */
export class SjcGoldPriceRepository extends GoldPriceRepository {
  readonly provider = 'sjc' as const

  async fetch(): Promise<GoldPrices> {
    const { buy, sell, date } = await fetch24hPrice('sjc', this.provider)
    return {
      provider: this.provider,
      updatedAt: date ?? vietnamToday(),
      quotes: [{ emoji: '🥇', label: 'SJC', buy, sell }]
    }
  }
}
