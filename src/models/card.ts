import { v4 as uuidv4 } from 'uuid'

export enum CardType {
  BANK_CARD = 'BANK_CARD',
  MEMBER_CARD = 'MEMBER_CARD',
  ID_CARD = 'ID_CARD',
  PASSPORT = 'PASSPORT',
  DRIVER_LICENSE = 'DRIVER_LICENSE',
  HEALTH_INS = 'HEALTH_INS',
  SOCIAL_SECURITY = 'SOCIAL_SECURITY',
  ACCESS = 'ACCESS',
  TRANSIT = 'TRANSIT',
  OTHER = 'OTHER',
}

export interface CustomField {
  key: string
  value: string
  isSensitive: boolean
}

export interface CardImage {
  id: string
  data: string
  thumbnail: string
  createdAt: number
}

export interface Card {
  id: string
  type: CardType
  name: string
  issuer: string
  number: string
  expiryDate: string | null
  tags: string[]
  sensitiveFields: string[]
  customFields: CustomField[]
  images: CardImage[]
  createdAt: number
  updatedAt: number
  isDeleted: boolean
}

export function createCard(input: {
  type: CardType
  name: string
  issuer: string
  number: string
  expiryDate?: string
  tags?: string[]
  sensitiveFields?: string[]
  customFields?: CustomField[]
  images?: CardImage[]
}): Card {
  const now = Date.now()
  return {
    id: uuidv4(),
    type: input.type,
    name: input.name,
    issuer: input.issuer,
    number: input.number,
    expiryDate: input.expiryDate ?? null,
    tags: input.tags ?? [],
    sensitiveFields: input.sensitiveFields ?? [],
    customFields: input.customFields ?? [],
    images: input.images ?? [],
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
  }
}

export function createCustomField(key: string, value: string, isSensitive = false): CustomField {
  return { key, value, isSensitive }
}
