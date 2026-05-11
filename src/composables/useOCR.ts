import { ref } from 'vue'
import type { OCREngine, OCRResult } from '@/services/ocr/types'
import { TesseractEngine } from '@/services/ocr/tesseract'

export function useOCR() {
  const isProcessing = ref(false)
  const error = ref('')
  let engine: OCREngine = new TesseractEngine()

  function setEngine(newEngine: OCREngine) {
    engine = newEngine
  }

  async function recognize(imageBase64: string): Promise<OCRResult | null> {
    isProcessing.value = true
    error.value = ''
    try {
      const result = await engine.recognize(imageBase64)
      return result
    } catch (e: any) {
      error.value = e.message || 'OCR 识别失败'
      return null
    } finally {
      isProcessing.value = false
    }
  }

  return { isProcessing, error, recognize, setEngine }
}
