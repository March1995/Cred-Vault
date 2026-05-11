import { describe, it, expect } from 'vitest'
import {
  deriveKey,
  encrypt,
  decrypt,
  hashPassword,
  verifyPassword,
  generateSalt,
} from '@/services/crypto'

describe('crypto service', () => {
  it('derives a key from password and salt', async () => {
    const salt = generateSalt()
    const key = await deriveKey('mypassword', salt)
    expect(key).toBeInstanceOf(CryptoKey)
  })

  it('encrypts and decrypts data correctly', async () => {
    const salt = generateSalt()
    const key = await deriveKey('mypassword', salt)
    const plaintext = 'Hello, Cred-Vault!'
    const encrypted = await encrypt(plaintext, key)
    expect(encrypted.ciphertext).toBeDefined()
    expect(encrypted.iv).toBeDefined()
    const decrypted = await decrypt(encrypted, key)
    expect(decrypted).toBe(plaintext)
  })

  it('fails to decrypt with wrong key', async () => {
    const salt = generateSalt()
    const key1 = await deriveKey('password1', salt)
    const key2 = await deriveKey('password2', salt)
    const encrypted = await encrypt('secret', key1)
    await expect(decrypt(encrypted, key2)).rejects.toThrow()
  })

  it('hashes and verifies password', async () => {
    const { hash, salt } = await hashPassword('mypassword')
    const valid = await verifyPassword('mypassword', hash, salt)
    expect(valid).toBe(true)
    const invalid = await verifyPassword('wrongpassword', hash, salt)
    expect(invalid).toBe(false)
  })

  it('generates unique salts', () => {
    const salt1 = generateSalt()
    const salt2 = generateSalt()
    expect(salt1).not.toBe(salt2)
  })
})
