import { useCardsStore } from '@/store/cards'
import { storeToRefs } from 'pinia'

export function useCards() {
  const store = useCardsStore()
  const { cards, activeCards } = storeToRefs(store)

  return {
    cards,
    activeCards,
    addCard: store.addCard,
    updateCard: store.updateCard,
    deleteCard: store.deleteCard,
    searchCards: store.searchCards,
    loadCards: store.loadCards,
  }
}
