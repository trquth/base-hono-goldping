import type { GoldPrices, Provider } from '../common/gold/types.ts'

/** Where gold prices come from. Services depend on this abstract class only. */
export abstract class GoldPriceRepository {
  abstract readonly provider: Provider

  /** The current board. Throws a 502 PROVIDER_ERROR when the source does not answer with usable data. */
  abstract fetch(): Promise<GoldPrices>
}
