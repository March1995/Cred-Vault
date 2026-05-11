import { describe, it, expect } from 'vitest'
import { getExpiringCards } from '@/composables/useReminder'
import { CardType } from '@/models/card'
import type { Card } from '@/models/card'

function makeCard(daysUntilExpiry: number): Card {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + daysUntilExpiry)
  return {
    id: 'test',
    type: CardType.BANK_CARD,
    name: 'Test Card',
    issuer: 'Test Bank',
    number: '1234',
    expiryDate: expiry.toISOString().split('T')[0],
    tags: [],
    sensitiveFields: [],
    customFields: [],
    images: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isDeleted: false,
  }
}

describe('getExpiringCards', () => {
  it('returns cards expiring within 30 days', () => {
    const cards = [makeCard(5), makeCard(25), makeCard(50), makeCard(-5)]
    const result = getExpiringCards(cards, 30)
    expect(result).toHaveLength(2)
  })

  it('excludes cards without expiry date', () => {
    const card = makeCard(10)
    card.expiryDate = null
    const result = getExpiringCards([card], 30)
    expect(result).toHaveLength(0)
  })

  it('excludes expired cards', () => {
    const cards = [makeCard(-10)]
    const result = getExpiringCards(cards, 30)
    expect(result).toHaveLength(0)
  })
})
