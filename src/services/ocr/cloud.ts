import type { OCREngine, OCRResult, OCRField } from './types'

export interface CloudOCRConfig {
  provider: 'baidu' | 'google'
  apiKey: string
  apiSecret?: string
}

export class CloudEngine implements OCREngine {
  name = 'cloud'
  private config: CloudOCRConfig

  constructor(config: CloudOCRConfig) {
    this.config = config
  }

  async recognize(imageBase64: string): Promise<OCRResult> {
    if (this.config.provider === 'baidu') {
      return this.baiduRecognize(imageBase64)
    }
    return this.googleRecognize(imageBase64)
  }

  private async baiduRecognize(imageBase64: string): Promise<OCRResult> {
    const resp = await fetch(
      `https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token=${this.config.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `image=${encodeURIComponent(imageBase64)}`,
      },
    )
    const json = await resp.json()
    const text = (json.words_result ?? []).map((w: any) => w.words).join('\n')
    const fields = this.extractFields(text)
    return { text, fields, confidence: 0.9 }
  }

  private async googleRecognize(imageBase64: string): Promise<OCRResult> {
    const resp = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${this.config.apiKey}`,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [{
            image: { content: imageBase64 },
            features: [{ type: 'TEXT_DETECTION' }],
          }],
        }),
      },
    )
    const json = await resp.json()
    const text = json.responses?.[0]?.fullTextAnnotation?.text ?? ''
    const fields = this.extractFields(text)
    return { text, fields, confidence: 0.95 }
  }

  private extractFields(text: string): OCRField[] {
    const fields: OCRField[] = []
    const cardNumberMatch = text.match(/[\d\s]{13,19}/)
    if (cardNumberMatch) {
      fields.push({
        key: 'number',
        value: cardNumberMatch[0].replace(/\s/g, ''),
        confidence: 0.8,
      })
    }
    const dateMatch = text.match(/(\d{2}\/\d{2}|\d{4}[-/]\d{2}[-/]\d{2})/)
    if (dateMatch) {
      fields.push({ key: 'expiryDate', value: dateMatch[1], confidence: 0.7 })
    }
    return fields
  }
}
