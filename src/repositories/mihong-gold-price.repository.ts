import type { GoldPrices, GoldQuote } from '../common/gold/types.ts'
import { fetchMiHongItems, type MiHongItem } from '../lib/mihong.ts'
import { GoldPriceRepository } from './gold-price.repository.ts'

/** Mi Hong quotes per chi; the board shows per tael (x10). */
const PER_TAEL = 10

export class MiHongGoldPriceRepository extends GoldPriceRepository {
  readonly provider = 'mihong' as const

  constructor(private readonly cookie?: string) {
    super()
  }

  async fetch(): Promise<GoldPrices> {
    const items = await fetchMiHongItems(this.cookie)
    const sjc = items.find((i) => i.code === 'SJC')
    return {
      provider: this.provider,
      updatedAt: sjc?.dateTime ?? null,
      quotes: [quote('🥇', 'SJC', sjc), quote('💍', 'Vang nhan', items.find((i) => i.code === '999'))]
    }
  }
}

function quote(emoji: string, label: string, item?: MiHongItem): GoldQuote {
  return {
    emoji,
    label,
    buy: item?.buyingPrice ? item.buyingPrice * PER_TAEL : null,
    sell: item?.sellingPrice ? item.sellingPrice * PER_TAEL : null
  }
}
