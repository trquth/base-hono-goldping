import { httpRequest } from '../common/http/http-client.ts'
import { providerError } from './provider.ts'

const PNJ_API = 'https://edge-api.pnj.io/ecom-frontend/v3/get-gold-price'

export type PnjResponse = {
  updated_text?: string
  locations?: { name?: string; gold_type?: { name?: string; gia_mua?: string; gia_ban?: string }[] }[]
}

export async function fetchPnjPrices(): Promise<PnjResponse> {
  try {
    const res = await httpRequest<PnjResponse>(PNJ_API, {
      headers: {
        accept: 'application/json, text/plain, */*',
        origin: 'https://www.giavang.pnj.com.vn',
        referer: 'https://www.giavang.pnj.com.vn/',
        'user-agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
      }
    })
    if (res.ok && Array.isArray(res.data?.locations) && res.data.locations.length > 0) return res.data
  } catch {
    // fall through to the one provider error
  }
  throw providerError('pnj')
}
