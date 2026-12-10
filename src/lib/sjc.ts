import { httpRequest } from '../common/http/http-client.ts'
import { providerError } from './provider.ts'

const SJC_API = 'https://sjc.com.vn/GoldPrice/Services/PriceService.ashx'

export type SjcItem = {
  BranchName?: string
  BuyValue?: number
  SellValue?: number
}

/** SJC's price list for the day `toDate` (`dd/mm/yyyy`). */
export async function fetchSjcItems(toDate: string): Promise<SjcItem[]> {
  try {
    const res = await httpRequest<{ success?: boolean; data?: SjcItem[] }>(SJC_API, {
      method: 'POST',
      headers: { accept: 'application/json' },
      form: { method: 'GetSJCGoldPriceByDate', toDate }
    })
    if (res.ok && res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) return res.data.data
  } catch {
    // fall through to the one provider error
  }
  throw providerError('sjc')
}
