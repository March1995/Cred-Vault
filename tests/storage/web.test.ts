import { describe, it, expect, beforeEach, beforeAll } from 'vitest'
import 'fake-indexeddb/auto'
import { WebStorage } from '@/storage/web'

describe('WebStorage', () => {
  let storage: WebStorage

  beforeEach(async () => {
    storage = new WebStorage('test-vault')
    await storage.clear()
  })

  it('stores and retrieves encrypted data', async () => {
    await storage.put('cards', 'card-1', { ciphertext: 'abc', iv: '123' })
    const result = await storage.get('cards', 'card-1')
    expect(result).toEqual({ ciphertext: 'abc', iv: '123' })
  })

  it('returns undefined for non-existent key', async () => {
    const result = await storage.get('cards', 'non-existent')
    expect(result).toBeUndefined()
  })

  it('lists all items in a table', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.put('cards', 'card-2', { data: 'two' })
    const all = await storage.getAll('cards')
    expect(all).toHaveLength(2)
  })

  it('deletes an item', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.delete('cards', 'card-1')
    const result = await storage.get('cards', 'card-1')
    expect(result).toBeUndefined()
  })

  it('clears all data', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.clear()
    const all = await storage.getAll('cards')
    expect(all).toHaveLength(0)
  })
})
