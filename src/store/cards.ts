import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { createCard, type Card } from '@/models/card'
import { encrypt, decrypt } from '@/services/crypto'
import { WebStorage } from '@/storage/web'

const encryptedStorage = new WebStorage('cred-vault-data', ['cards'])

export const useCardsStore = defineStore('cards', () => {
  const cards = ref<Card[]>([])

  const activeCards = computed(() => cards.value.filter(c => !c.isDeleted))

  async function persist(): Promise<void> {
    const { useAuthStore } = await import('./auth')
    const authStore = useAuthStore()
    if (!authStore.cryptoKey) return
    const plaintext = JSON.stringify(cards.value)
    const encrypted = await encrypt(plaintext, authStore.cryptoKey)
    await encryptedStorage.put('cards', 'all', encrypted)
  }

  async function load(): Promise<void> {
    const { useAuthStore } = await import('./auth')
    const authStore = useAuthStore()
    if (!authStore.cryptoKey) return
    const encrypted = await encryptedStorage.get('cards', 'all') as { ciphertext: string; iv: string } | undefined
    if (!encrypted) return
    const plaintext = await decrypt(encrypted, authStore.cryptoKey)
    cards.value = JSON.parse(plaintext)
  }

  async function addCard(input: {
    type: Card['type']
    name: string
    issuer: string
    number: string
    expiryDate?: string
    tags?: string[]
    sensitiveFields?: string[]
    customFields?: Card['customFields']
    images?: Card['images']
  }): Promise<Card> {
    const card = createCard(input)
    cards.value.push(card)
    await persist()
    return card
  }

  async function updateCard(id: string, updates: Partial<Card>): Promise<void> {
    const index = cards.value.findIndex(c => c.id === id)
    if (index !== -1) {
      cards.value[index] = { ...cards.value[index], ...updates, updatedAt: Date.now() }
      await persist()
    }
  }

  async function deleteCard(id: string): Promise<void> {
    const card = cards.value.find(c => c.id === id)
    if (card) {
      card.isDeleted = true
      card.updatedAt = Date.now()
      await persist()
    }
  }

  function searchCards(query: string): Card[] {
    const q = query.toLowerCase()
    return activeCards.value.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        c.number.toLowerCase().includes(q),
    )
  }

  function loadCards(data: Card[]): void {
    cards.value = data
  }

  return { cards, activeCards, addCard, updateCard, deleteCard, searchCards, loadCards, load }
})
