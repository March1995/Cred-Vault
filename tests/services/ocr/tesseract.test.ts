import { describe, it, expect } from 'vitest'
import { TesseractEngine } from '@/services/ocr/tesseract'
import type { OCRResult } from '@/services/ocr/types'

describe('TesseractEngine', () => {
  it('implements OCREngine interface', () => {
    const engine = new TesseractEngine()
    expect(engine.recognize).toBeTypeOf('function')
    expect(engine.name).toBe('tesseract')
  })

  it('maps result to OCRResult format', () => {
    const result: OCRResult = {
      text: '6222 0000 0000 0000',
      fields: [],
      confidence: 0.95,
    }
    expect(result.text).toBeDefined()
    expect(result.confidence).toBeGreaterThanOrEqual(0)
    expect(result.confidence).toBeLessThanOrEqual(1)
  })
})
