import type { Provider } from '../common/gold/types.ts'

/** One saved price and the different value it had before its last change (null until it has changed once). */
export type SavedPrice = {
  buy: number | null
  sell: number | null
  buyPrev: number | null
  sellPrev: number | null
}

/** A provider's latest prices, by quote label. */
export type PriceRecord = {
  savedAt: string
  quotes: Record<string, SavedPrice>
}

/** Where the latest prices are kept between messages. */
export abstract class PriceHistoryRepository {
  abstract get(provider: Provider): Promise<PriceRecord | null>
  abstract put(provider: Provider, record: PriceRecord): Promise<void>
}

/** Workers KV: one key per provider, `latest:<provider>`, holding the record as JSON. */
export class KvPriceHistoryRepository extends PriceHistoryRepository {
  constructor(private readonly kv: KVNamespace) {
    super()
  }

  async get(provider: Provider): Promise<PriceRecord | null> {
    const raw = await this.kv.get(key(provider))
    if (!raw) return null
    try {
      const record = JSON.parse(raw) as PriceRecord
      return record && typeof record.quotes === 'object' && record.quotes !== null ? record : null
    } catch {
      return null
    }
  }

  async put(provider: Provider, record: PriceRecord): Promise<void> {
    await this.kv.put(key(provider), JSON.stringify(record))
  }
}

function key(provider: Provider): string {
  return `latest:${provider}`
}
