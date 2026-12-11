import { bindings, defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    // The Worker's name: deployed at https://goldping.<account-subdomain>.workers.dev
    name: 'goldping',
    compatibilityDate: '2026-10-06',
    // goldping and buzz share the tranquthien.workers.dev zone: without this flag Cloudflare refuses a Worker's fetch
    // to another Worker on the same zone (error 1042), so every message sent through buzz would fail.
    compatibilityFlags: ['global_fetch_strictly_public'],
    entrypoint,
    // Cron triggers run in UTC. 01:00 UTC is 08:00 in Asia/Ho_Chi_Minh: the daily price broadcast.
    triggers: [triggers.scheduled({ schedule: '0 1 * * *' })],
    env: {
      // Secrets: local values go in .env (see .env.example).
      API_KEY: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      // Secret Telegram sends back in X-Telegram-Bot-Api-Secret-Token on every webhook call (A-Z a-z 0-9 _ -).
      TELEGRAM_WEBHOOK_SECRET: bindings.secret(),
      // Private chat that gets the prices. The group is optional: leave it "disabled" to turn it off.
      TELEGRAM_CHAT_ID: bindings.secret(),
      TELEGRAM_GROUP_ID: bindings.secret(),
      // Messages are sent through the buzz notifier (POST /notify/telegram/messages) with its NOTIFY_API_KEY.
      NOTIFY_API_KEY: bindings.secret(),
      BUZZ_URL: bindings.text('https://buzz.tranquthien.workers.dev'),
      // API docs (/docs, /docs-json): off unless SWAGGER_ENABLED is "true"; then behind Basic auth.
      SWAGGER_ENABLED: bindings.secret(),
      SWAGGER_USER: bindings.secret(),
      SWAGGER_PASSWORD: bindings.secret(),
      // The latest prices per provider (key latest:<provider>), to show increases and decreases.
      // Local: a local namespace; production: provisioned on the first deploy.
      PRICES: bindings.kv()
    }
  }
})
