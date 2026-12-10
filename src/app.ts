import { OpenAPIHono } from '@hono/zod-openapi'
import { authMiddleware } from './common/auth/auth.middleware.ts'
import { webhookSecretMiddleware } from './common/auth/webhook-secret.middleware.ts'
import { createGoldPrices, createNotifiers, createPriceHistory, createWebhook } from './common/gold/factories.ts'
import { configureApp } from './common/http/configure-app.ts'
import { mountDocs } from './common/http/docs.ts'
import { validationHook } from './common/http/validation.ts'
import type { GoldPriceRepository } from './repositories/gold-price.repository.ts'
import type { NotificationRepository } from './repositories/notification.repository.ts'
import type { PriceHistoryRepository } from './repositories/price-history.repository.ts'
import type { TelegramWebhookRepository } from './repositories/telegram-webhook.repository.ts'
import { faviconRoute } from './routes/favicon.route.ts'
import { healthRoute } from './routes/health.route.ts'
import { notifyRoute } from './routes/notify.route.ts'
import { pricesRoute } from './routes/prices.route.ts'
import { telegramRoute } from './routes/telegram.route.ts'

export type AppEnv = {
  Bindings: Env
  Variables: {
    prices: GoldPriceRepository[]
    notifiers: NotificationRepository[]
    webhook: TelegramWebhookRepository | undefined
    history: PriceHistoryRepository | undefined
  }
}

export type AppDeps = {
  /** Replace the repositories built from the environment (tests pass in-memory fakes). */
  prices?: GoldPriceRepository[]
  notifiers?: NotificationRepository[]
  webhook?: TelegramWebhookRepository
  history?: PriceHistoryRepository
}

export function createApp(deps: AppDeps = {}): OpenAPIHono<AppEnv> {
  const app = new OpenAPIHono<AppEnv>({ defaultHook: validationHook })
  app.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', { type: 'http', scheme: 'bearer' })

  app.use('*', async (c, next) => {
    c.set('prices', deps.prices ?? createGoldPrices())
    c.set('notifiers', deps.notifiers ?? createNotifiers(c.env))
    c.set('webhook', deps.webhook ?? createWebhook(c.env))
    c.set('history', deps.history ?? createPriceHistory(c.env))
    await next()
  })

  app.route('/', healthRoute)
  app.route('/', faviconRoute)

  // Protected routes are listed explicitly, so health stays public and unknown paths still answer 404.
  app.use('/prices/*', authMiddleware)
  app.use('/notify/*', authMiddleware)
  app.use('/telegram/set-webhook', authMiddleware)
  app.use('/telegram/webhook-info', authMiddleware)
  // Only Telegram, holding the webhook secret, may post updates.
  app.use('/telegram/webhook', webhookSecretMiddleware)

  app.route('/prices', pricesRoute)
  app.route('/notify', notifyRoute)
  app.route('/telegram', telegramRoute)

  mountDocs(app)

  return configureApp(app)
}
