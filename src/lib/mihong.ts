import { httpRequest } from '../common/http/http-client.ts'
import { providerError } from './provider.ts'

/** The API Mi Hong's own site calls: the current domestic board, a bare array, no session needed. */
const MIHONG_API = 'https://api.mihong.com/v1/gold-prices?market=domestic'

/** One row of the board; prices are VND per chi. */
export type MiHongItem = {
  code?: string
  buyingPrice?: number
  sellingPrice?: number
  dateTime?: string
}

/** Mi Hong's current price list. */
export async function fetchMiHongItems(): Promise<MiHongItem[]> {
  try {
    const res = await httpRequest<unknown>(MIHONG_API, { headers: { accept: 'application/json' } })
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) return res.data as MiHongItem[]
  } catch {
    // fall through to the one provider error
  }
  throw providerError('mihong')
}
