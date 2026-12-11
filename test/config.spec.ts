import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const config = readFileSync('cloudflare.config.ts', 'utf8')

describe('cloudflare.config.ts', () => {
  // goldping and buzz share the tranquthien.workers.dev zone: without this flag Cloudflare refuses the Worker's fetch
  // to buzz with error 1042, and every message fails with 502 TELEGRAM_ERROR.
  it('sets global_fetch_strictly_public so the Worker can call buzz', () => {
    expect(config).toMatch(/compatibilityFlags:\s*\[[^\]]*'global_fetch_strictly_public'[^\]]*\]/)
  })
})
