import { vietnamToday } from '../common/gold/date.ts'
import type { GoldPrices, GoldQuote } from '../common/gold/types.ts'
import { fetchSjcItems, type SjcItem } from '../lib/sjc.ts'
import { GoldPriceRepository } from './gold-price.repository.ts'

export class SjcGoldPriceRepository extends GoldPriceRepository {
  readonly provider = 'sjc' as const

  async fetch(): Promise<GoldPrices> {
    const today = vietnamToday()
    const items = await fetchSjcItems(today)
    return {
      provider: this.provider,
      updatedAt: today,
      quotes: [
        quote('🥇', 'SJC HCM', items.find((i) => i.BranchName === 'Hồ Chí Minh')),
        quote('🥈', 'SJC Mien Tay', items.find((i) => i.BranchName === 'Miền Tây'))
      ]
    }
  }
}

function quote(emoji: string, label: string, item?: SjcItem): GoldQuote {
  return { emoji, label, buy: item?.BuyValue || null, sell: item?.SellValue || null }
}
