import { PROVIDER_LABEL, PROVIDERS, type GoldPrices, type Provider, type Target } from '../common/gold/types.ts'
import { escapeHtml } from '../lib/telegram.ts'
import type { Button } from '../repositories/notification.repository.ts'

function formatPrice(value: number | null): string {
  return value ? value.toLocaleString('en-US') : '_'
}

/** The Telegram HTML message for one board: a quote block with the title, then buy and sell per line. */
export function formatGoldMessage(prices: GoldPrices): string {
  const date = prices.updatedAt ? ` (${escapeHtml(prices.updatedAt)})` : ''
  const title = `🎉 GIA VANG ${escapeHtml(PROVIDER_LABEL[prices.provider].toUpperCase())}${date}`
  const lines = prices.quotes.map(
    (q) =>
      `${q.emoji} <b>${escapeHtml(q.label)}</b>\n<i>Mua vao</i>: <b>${formatPrice(q.buy)}</b>    <i>Ban ra</i>: <b>${formatPrice(q.sell)}</b>`
  )
  return `<blockquote><b>${title}</b>\n\n${lines.join('\n')}</blockquote>`
}

const BUTTON_LABEL: Record<Provider, string> = { mihong: '🏆 Mi Hong', sjc: '🏅 SJC', pnj: '🎖️ PNJ', doji: '💎 DOJI' }
const CODE: Record<Provider, string> = { mihong: 'MIHONG', sjc: 'SJC', pnj: 'PNJ', doji: 'DOJI' }
const GROUP_SUFFIX = '_GROUP'

/** The `callback_data` of a provider button: `MIHONG`, `SJC`, `PNJ`, `DOJI`, with `_GROUP` for the group. */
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

export const MENU_TEXT: Record<Target, string> = {
  chat: 'Xem gia <b>VANG</b> hom nay tai',
  group: 'Xem gia <b>VANG</b> hom nay tai:'
}

/** One button per provider. */
export function menuButtons(target: Target): Button[] {
  return PROVIDERS.map((p) => ({ text: BUTTON_LABEL[p], data: callbackData(p, target) }))
}
