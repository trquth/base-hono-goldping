import { createGoldPrices, createNotifiers, createPriceHistory } from './common/gold/factories.ts'
import { runDailyBroadcast } from './services/scheduled.service.ts'

/** Cron trigger handler (see `triggers.crons` in cloudflare.config.ts). */
export function scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): void {
  ctx.waitUntil(runDailyBroadcast(createGoldPrices(), createNotifiers(env), createPriceHistory(env)))
}
