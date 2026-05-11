import { defineStore } from 'pinia'
import { ref } from 'vue'
import { deriveKey, hashPassword, verifyPassword } from '@/services/crypto'
import { WebStorage } from '@/storage/web'

export const useAuthStore = defineStore('auth', () => {
  const isUnlocked = ref(false)
  const isSetup = ref(false)
  const cryptoKey = ref<CryptoKey | null>(null)
  const storage = new WebStorage('cred-vault-auth', ['auth'])

  async function checkSetup(): Promise<boolean> {
    const authData = await storage.get('auth', 'master')
    const setup = !!authData
    isSetup.value = setup
    return setup
  }

  async function setupMasterPassword(password: string): Promise<void> {
    const { hash, salt } = await hashPassword(password)
    await storage.put('auth', 'master', { hash, salt })
    const key = await deriveKey(password, salt)
    cryptoKey.value = key
    isUnlocked.value = true
    isSetup.value = true
  }

  async function unlock(password: string): Promise<boolean> {
    const authData = (await storage.get('auth', 'master')) as {
      hash: string
      salt: string
    } | undefined
    if (!authData) return false
    const valid = await verifyPassword(password, authData.hash, authData.salt)
    if (valid) {
      const key = await deriveKey(password, authData.salt)
      cryptoKey.value = key
      isUnlocked.value = true
      const { useCardsStore } = await import('./cards')
      await useCardsStore().load()
      return true
    }
    return false
  }

  function lock(): void {
    cryptoKey.value = null
    isUnlocked.value = false
  }

  return { isUnlocked, isSetup, cryptoKey, checkSetup, setupMasterPassword, unlock, lock }
})
