import { vi } from 'vitest'
import type { GoldPrices, Provider } from '../src/common/gold/types.ts'

/** Replaces `fetch`; `routes` maps a URL substring to its response. Unmatched URLs fail the test. */
export function mockFetch(routes: Record<string, (init: RequestInit) => Response>) {
  const fn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const key = Object.keys(routes).find((k) => u.includes(k))
    if (!key) throw new Error(`unexpected fetch: ${u}`)
    return routes[key]!(init ?? {})
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

export const board = (provider: Provider, over: Partial<GoldPrices> = {}): GoldPrices => ({
  provider,
  updatedAt: '09/12/2026',
  quotes: [
    { label: 'SJC', emoji: '🥇', buy: 150_000_000, sell: 152_000_000 },
    { label: 'Vàng nhẫn', emoji: '💍', buy: null, sell: null }
  ],
  ...over
})

/** The parsed JSON body of a response; tests assert on its shape. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const read = (res: Response): Promise<any> => res.json()
