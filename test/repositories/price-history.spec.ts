import { describe, expect, it } from 'vitest'
import { KvPriceHistoryRepository, type PriceRecord } from '../../src/repositories/price-history.repository.ts'

/** The two KVNamespace methods the repository uses, on a Map. */
function fakeKv(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  const kv = {
    get: async (key: string) => store.get(key) ?? null,
    put: async (key: string, value: string) => void store.set(key, value)
  }
  return { store, kv: kv as unknown as KVNamespace }
}

const RECORD: PriceRecord = {
  savedAt: '2026-12-10T05:00:00.000Z',
  quotes: { SJC: { buy: 134_800_000, sell: 136_300_000, buyPrev: 134_300_000, sellPrev: null } }
}

describe('KvPriceHistoryRepository', () => {
  it('writes one key per provider and reads it back', async () => {
    const { store, kv } = fakeKv()
    const repo = new KvPriceHistoryRepository(kv)
    await repo.put('mihong', RECORD)
    expect([...store.keys()]).toEqual(['latest:mihong'])
    expect(await repo.get('mihong')).toEqual(RECORD)
    expect(await repo.get('sjc')).toBeNull()
  })

  it.each([['not json', '{oops'], ['no quotes', '{"savedAt":"x"}'], ['null', 'null']])('reads %s as no record', async (_name, raw) => {
    const { kv } = fakeKv({ 'latest:pnj': raw })
    expect(await new KvPriceHistoryRepository(kv).get('pnj')).toBeNull()
  })
})
