import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import type { AppEnv } from '../app.ts'
import { ErrorCode, err } from '../common/http/error-code.ts'
import { ok } from '../common/http/envelope.ts'
import {
  deliveryResponse,
  notConfiguredResponse,
  okResponse,
  unauthorizedResponse,
  validationResponse
} from '../common/http/openapi.ts'
import { validationHook } from '../common/http/validation.ts'
import { setWebhookSchema, telegramUpdateSchema, webhookInfoSchema } from '../schemas/telegram.schema.ts'
import { handleTelegramUpdate } from '../services/telegram-update.service.ts'

const tags = ['Telegram']
const security = [{ Bearer: [] }]

const webhook = createRoute({
  method: 'post',
  path: '/webhook',
  tags,
  summary: 'Telegram webhook (called by Telegram)',
  description:
    'Receives updates from Telegram; a pressed menu button sends one message with that provider\'s board and the menu buttons. Requires the `X-Telegram-Bot-Api-Secret-Token` header (`TELEGRAM_WEBHOOK_SECRET`). Always answers 200 once the secret is right, so Telegram does not retry.',
  request: { body: { required: true, content: { 'application/json': { schema: telegramUpdateSchema } } } },
  responses: { 200: okResponse(z.object({ received: z.literal(true) }), 'The update was handled or ignored.'), 401: unauthorizedResponse }
})

const register = createRoute({
  method: 'post',
  path: '/set-webhook',
  tags,
  summary: 'Point the bot at this Worker',
  description:
    'Registers `url` (default: this Worker\'s `/telegram/webhook`) with Telegram, together with the webhook secret. Run it once after the first deploy.',
  security,
  request: { body: { required: false, content: { 'application/json': { schema: setWebhookSchema } } } },
  responses: {
    200: okResponse(webhookInfoSchema, 'The webhook as Telegram now reports it.'),
    401: unauthorizedResponse,
    422: validationResponse,
    502: deliveryResponse,
    503: notConfiguredResponse
  }
})

const info = createRoute({
  method: 'get',
  path: '/webhook-info',
  tags,
  summary: 'The webhook Telegram has on file',
  security,
  responses: { 200: okResponse(webhookInfoSchema, 'The current webhook.'), 401: unauthorizedResponse, 502: deliveryResponse, 503: notConfiguredResponse }
})

export const telegramRoute = new OpenAPIHono<AppEnv>({ defaultHook: validationHook })
  .openapi(webhook, async (c) => {
    await handleTelegramUpdate(c.req.valid('json'), c.var.prices, c.var.notifiers, c.var.history)
    return ok(c, { received: true as const }, 200)
  })
  .openapi(register, async (c) => {
    const repo = c.var.webhook
    if (!repo) throw err(503, ErrorCode.NOT_CONFIGURED, 'The Telegram bot is not configured.')
    const body = c.req.valid('json')
    await repo.set(body?.url ?? `${new URL(c.req.url).origin}/telegram/webhook`)
    return ok(c, await repo.info(), 200)
  })
  .openapi(info, async (c) => {
    const repo = c.var.webhook
    if (!repo) throw err(503, ErrorCode.NOT_CONFIGURED, 'The Telegram bot is not configured.')
    return ok(c, await repo.info(), 200)
  })
