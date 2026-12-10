import { OpenAPIHono, createRoute } from '@hono/zod-openapi'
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
import { notifiedSchema, notifySchema } from '../schemas/gold.schema.ts'
import { broadcast } from '../services/gold-price.service.ts'

const send = createRoute({
  method: 'post',
  path: '/',
  tags: ['Notify'],
  summary: 'Send the gold prices to Telegram now',
  description:
    'Sends one message with every provider\'s board and the menu buttons to the private `chat` (default) or the `group`. The destination ids are fixed by the server. A provider that fails is marked `failed` and never blocks the others.',
  security: [{ Bearer: [] }],
  request: { body: { required: true, content: { 'application/json': { schema: notifySchema } } } },
  responses: {
    200: okResponse(notifiedSchema, 'At least one board was sent.'),
    401: unauthorizedResponse,
    422: validationResponse,
    502: deliveryResponse,
    503: notConfiguredResponse
  }
})

export const notifyRoute = new OpenAPIHono<AppEnv>({ defaultHook: validationHook }).openapi(send, async (c) => {
  const { target, providers } = c.req.valid('json')
  const notifier = c.var.notifiers.find((n) => n.target === target)
  if (!notifier) throw err(503, ErrorCode.NOT_CONFIGURED, `Telegram ${target} is not configured.`)
  const sources = providers ? c.var.prices.filter((s) => providers.includes(s.provider)) : c.var.prices
  const results = await broadcast(sources, notifier, c.var.history)
  return ok(c, { sent: true as const, target, results }, 200)
})
