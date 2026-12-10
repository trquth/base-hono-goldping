import { OpenAPIHono, createRoute } from '@hono/zod-openapi'
import type { AppEnv } from '../app.ts'
import { ErrorCode, err } from '../common/http/error-code.ts'
import { ok } from '../common/http/envelope.ts'
import { deliveryResponse, okResponse, unauthorizedResponse, validationResponse } from '../common/http/openapi.ts'
import { validationHook } from '../common/http/validation.ts'
import { goldPricesSchema, pricesAllSchema, providerParamSchema } from '../schemas/gold.schema.ts'
import { failureCode, trackChanges } from '../services/gold-price.service.ts'

const security = [{ Bearer: [] }]
const tags = ['Prices']

const all = createRoute({
  method: 'get',
  path: '/',
  tags,
  summary: 'Current gold prices from every provider',
  description:
    'A provider that does not answer is listed in `failed`. Answers 502 only when none answered. Each quote has `buyChange` / `sellChange`: VND since that price last changed (read-only: this route never saves prices).',
  security,
  responses: { 200: okResponse(pricesAllSchema, 'The boards that could be fetched.'), 401: unauthorizedResponse, 502: deliveryResponse }
})

const one = createRoute({
  method: 'get',
  path: '/{provider}',
  tags,
  summary: 'Current gold prices from one provider',
  security,
  request: { params: providerParamSchema },
  responses: { 200: okResponse(goldPricesSchema, 'The board.'), 401: unauthorizedResponse, 422: validationResponse, 502: deliveryResponse }
})

export const pricesRoute = new OpenAPIHono<AppEnv>({ defaultHook: validationHook })
  .openapi(all, async (c) => {
    const sources = c.var.prices
    const settled = await Promise.allSettled(sources.map((s) => s.fetch()))
    const prices = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []))
    const failed = sources.filter((_, i) => settled[i]!.status === 'rejected').map((s) => s.provider)
    if (prices.length === 0) {
      throw err(502, ErrorCode.PROVIDER_ERROR, 'No gold price provider answered.', { providers: failed })
    }
    return ok(c, { prices: await trackChanges(prices, c.var.history, { save: false }), failed }, 200)
  })
  .openapi(one, async (c) => {
    const { provider } = c.req.valid('param')
    const source = c.var.prices.find((s) => s.provider === provider)
    if (!source) throw err(404, ErrorCode.NOT_FOUND, 'Not found.')
    let board
    try {
      board = await source.fetch()
    } catch (error) {
      console.error(`gold ${provider} failed: ${failureCode(error)}`)
      throw error
    }
    const [withChange] = await trackChanges([board], c.var.history, { save: false })
    return ok(c, withChange!, 200)
  })
