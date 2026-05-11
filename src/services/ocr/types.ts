export interface OCRResult {
  text: string
  fields: OCRField[]
  confidence: number
}

export interface OCRField {
  key: string
  value: string
  confidence: number
}

export interface OCREngine {
  name: string
  recognize(imageBase64: string): Promise<OCRResult>
}
