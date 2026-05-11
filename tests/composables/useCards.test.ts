import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCardsStore } from '@/store/cards'
import { CardType } from '@/models/card'

describe('CardsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('adds a card', async () => {
    const store = useCardsStore()
    await store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    expect(store.cards).toHaveLength(1)
    expect(store.cards[0].name).toBe('测试卡')
  })

  it('updates a card', async () => {
    const store = useCardsStore()
    const card = await store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    await store.updateCard(card.id, { name: '更新卡' })
    expect(store.cards[0].name).toBe('更新卡')
  })

  it('soft deletes a card', async () => {
    const store = useCardsStore()
    const card = await store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    await store.deleteCard(card.id)
    expect(store.cards[0].isDeleted).toBe(true)
    expect(store.activeCards).toHaveLength(0)
  })

  it('filters active cards', async () => {
    const store = useCardsStore()
    await store.addCard({ type: CardType.BANK_CARD, name: '卡1', issuer: 'A', number: '1' })
    await store.addCard({ type: CardType.ID_CARD, name: '卡2', issuer: 'B', number: '2' })
    const card3 = await store.addCard({ type: CardType.BANK_CARD, name: '卡3', issuer: 'C', number: '3' })
    await store.deleteCard(card3.id)
    expect(store.activeCards).toHaveLength(2)
  })

  it('searches cards by name, issuer, number', async () => {
    const store = useCardsStore()
    await store.addCard({ type: CardType.BANK_CARD, name: '工商银行卡', issuer: '工商银行', number: '6222' })
    await store.addCard({ type: CardType.ID_CARD, name: '身份证', issuer: '公安局', number: '110101' })
    expect(store.searchCards('工商')).toHaveLength(1)
    expect(store.searchCards('110101')).toHaveLength(1)
    expect(store.searchCards('不存在')).toHaveLength(0)
  })
})
