import { z } from '@hono/zod-openapi'
import { PROVIDERS, TARGETS } from '../common/gold/types.ts'

export const providerSchema = z.enum(PROVIDERS, 'Must be mihong, sjc, doji or pnj.')

export const goldQuoteSchema = z.object({
  label: z.string().openapi({ example: 'SJC' }),
  emoji: z.string().openapi({ example: '🥇' }),
  buy: z.number().nullable().openapi({ example: 150000000 }),
  sell: z.number().nullable().openapi({ example: 152000000 }),
  buyChange: z.number().nullable().optional().openapi({ example: 500000, description: 'VND since the buy price last changed; null when unknown' }),
  sellChange: z.number().nullable().optional().openapi({ example: -200000, description: 'VND since the sell price last changed; null when unknown' })
})

export const goldPricesSchema = z.object({
  provider: providerSchema,
  updatedAt: z.string().nullable().openapi({ example: '09/12/2026' }),
  quotes: z.array(goldQuoteSchema)
})

export const pricesAllSchema = z.object({
  prices: z.array(goldPricesSchema),
  failed: z.array(providerSchema)
})

/** Unknown keys (e.g. a caller-supplied chat id) are stripped, not rejected. */
export const notifySchema = z.object({
  target: z.enum(TARGETS, 'Must be chat or group.').default('chat'),
  providers: z.array(providerSchema).min(1, 'Name at least one provider.').optional()
})

export type NotifyInput = z.infer<typeof notifySchema>

export const notifiedSchema = z.object({
  sent: z.literal(true),
  target: z.enum(TARGETS),
  results: z.partialRecord(providerSchema, z.enum(['sent', 'failed'])).openapi({ example: { mihong: 'sent', sjc: 'failed' } })
})

export const providerParamSchema = z.object({ provider: providerSchema })
