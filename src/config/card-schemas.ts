import { CardType } from '@/models/card'

export interface FieldDefinition {
  key: string
  label: string
  isSensitive: boolean
  placeholder?: string
  type?: 'text' | 'select'
  options?: string[]
}

interface CardSchema {
  fields: FieldDefinition[]
  sensitiveFieldKeys: string[]
}

const schemas: Partial<Record<CardType, CardSchema>> = {
  [CardType.BANK_CARD]: {
    fields: [
      { key: 'name', label: '卡片名称', isSensitive: false, placeholder: '如：工商银行储蓄卡' },
      { key: 'issuer', label: '发卡银行', isSensitive: false },
      { key: 'bankCardSubType', label: '卡种', isSensitive: false, type: 'select', options: ['储蓄卡', '信用卡'] },
      { key: 'status', label: '状态', isSensitive: false, type: 'select', options: ['正常', '冻结', '停用', '注销'] },
      { key: 'number', label: '卡号', isSensitive: false },
      { key: 'expiryDate', label: '有效期', isSensitive: false, placeholder: 'MM/YY' },
      { key: 'CVV', label: 'CVV', isSensitive: true, placeholder: '建议不存储' },
      { key: 'queryPassword', label: '查询密码', isSensitive: true, placeholder: '建议不存储' },
    ],
    sensitiveFieldKeys: ['CVV', 'queryPassword'],
  },
  [CardType.MEMBER_CARD]: {
    fields: [
      { key: 'name', label: '卡片名称', isSensitive: false, placeholder: '如：山姆会员卡' },
      { key: 'issuer', label: '发卡机构', isSensitive: false },
      { key: 'number', label: '会员编号', isSensitive: false },
      { key: 'expiryDate', label: '到期日期', isSensitive: false },
    ],
    sensitiveFieldKeys: [],
  },
  [CardType.ID_CARD]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false, placeholder: '如：身份证' },
      { key: 'issuer', label: '签发机关', isSensitive: false },
      { key: 'number', label: '证件号码', isSensitive: true },
      { key: 'expiryDate', label: '有效期至', isSensitive: false },
    ],
    sensitiveFieldKeys: ['number'],
  },
  [CardType.PASSPORT]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '签发机关', isSensitive: false },
      { key: 'number', label: '护照号码', isSensitive: true },
      { key: 'expiryDate', label: '有效期至', isSensitive: false },
    ],
    sensitiveFieldKeys: ['number'],
  },
  [CardType.DRIVER_LICENSE]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '签发机关', isSensitive: false },
      { key: 'number', label: '驾驶证号', isSensitive: true },
      { key: 'expiryDate', label: '有效期至', isSensitive: false },
    ],
    sensitiveFieldKeys: ['number'],
  },
  [CardType.HEALTH_INS]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '发卡机构', isSensitive: false },
      { key: 'number', label: '卡号', isSensitive: false },
      { key: 'expiryDate', label: '有效期至', isSensitive: false },
    ],
    sensitiveFieldKeys: [],
  },
  [CardType.SOCIAL_SECURITY]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '发卡机构', isSensitive: false },
      { key: 'number', label: '社保号', isSensitive: false },
    ],
    sensitiveFieldKeys: [],
  },
  [CardType.ACCESS]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '管理方', isSensitive: false },
      { key: 'number', label: '卡号', isSensitive: false },
    ],
    sensitiveFieldKeys: [],
  },
  [CardType.TRANSIT]: {
    fields: [
      { key: 'name', label: '名称', isSensitive: false },
      { key: 'issuer', label: '发卡机构', isSensitive: false },
      { key: 'number', label: '卡号', isSensitive: false },
      { key: 'expiryDate', label: '有效期至', isSensitive: false },
    ],
    sensitiveFieldKeys: [],
  },
}

export function getSensitiveFields(type: CardType): string[] {
  return schemas[type]?.sensitiveFieldKeys ?? []
}

export function getFieldDefinitions(type: CardType): FieldDefinition[] {
  return schemas[type]?.fields ?? []
}
