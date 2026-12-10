import { PROVIDER_LABEL, PROVIDERS, type GoldPrices, type Provider, type Target } from '../common/gold/types.ts'
import { escapeHtml } from '../lib/telegram.ts'
import type { Button } from '../repositories/notification.repository.ts'

/**
 * A VND price in millions, Vietnamese style: decimal comma, at most 2 decimals, thousands dot, then " tr"
 * (134 800 000 → "134,8 tr"). Built by hand so it does not depend on the runtime's locale data. Missing → "—".
 */
export function formatPrice(value: number | null): string {
  if (!value) return '—'
  const hundredths = Math.round(value / 10_000)
  const whole = Math.floor(hundredths / 100)
  const decimals = String(hundredths % 100).padStart(2, '0').replace(/0+$/, '')
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${grouped}${decimals ? `,${decimals}` : ''} tr`
}

/** Each provider's emoji, shown on its menu button. */
export const PROVIDER_EMOJI: Record<Provider, string> = { mihong: '🏆', sjc: '🏅', doji: '💎', pnj: '🎖️' }

/**
 * The Telegram HTML for one board, as a quote block: its number in the message (1, 2, 3), the provider's name and
 * the update time on the same line, then per quote its name and "Mua … · Bán …" in millions.
 */
export function formatGoldMessage(prices: GoldPrices, position = 1): string {
  const title = `<b>${position}. GIÁ VÀNG ${escapeHtml(PROVIDER_LABEL[prices.provider].toUpperCase())}</b>`
  const time = prices.updatedAt ? ` · ${escapeHtml(prices.updatedAt)}` : ''
  const lines = prices.quotes.map(
    (q) =>
      `${q.emoji} <b>${escapeHtml(q.label)}</b>\n<i>Mua</i> <b>${formatPrice(q.buy)}</b> · <i>Bán</i> <b>${formatPrice(q.sell)}</b>`
  )
  return `<blockquote>${title}${time}\n${lines.join('\n')}</blockquote>`
}

const CODE: Record<Provider, string> = { mihong: 'MIHONG', sjc: 'SJC', doji: 'DOJI', pnj: 'PNJ' }
const GROUP_SUFFIX = '_GROUP'

/** The `callback_data` of a provider button: `MIHONG`, `SJC`, `DOJI`, `PNJ`, with `_GROUP` for the group. */
export function callbackData(provider: Provider, target: Target): string {
  return CODE[provider] + (target === 'group' ? GROUP_SUFFIX : '')
}

/** The provider and destination a `callback_data` stands for; `null` for anything else. */
export function parseCallbackData(data: string): { provider: Provider; target: Target } | null {
  const target: Target = data.endsWith(GROUP_SUFFIX) ? 'group' : 'chat'
  const code = target === 'group' ? data.slice(0, -GROUP_SUFFIX.length) : data
  const provider = PROVIDERS.find((p) => CODE[p] === code)
  return provider ? { provider, target } : null
}

/** One button per provider. */
export function menuButtons(target: Target): Button[] {
  return PROVIDERS.map((p) => ({ text: `${PROVIDER_EMOJI[p]} ${PROVIDER_LABEL[p]}`, data: callbackData(p, target) }))
}
