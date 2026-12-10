import { httpRequest } from '../common/http/http-client.ts'
import { providerError } from './provider.ts'

const MIHONG_API = 'https://mihong.vn/api/v1/gold/prices/current'

export type MiHongItem = {
  code?: string
  buyingPrice?: number
  sellingPrice?: number
  dateTime?: string
}

/** Mi Hong's current price list. `cookie` is an optional session cookie (a secret). */
export async function fetchMiHongItems(cookie?: string): Promise<MiHongItem[]> {
  try {
    const res = await httpRequest<{ success?: boolean; data?: MiHongItem[] }>(MIHONG_API, {
      headers: {
        accept: 'application/json',
        referer: 'https://mihong.vn/vi/gia-vang-trong-nuoc',
        'x-requested-with': 'XMLHttpRequest',
        ...(cookie ? { cookie } : {})
      }
    })
    if (res.ok && res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) return res.data.data
  } catch {
    // fall through to the one provider error
  }
  throw providerError('mihong')
}
