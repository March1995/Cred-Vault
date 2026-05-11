import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { createCard, type Card } from '@/models/card'

export const useCardsStore = defineStore('cards', () => {
  const cards = ref<Card[]>([])

  const activeCards = computed(() => cards.value.filter(c => !c.isDeleted))

  function addCard(input: {
    type: Card['type']
    name: string
    issuer: string
    number: string
    expiryDate?: string
    tags?: string[]
    sensitiveFields?: string[]
    customFields?: Card['customFields']
    images?: Card['images']
  }): Card {
    const card = createCard(input)
    cards.value.push(card)
    return card
  }

  function updateCard(id: string, updates: Partial<Card>): void {
    const index = cards.value.findIndex(c => c.id === id)
    if (index !== -1) {
      cards.value[index] = { ...cards.value[index], ...updates, updatedAt: Date.now() }
    }
  }

  function deleteCard(id: string): void {
    const card = cards.value.find(c => c.id === id)
    if (card) {
      card.isDeleted = true
      card.updatedAt = Date.now()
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

  return { cards, activeCards, addCard, updateCard, deleteCard, searchCards, loadCards }
})
