/** The gold price sources. */
export const PROVIDERS = ['mihong', 'sjc', 'doji', 'pnj'] as const
export type Provider = (typeof PROVIDERS)[number]

export const PROVIDER_LABEL: Record<Provider, string> = { mihong: 'Mi Hong', sjc: 'SJC', doji: 'DOJI', pnj: 'PNJ' }

/** Where Telegram messages go: the private `chat`, or the public `group`. Both ids are fixed by the server. */
export const TARGETS = ['chat', 'group'] as const
export type Target = (typeof TARGETS)[number]

/** One line of a price board. Prices are VND per tael (luong); `null` when the source has none. */
export type GoldQuote = {
  label: string
  emoji: string
  buy: number | null
  sell: number | null
  /** VND since the price last changed (see price-change.service.ts); absent or null when there is none. */
  buyChange?: number | null
  sellChange?: number | null
}

export type GoldPrices = {
  provider: Provider
  /** The source's own "updated at" text, shown in the message title. */
  updatedAt: string | null
  quotes: GoldQuote[]
}
