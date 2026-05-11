import { createWorker, type Worker } from 'tesseract.js'
import type { OCREngine, OCRResult, OCRField } from './types'

export class TesseractEngine implements OCREngine {
  name = 'tesseract'
  private worker: Worker | null = null

  private async getWorker(): Promise<Worker> {
    if (!this.worker) {
      this.worker = await createWorker('chi_sim+eng')
    }
    return this.worker
  }

  async recognize(imageBase64: string): Promise<OCRResult> {
    const worker = await this.getWorker()
    const { data } = await worker.recognize(imageBase64)

    const fields: OCRField[] = []
    const lines = data.text.split('\n').filter(l => l.trim())

    for (const line of lines) {
      const cardNumberMatch = line.match(/[\d\s]{13,19}/)
      if (cardNumberMatch) {
        fields.push({
          key: 'number',
          value: cardNumberMatch[0].replace(/\s/g, ''),
          confidence: data.confidence / 100,
        })
      }
    }

    return {
      text: data.text,
      fields,
      confidence: data.confidence / 100,
    }
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate()
      this.worker = null
    }
  }
}
