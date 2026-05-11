import { describe, it, expect } from 'vitest'
import { CardType, createCard, createCustomField } from '@/models/card'

describe('createCard', () => {
  it('creates a card with required fields', () => {
    const card = createCard({
      type: CardType.BANK_CARD,
      name: '工商银行卡',
      issuer: '工商银行',
      number: '6222021234567890123',
    })
    expect(card.id).toBeDefined()
    expect(card.type).toBe(CardType.BANK_CARD)
    expect(card.name).toBe('工商银行卡')
    expect(card.issuer).toBe('工商银行')
    expect(card.number).toBe('6222021234567890123')
    expect(card.tags).toEqual([])
    expect(card.sensitiveFields).toEqual([])
    expect(card.customFields).toEqual([])
    expect(card.images).toEqual([])
    expect(card.isDeleted).toBe(false)
    expect(card.createdAt).toBeTypeOf('number')
    expect(card.updatedAt).toBeTypeOf('number')
  })

  it('creates a card with optional fields', () => {
    const card = createCard({
      type: CardType.ID_CARD,
      name: '身份证',
      issuer: '公安局',
      number: '110101199001011234',
      expiryDate: '2040-01-01',
      tags: ['个人', '重要'],
      sensitiveFields: ['number'],
    })
    expect(card.expiryDate).toBe('2040-01-01')
    expect(card.tags).toEqual(['个人', '重要'])
    expect(card.sensitiveFields).toEqual(['number'])
  })
})

describe('createCustomField', () => {
  it('creates a custom field', () => {
    const field = createCustomField('CVV', '123', true)
    expect(field.key).toBe('CVV')
    expect(field.value).toBe('123')
    expect(field.isSensitive).toBe(true)
  })

  it('creates a non-sensitive custom field by default', () => {
    const field = createCustomField('备注', '工资卡')
    expect(field.isSensitive).toBe(false)
  })
})
