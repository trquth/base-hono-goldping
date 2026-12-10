import { ErrorCode, err } from '../common/http/error-code.ts'
import { PROVIDER_LABEL, type Provider } from '../common/gold/types.ts'

/** The one failure of a price source: it did not answer, or not with the shape we need. */
export function providerError(provider: Provider) {
  return err(502, ErrorCode.PROVIDER_ERROR, `Could not get the ${PROVIDER_LABEL[provider]} gold price.`, { provider })
}

/** Digits only, to a number: `"85.500"` and `"85,500"` both give 85500. `null` when there are none. */
export function digitsToNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const digits = value.replace(/\D/g, '')
  return digits ? Number(digits) : null
}
