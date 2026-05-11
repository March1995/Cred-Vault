import { CardType } from '@/models/card'
import { getSensitiveFields } from '@/config/card-schemas'

export function isSensitiveField(type: CardType, fieldKey: string): boolean {
  const sensitiveFields = getSensitiveFields(type)
  return sensitiveFields.includes(fieldKey)
}

export interface WarnResult {
  shouldWarn: boolean
  message: string
}

export function shouldWarnField(type: CardType, fieldKey: string): WarnResult {
  if (isSensitiveField(type, fieldKey)) {
    return {
      shouldWarn: true,
      message: '您正在输入敏感信息，存储在本设备中虽有加密，但仍建议谨慎',
    }
  }
  return { shouldWarn: false, message: '' }
}
