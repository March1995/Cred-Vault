import { useAuthStore } from '@/store/auth'

export function useAuth() {
  const authStore = useAuthStore()

  return {
    isUnlocked: authStore.isUnlocked,
    isSetup: authStore.isSetup,
    checkSetup: authStore.checkSetup,
    setup: authStore.setupMasterPassword,
    unlock: authStore.unlock,
    lock: authStore.lock,
  }
}
