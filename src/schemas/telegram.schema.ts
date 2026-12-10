import { z } from '@hono/zod-openapi'

/** The part of a Telegram update we use; everything else is ignored. */
export const telegramUpdateSchema = z.object({
  callback_query: z.object({ id: z.string(), data: z.string().optional() }).optional()
})

export type TelegramUpdate = z.infer<typeof telegramUpdateSchema>

export const setWebhookSchema = z.object({
  url: z.url('Must be an https URL.').refine((u) => u.startsWith('https://'), 'Must be an https URL.').optional()
})

export const webhookInfoSchema = z.object({
  url: z.string(),
  pendingUpdateCount: z.number(),
  lastErrorMessage: z.string().nullable()
})
