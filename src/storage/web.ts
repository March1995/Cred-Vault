import Dexie, { type Table } from 'dexie'
import type { StorageAdapter } from './interface'

interface StoredItem {
  key: string
  value: unknown
}

export class WebStorage implements StorageAdapter {
  private db: Dexie
  private tableNames: string[]

  constructor(dbName: string, tables: string[] = ['cards', 'auth', 'settings']) {
    this.tableNames = tables
    this.db = new Dexie(dbName)
    const schema: Record<string, string> = {}
    for (const table of tables) {
      schema[table] = 'key'
    }
    this.db.version(1).stores(schema)
  }

  async put(table: string, key: string, value: unknown): Promise<void> {
    await this.table(table).put({ key, value })
  }

  async get(table: string, key: string): Promise<unknown | undefined> {
    const item = await this.table(table).get(key)
    return item?.value
  }

  async getAll(table: string): Promise<unknown[]> {
    const items = await this.table(table).toArray()
    return items.map(i => i.value)
  }

  async delete(table: string, key: string): Promise<void> {
    await this.table(table).delete(key)
  }

  async clear(): Promise<void> {
    await this.db.delete()
    this.db = new Dexie(this.db.name)
    const schema: Record<string, string> = {}
    for (const table of this.tableNames) {
      schema[table] = 'key'
    }
    this.db.version(1).stores(schema)
  }

  private table(name: string): Table<StoredItem, string> {
    return this.db.table(name) as Table<StoredItem, string>
  }
}
