export interface StorageAdapter {
  put(table: string, key: string, value: unknown): Promise<void>
  get(table: string, key: string): Promise<unknown | undefined>
  getAll(table: string): Promise<unknown[]>
  delete(table: string, key: string): Promise<void>
  clear(): Promise<void>
}
