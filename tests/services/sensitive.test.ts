import { describe, it, expect } from 'vitest'
import { getSensitiveFields, getFieldDefinitions } from '@/config/card-schemas'
import { CardType } from '@/models/card'

describe('getSensitiveFields', () => {
  it('returns sensitive fields for BANK_CARD', () => {
    const fields = getSensitiveFields(CardType.BANK_CARD)
    expect(fields).toContain('CVV')
    expect(fields).toContain('queryPassword')
  })

  it('returns empty array for OTHER type', () => {
    const fields = getSensitiveFields(CardType.OTHER)
    expect(fields).toEqual([])
  })
})

describe('getFieldDefinitions', () => {
  it('returns field definitions for BANK_CARD', () => {
    const defs = getFieldDefinitions(CardType.BANK_CARD)
    expect(defs.length).toBeGreaterThan(0)
    const numberDef = defs.find(d => d.key === 'number')
    expect(numberDef).toBeDefined()
    expect(numberDef!.label).toBe('卡号')
  })

  it('returns empty array for OTHER type', () => {
    const defs = getFieldDefinitions(CardType.OTHER)
    expect(defs).toEqual([])
  })
})

import { isSensitiveField, shouldWarnField } from '@/services/sensitive'

describe('isSensitiveField', () => {
  it('detects sensitive fields for bank card', () => {
    expect(isSensitiveField(CardType.BANK_CARD, 'CVV')).toBe(true)
    expect(isSensitiveField(CardType.BANK_CARD, 'number')).toBe(false)
  })

  it('returns false for OTHER type', () => {
    expect(isSensitiveField(CardType.OTHER, 'any')).toBe(false)
  })
})

describe('shouldWarnField', () => {
  it('warns for sensitive fields', () => {
    const result = shouldWarnField(CardType.BANK_CARD, 'CVV')
    expect(result.shouldWarn).toBe(true)
    expect(result.message).toContain('敏感')
  })

  it('does not warn for non-sensitive fields', () => {
    const result = shouldWarnField(CardType.BANK_CARD, 'name')
    expect(result.shouldWarn).toBe(false)
  })
})
