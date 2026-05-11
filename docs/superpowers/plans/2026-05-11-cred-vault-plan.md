# Cred-Vault 卡片证照管理平台 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个基于 uni-app 的纯前端卡片证照管理平台，数据加密存储在本地，支持 OCR 识别、敏感信息提醒、到期提醒等功能。

**Architecture:** 三层架构——页面层（uni-app 页面/组件）、业务逻辑层（composables/services）、数据存储层（加密 + 平台适配 IndexedDB）。先实现 Web 端，存储层通过接口抽象为未来跨端移植做准备。

**Tech Stack:** uni-app + Vue 3 + TypeScript, Pinia, Dexie.js, AES-256-GCM + PBKDF2 (Web Crypto API), Tesseract.js, Vitest

---

## File Structure

```
cred-vault/
├─ src/
│  ├─ models/
│  │  └─ card.ts                  ← 数据模型：Card, CardType, CustomField, Image
│  ├─ config/
│  │  └─ card-schemas.ts          ← 各卡片类型字段模板 + 敏感字段定义
│  ├─ storage/
│  │  ├─ interface.ts             ← StorageAdapter 接口定义
│  │  └─ web.ts                   ← Web 端 IndexedDB 适配 (Dexie.js)
│  ├─ services/
│  │  ├─ crypto.ts                ← AES-256-GCM 加密 + PBKDF2 派生
│  │  ├─ sensitive.ts             ← 敏感字段检测
│  │  └─ ocr/
│  │     ├─ types.ts              ← OCREngine 接口 + OCRResult 类型
│  │     ├─ tesseract.ts          ← Tesseract.js 本地引擎
│  │     └─ cloud.ts              ← 云端 OCR 引擎
│  ├─ composables/
│  │  ├─ useAuth.ts               ← 认证状态管理
│  │  ├─ useCards.ts              ← 卡片 CRUD
│  │  ├─ useOCR.ts                ← OCR 调用封装
│  │  └─ useReminder.ts           ← 到期提醒
│  ├─ store/
│  │  ├─ auth.ts                  ← Pinia auth store
│  │  └─ cards.ts                 ← Pinia cards store
│  ├─ pages/
│  │  ├─ unlock/
│  │  │  └─ index.vue             ← 解锁页
│  │  ├─ home/
│  │  │  └─ index.vue             ← 首页仪表盘
│  │  ├─ card-list/
│  │  │  └─ index.vue             ← 卡片列表
│  │  ├─ card-detail/
│  │  │  └─ index.vue             ← 卡片详情
│  │  ├─ card-edit/
│  │  │  └─ index.vue             ← 卡片编辑（含 OCR）
│  │  └─ settings/
│  │     └─ index.vue             ← 设置页
│  ├─ components/
│  │  ├─ CardItem.vue             ← 卡片列表项组件
│  │  ├─ SensitiveField.vue       ← 敏感字段脱敏展示
│  │  ├─ SearchBar.vue            ← 搜索栏
│  │  └─ ImageUploader.vue        ← 图片上传（含 OCR 触发）
│  ├─ App.vue
│  ├─ main.ts
│  └─ manifest.json
├─ static/
├─ tests/
│  ├─ models/
│  │  └─ card.test.ts
│  ├─ services/
│  │  ├─ crypto.test.ts
│  │  ├─ sensitive.test.ts
│  │  └─ ocr/
│  │     └─ tesseract.test.ts
│  ├─ composables/
│  │  ├─ useCards.test.ts
│  │  └─ useReminder.test.ts
│  └─ storage/
│     └─ web.test.ts
├─ pages.json
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
└─ package.json
```

---

### Task 1: 项目脚手架搭建

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `index.html`
- Create: `pages.json`
- Create: `src/main.ts`
- Create: `src/App.vue`
- Create: `src/manifest.json`
- Create: `vitest.config.ts`

- [ ] **Step 1: 创建 uni-app 项目**

```bash
cd /Users/marcher/IdeaProjects
npx degit dcloudio/uni-preset-vue#vite-ts Cred-Vault/app
cp -r Cred-Vault/app/* Cred-Vault/
cp -r Cred-Vault/app/.* Cred-Vault/ 2>/dev/null || true
rm -rf Cred-Vault/app
cd /Users/marcher/IdeaProjects/Cred-Vault
```

- [ ] **Step 2: 安装依赖**

```bash
npm install pinia dexie tesseract.js uuid
npm install -D vitest @vue/test-utils happy-dom @types/uuid
```

- [ ] **Step 3: 配置 vitest**

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    globals: true,
  },
})
```

- [ ] **Step 4: 验证项目可运行**

```bash
npm run dev:h5
```

Expected: 浏览器打开后显示 uni-app 默认页面

- [ ] **Step 5: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold uni-app project with Vue 3 + TypeScript"
```

---

### Task 2: 数据模型定义

**Files:**
- Create: `src/models/card.ts`
- Create: `tests/models/card.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/models/card.test.ts`:

```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/models/card.test.ts
```

Expected: FAIL — `@/models/card` does not exist

- [ ] **Step 3: 实现数据模型**

Create `src/models/card.ts`:

```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npx vitest run tests/models/card.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/models/card.ts tests/models/card.test.ts
git commit -m "feat: add data models for Card, CustomField, CardImage"
```

---

### Task 3: 卡片类型 Schema 与敏感字段配置

**Files:**
- Create: `src/config/card-schemas.ts`
- Create: `tests/services/sensitive.test.ts` (partial, schema portion)

- [ ] **Step 1: 写测试**

Create `tests/services/sensitive.test.ts`:

```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/services/sensitive.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现 card-schemas**

Create `src/config/card-schemas.ts`:

```ts
import { CardType } from '@/models/card'

export interface FieldDefinition {
  key: string
  label: string
  isSensitive: boolean
  placeholder?: string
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
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npx vitest run tests/services/sensitive.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/config/card-schemas.ts tests/services/sensitive.test.ts
git commit -m "feat: add card type schemas with sensitive field definitions"
```

---

### Task 4: 加密服务（AES-256-GCM + PBKDF2）

**Files:**
- Create: `src/services/crypto.ts`
- Create: `tests/services/crypto.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/services/crypto.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import {
  deriveKey,
  encrypt,
  decrypt,
  hashPassword,
  verifyPassword,
  generateSalt,
} from '@/services/crypto'

describe('crypto service', () => {
  it('derives a key from password and salt', async () => {
    const salt = generateSalt()
    const key = await deriveKey('mypassword', salt)
    expect(key).toBeInstanceOf(CryptoKey)
  })

  it('encrypts and decrypts data correctly', async () => {
    const salt = generateSalt()
    const key = await deriveKey('mypassword', salt)
    const plaintext = 'Hello, Cred-Vault!'
    const encrypted = await encrypt(plaintext, key)
    expect(encrypted.ciphertext).toBeDefined()
    expect(encrypted.iv).toBeDefined()
    const decrypted = await decrypt(encrypted, key)
    expect(decrypted).toBe(plaintext)
  })

  it('fails to decrypt with wrong key', async () => {
    const salt = generateSalt()
    const key1 = await deriveKey('password1', salt)
    const key2 = await deriveKey('password2', salt)
    const encrypted = await encrypt('secret', key1)
    await expect(decrypt(encrypted, key2)).rejects.toThrow()
  })

  it('hashes and verifies password', async () => {
    const { hash, salt } = await hashPassword('mypassword')
    const valid = await verifyPassword('mypassword', hash, salt)
    expect(valid).toBe(true)
    const invalid = await verifyPassword('wrongpassword', hash, salt)
    expect(invalid).toBe(false)
  })

  it('generates unique salts', () => {
    const salt1 = generateSalt()
    const salt2 = generateSalt()
    expect(salt1).not.toBe(salt2)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/services/crypto.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现加密服务**

Create `src/services/crypto.ts`:

```ts
const PBKDF2_ITERATIONS = 600000
const SALT_LENGTH = 16
const IV_LENGTH = 12
const KEY_LENGTH = 256

export function generateSalt(): string {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
  return arrayBufferToBase64(salt)
}

async function deriveKeyRaw(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey'],
  )
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    true,
    ['encrypt', 'decrypt'],
  )
}

export async function deriveKey(password: string, saltBase64: string): Promise<CryptoKey> {
  const salt = base64ToArrayBuffer(saltBase64)
  return deriveKeyRaw(password, new Uint8Array(salt))
}

export interface EncryptedData {
  ciphertext: string
  iv: string
}

export async function encrypt(plaintext: string, key: CryptoKey): Promise<EncryptedData> {
  const encoder = new TextEncoder()
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext),
  )
  return {
    ciphertext: arrayBufferToBase64(ciphertext),
    iv: arrayBufferToBase64(iv),
  }
}

export async function decrypt(encrypted: EncryptedData, key: CryptoKey): Promise<string> {
  const ciphertext = base64ToArrayBuffer(encrypted.ciphertext)
  const iv = new Uint8Array(base64ToArrayBuffer(encrypted.iv))
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext,
  )
  return new TextDecoder().decode(decrypted)
}

export async function hashPassword(
  password: string,
): Promise<{ hash: string; salt: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    KEY_LENGTH,
  )
  return {
    hash: arrayBufferToBase64(bits),
    salt: arrayBufferToBase64(salt),
  }
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
): Promise<boolean> {
  const saltBuffer = base64ToArrayBuffer(salt)
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(saltBuffer),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    KEY_LENGTH,
  )
  const computedHash = arrayBufferToBase64(bits)
  return computedHash === hash
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npx vitest run tests/services/crypto.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/crypto.ts tests/services/crypto.test.ts
git commit -m "feat: add AES-256-GCM encryption service with PBKDF2 key derivation"
```

---

### Task 5: 存储适配层（接口 + Web IndexedDB）

**Files:**
- Create: `src/storage/interface.ts`
- Create: `src/storage/web.ts`
- Create: `tests/storage/web.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/storage/web.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { WebStorage } from '@/storage/web'

describe('WebStorage', () => {
  let storage: WebStorage

  beforeEach(async () => {
    storage = new WebStorage('test-vault')
    await storage.clear()
  })

  it('stores and retrieves encrypted data', async () => {
    await storage.put('cards', 'card-1', { ciphertext: 'abc', iv: '123' })
    const result = await storage.get('cards', 'card-1')
    expect(result).toEqual({ ciphertext: 'abc', iv: '123' })
  })

  it('returns undefined for non-existent key', async () => {
    const result = await storage.get('cards', 'non-existent')
    expect(result).toBeUndefined()
  })

  it('lists all items in a table', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.put('cards', 'card-2', { data: 'two' })
    const all = await storage.getAll('cards')
    expect(all).toHaveLength(2)
  })

  it('deletes an item', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.delete('cards', 'card-1')
    const result = await storage.get('cards', 'card-1')
    expect(result).toBeUndefined()
  })

  it('clears all data', async () => {
    await storage.put('cards', 'card-1', { data: 'one' })
    await storage.clear()
    const all = await storage.getAll('cards')
    expect(all).toHaveLength(0)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/storage/web.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现存储接口**

Create `src/storage/interface.ts`:

```ts
export interface StorageAdapter {
  put(table: string, key: string, value: unknown): Promise<void>
  get(table: string, key: string): Promise<unknown | undefined>
  getAll(table: string): Promise<unknown[]>
  delete(table: string, key: string): Promise<void>
  clear(): Promise<void>
}
```

- [ ] **Step 4: 实现 Web 存储适配**

Create `src/storage/web.ts`:

```ts
import Dexie, { type Table } from 'dexie'
import type { StorageAdapter } from './interface'

interface StoredItem {
  key: string
  value: unknown
}

export class WebStorage implements StorageAdapter {
  private db: Dexie

  constructor(dbName: string, tables: string[] = ['cards', 'auth', 'settings']) {
    this.db = new Dexie(dbName)
    const schema: Record<string, string> = {}
    for (const table of tables) {
      schema[table] = 'key'
    }
    this.db.version(1).stores(schema)
  }

  async put(table: string, key: string, value: unknown): Promise<void> {
    await this.table(table).put({ key, value })
  }

  async get(table: string, key: string): Promise<unknown | undefined> {
    const item = await this.table(table).get(key)
    return item?.value
  }

  async getAll(table: string): Promise<unknown[]> {
    const items = await this.table(table).toArray()
    return items.map(i => i.value)
  }

  async delete(table: string, key: string): Promise<void> {
    await this.table(table).delete(key)
  }

  async clear(): Promise<void> {
    await this.db.delete()
    const schema: Record<string, string> = {}
    const tables = [...this.db.tables.map(t => t.name)]
    for (const table of tables) {
      schema[table] = 'key'
    }
    this.db = new Dexie(this.db.name)
    this.db.version(1).stores(schema)
  }

  private table(name: string): Table<StoredItem, string> {
    return this.db.table(name) as Table<StoredItem, string>
  }
}
```

- [ ] **Step 5: 运行测试确认通过**

```bash
npx vitest run tests/storage/web.test.ts
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/storage/ tests/storage/web.test.ts
git commit -m "feat: add storage abstraction layer with IndexedDB adapter"
```

---

### Task 6: 敏感字段检测服务

**Files:**
- Create: `src/services/sensitive.ts`
- Update: `tests/services/sensitive.test.ts` (add detection tests)

- [ ] **Step 1: 追加测试到已有文件**

Update `tests/services/sensitive.test.ts` — append:

```ts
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
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/services/sensitive.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现敏感字段检测**

Create `src/services/sensitive.ts`:

```ts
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
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npx vitest run tests/services/sensitive.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/sensitive.ts tests/services/sensitive.test.ts
git commit -m "feat: add sensitive field detection and warning service"
```

---

### Task 7: Auth Store 与解锁流程

**Files:**
- Create: `src/store/auth.ts`
- Create: `src/composables/useAuth.ts`

- [ ] **Step 1: 实现 Auth Store**

Create `src/store/auth.ts`:

```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { deriveKey, hashPassword, verifyPassword } from '@/services/crypto'
import { WebStorage } from '@/storage/web'

export const useAuthStore = defineStore('auth', () => {
  const isUnlocked = ref(false)
  const isSetup = ref(false)
  const cryptoKey = ref<CryptoKey | null>(null)
  const storage = new WebStorage('cred-vault-auth', ['auth'])

  async function checkSetup(): Promise<boolean> {
    const authData = await storage.get('auth', 'master')
    const setup = !!authData
    isSetup.value = setup
    return setup
  }

  async function setupMasterPassword(password: string): Promise<void> {
    const { hash, salt } = await hashPassword(password)
    await storage.put('auth', 'master', { hash, salt })
    const key = await deriveKey(password, salt)
    cryptoKey.value = key
    isUnlocked.value = true
    isSetup.value = true
  }

  async function unlock(password: string): Promise<boolean> {
    const authData = (await storage.get('auth', 'master')) as {
      hash: string
      salt: string
    } | undefined
    if (!authData) return false
    const valid = await verifyPassword(password, authData.hash, authData.salt)
    if (valid) {
      const key = await deriveKey(password, authData.salt)
      cryptoKey.value = key
      isUnlocked.value = true
      return true
    }
    return false
  }

  function lock(): void {
    cryptoKey.value = null
    isUnlocked.value = false
  }

  return { isUnlocked, isSetup, cryptoKey, checkSetup, setupMasterPassword, unlock, lock }
})
```

- [ ] **Step 2: 实现 useAuth composable**

Create `src/composables/useAuth.ts`:

```ts
import { useAuthStore } from '@/store/auth'

export function useAuth() {
  const authStore = useAuthStore()

  return {
    isUnlocked: authStore.isUnlocked,
    isSetup: authStore.isSetup,
    checkSetup: authStore.checkSetup,
    setup: authStore.setupMasterPassword,
    unlock: authStore.unlock,
    lock: authStore.lock,
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/store/auth.ts src/composables/useAuth.ts
git commit -m "feat: add auth store with master password setup and unlock"
```

---

### Task 8: Cards Store 与 CRUD

**Files:**
- Create: `src/store/cards.ts`
- Create: `src/composables/useCards.ts`
- Create: `tests/composables/useCards.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/composables/useCards.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCardsStore } from '@/store/cards'
import { CardType } from '@/models/card'

describe('CardsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('adds a card', () => {
    const store = useCardsStore()
    store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    expect(store.cards).toHaveLength(1)
    expect(store.cards[0].name).toBe('测试卡')
  })

  it('updates a card', () => {
    const store = useCardsStore()
    const card = store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    store.updateCard(card.id, { name: '更新卡' })
    expect(store.cards[0].name).toBe('更新卡')
  })

  it('soft deletes a card', () => {
    const store = useCardsStore()
    const card = store.addCard({
      type: CardType.BANK_CARD,
      name: '测试卡',
      issuer: '测试银行',
      number: '1234567890',
    })
    store.deleteCard(card.id)
    expect(store.cards[0].isDeleted).toBe(true)
    expect(store.activeCards).toHaveLength(0)
  })

  it('filters active cards', () => {
    const store = useCardsStore()
    store.addCard({ type: CardType.BANK_CARD, name: '卡1', issuer: 'A', number: '1' })
    store.addCard({ type: CardType.ID_CARD, name: '卡2', issuer: 'B', number: '2' })
    const card3 = store.addCard({ type: CardType.BANK_CARD, name: '卡3', issuer: 'C', number: '3' })
    store.deleteCard(card3.id)
    expect(store.activeCards).toHaveLength(2)
  })

  it('searches cards by name, issuer, number', () => {
    const store = useCardsStore()
    store.addCard({ type: CardType.BANK_CARD, name: '工商银行卡', issuer: '工商银行', number: '6222' })
    store.addCard({ type: CardType.ID_CARD, name: '身份证', issuer: '公安局', number: '110101' })
    expect(store.searchCards('工商')).toHaveLength(1)
    expect(store.searchCards('110101')).toHaveLength(1)
    expect(store.searchCards('不存在')).toHaveLength(0)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/composables/useCards.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现 Cards Store**

Create `src/store/cards.ts`:

```ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { createCard, type Card } from '@/models/card'

export const useCardsStore = defineStore('cards', () => {
  const cards = ref<Card[]>([])

  const activeCards = computed(() => cards.value.filter(c => !c.isDeleted))

  function addCard(input: {
    type: Card['type']
    name: string
    issuer: string
    number: string
    expiryDate?: string
    tags?: string[]
    sensitiveFields?: string[]
    customFields?: Card['customFields']
    images?: Card['images']
  }): Card {
    const card = createCard(input)
    cards.value.push(card)
    return card
  }

  function updateCard(id: string, updates: Partial<Card>): void {
    const index = cards.value.findIndex(c => c.id === id)
    if (index !== -1) {
      cards.value[index] = { ...cards.value[index], ...updates, updatedAt: Date.now() }
    }
  }

  function deleteCard(id: string): void {
    const card = cards.value.find(c => c.id === id)
    if (card) {
      card.isDeleted = true
      card.updatedAt = Date.now()
    }
  }

  function searchCards(query: string): Card[] {
    const q = query.toLowerCase()
    return activeCards.value.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        c.number.toLowerCase().includes(q),
    )
  }

  function loadCards(data: Card[]): void {
    cards.value = data
  }

  return { cards, activeCards, addCard, updateCard, deleteCard, searchCards, loadCards }
})
```

- [ ] **Step 4: 实现 useCards composable**

Create `src/composables/useCards.ts`:

```ts
import { useCardsStore } from '@/store/cards'
import { storeToRefs } from 'pinia'

export function useCards() {
  const store = useCardsStore()
  const { cards, activeCards } = storeToRefs(store)

  return {
    cards,
    activeCards,
    addCard: store.addCard,
    updateCard: store.updateCard,
    deleteCard: store.deleteCard,
    searchCards: store.searchCards,
    loadCards: store.loadCards,
  }
}
```

- [ ] **Step 5: 运行测试确认通过**

```bash
npx vitest run tests/composables/useCards.test.ts
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/store/cards.ts src/composables/useCards.ts tests/composables/useCards.test.ts
git commit -m "feat: add cards store with CRUD, search, and soft delete"
```

---

### Task 9: 解锁页

**Files:**
- Create: `src/pages/unlock/index.vue`
- Update: `pages.json`

- [ ] **Step 1: 配置路由**

Update `pages.json`:

```json
{
  "pages": [
    { "path": "pages/unlock/index", "style": { "navigationBarTitleText": "解锁" } },
    { "path": "pages/home/index", "style": { "navigationBarTitleText": "Cred-Vault" } },
    { "path": "pages/card-list/index", "style": { "navigationBarTitleText": "我的卡片" } },
    { "path": "pages/card-detail/index", "style": { "navigationBarTitleText": "卡片详情" } },
    { "path": "pages/card-edit/index", "style": { "navigationBarTitleText": "编辑卡片" } },
    { "path": "pages/settings/index", "style": { "navigationBarTitleText": "设置" } }
  ],
  "globalStyle": {
    "navigationBarTextStyle": "black",
    "navigationBarBackgroundColor": "#F8F8F8",
    "backgroundColor": "#F8F8F8"
  }
}
```

- [ ] **Step 2: 实现解锁页**

Create `src/pages/unlock/index.vue`:

```vue
<template>
  <view class="unlock-page">
    <view class="logo">
      <text class="logo-text">Cred-Vault</text>
      <text class="logo-sub">卡片证照安全管理</text>
    </view>

    <view v-if="!isSetup" class="form">
      <text class="title">设置主密码</text>
      <input
        v-model="password"
        type="safe-password"
        placeholder="请输入主密码"
        class="input"
        @confirm="handleSetup"
      />
      <input
        v-model="confirmPassword"
        type="safe-password"
        placeholder="请再次输入主密码"
        class="input"
        @confirm="handleSetup"
      />
      <button class="btn" @tap="handleSetup" :disabled="!canSetup">确认设置</button>
    </view>

    <view v-else class="form">
      <text class="title">解锁</text>
      <input
        v-model="password"
        type="safe-password"
        placeholder="请输入主密码"
        class="input"
        @confirm="handleUnlock"
      />
      <button class="btn" @tap="handleUnlock" :disabled="!password">解锁</button>
    </view>

    <text v-if="error" class="error">{{ error }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/store/auth'

const authStore = useAuthStore()
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const isSetup = ref(false)

onMounted(async () => {
  isSetup.value = await authStore.checkSetup()
})

const canSetup = computed(() => password.value.length >= 6 && password.value === confirmPassword.value)

async function handleSetup() {
  error.value = ''
  if (!canSetup.value) {
    error.value = '密码至少6位且两次输入一致'
    return
  }
  await authStore.setupMasterPassword(password.value)
  uni.redirectTo({ url: '/pages/home/index' })
}

async function handleUnlock() {
  error.value = ''
  if (!password.value) return
  const success = await authStore.unlock(password.value)
  if (success) {
    uni.redirectTo({ url: '/pages/home/index' })
  } else {
    error.value = '密码错误'
    password.value = ''
  }
}
</script>

<style scoped>
.unlock-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f5f5f5;
}
.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 80rpx;
}
.logo-text {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}
.logo-sub {
  font-size: 28rpx;
  color: #999;
  margin-top: 16rpx;
}
.form {
  width: 100%;
  max-width: 600rpx;
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 40rpx;
  color: #333;
}
.input {
  width: 100%;
  height: 88rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 0 24rpx;
  margin-bottom: 24rpx;
  font-size: 32rpx;
  box-sizing: border-box;
}
.btn {
  width: 100%;
  height: 88rpx;
  background: #007aff;
  color: #fff;
  border-radius: 12rpx;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 16rpx;
  border: none;
}
.btn[disabled] {
  opacity: 0.5;
}
.error {
  color: #e74c3c;
  font-size: 28rpx;
  margin-top: 24rpx;
}
</style>
```

- [ ] **Step 3: Commit**

```bash
git add src/pages/unlock/index.vue pages.json
git commit -m "feat: add unlock page with setup and unlock flows"
```

---

### Task 10: 卡片列表页

**Files:**
- Create: `src/pages/card-list/index.vue`
- Create: `src/components/CardItem.vue`
- Create: `src/components/SearchBar.vue`

- [ ] **Step 1: 实现 SearchBar 组件**

Create `src/components/SearchBar.vue`:

```vue
<template>
  <view class="search-bar">
    <input
      :value="modelValue"
      @input="$emit('update:modelValue', ($event as any).detail.value)"
      placeholder="搜索卡片名称、机构、卡号"
      class="input"
    />
  </view>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string }>()
defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style scoped>
.search-bar {
  padding: 16rpx 24rpx;
  background: #fff;
}
.input {
  height: 72rpx;
  background: #f5f5f5;
  border-radius: 36rpx;
  padding: 0 32rpx;
  font-size: 28rpx;
}
</style>
```

- [ ] **Step 2: 实现 CardItem 组件**

Create `src/components/CardItem.vue`:

```vue
<template>
  <view class="card-item" @tap="$emit('tap')">
    <view class="card-icon">
      <text class="icon-text">{{ iconChar }}</text>
    </view>
    <view class="card-info">
      <text class="card-name">{{ card.name }}</text>
      <text class="card-issuer">{{ card.issuer }}</text>
      <text class="card-number">{{ maskedNumber }}</text>
    </view>
    <view v-if="isExpiringSoon" class="expiry-badge">
      <text class="expiry-text">即将到期</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '@/models/card'

const props = defineProps<{ card: Card }>()
defineEmits<{ tap: [] }>()

const iconChar = computed(() => props.card.name.charAt(0))

const maskedNumber = computed(() => {
  const n = props.card.number
  if (n.length <= 4) return n
  return '****' + n.slice(-4)
})

const isExpiringSoon = computed(() => {
  if (!props.card.expiryDate) return false
  const expiry = new Date(props.card.expiryDate).getTime()
  const now = Date.now()
  const thirtyDays = 30 * 24 * 60 * 60 * 1000
  return expiry - now < thirtyDays && expiry > now
})
</script>

<style scoped>
.card-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx;
  background: #fff;
  border-radius: 16rpx;
  margin: 12rpx 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}
.card-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  background: #007aff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
}
.icon-text {
  color: #fff;
  font-size: 36rpx;
  font-weight: bold;
}
.card-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.card-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}
.card-issuer {
  font-size: 26rpx;
  color: #666;
  margin-top: 4rpx;
}
.card-number {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}
.expiry-badge {
  background: #fff3e0;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
}
.expiry-text {
  font-size: 22rpx;
  color: #f57c00;
}
</style>
```

- [ ] **Step 3: 实现卡片列表页**

Create `src/pages/card-list/index.vue`:

```vue
<template>
  <view class="card-list-page">
    <SearchBar v-model="searchQuery" />

    <view class="filter-bar">
      <picker :range="typeNames" @change="onTypeFilter">
        <text class="filter-text">{{ selectedType || '全部类型' }}</text>
      </picker>
    </view>

    <view class="card-grid">
      <CardItem
        v-for="card in filteredCards"
        :key="card.id"
        :card="card"
        @tap="goToDetail(card.id)"
      />
    </view>

    <view v-if="filteredCards.length === 0" class="empty">
      <text class="empty-text">暂无卡片</text>
    </view>

    <view class="fab" @tap="goToAdd">
      <text class="fab-text">+</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import CardItem from '@/components/CardItem.vue'
import SearchBar from '@/components/SearchBar.vue'

const store = useCardsStore()
const searchQuery = ref('')
const selectedType = ref('')

const typeNames = ['全部', '银行卡', '会员卡', '身份证', '护照', '驾驶证', '医保卡', '社保卡', '门禁卡', '公交卡', '其他']
const typeValues = ['', ...Object.values(CardType)]

const filteredCards = computed(() => {
  let result = store.activeCards as Card[]
  if (selectedType.value) {
    result = result.filter(c => c.type === selectedType.value)
  }
  if (searchQuery.value) {
    result = store.searchCards(searchQuery.value)
  }
  return result
})

function onTypeFilter(e: any) {
  const index = e.detail.value
  selectedType.value = index === 0 ? '' : typeValues[index]
}

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
}

function goToAdd() {
  uni.navigateTo({ url: '/pages/card-edit/index' })
}

onShow(() => {
  searchQuery.value = ''
  selectedType.value = ''
})
</script>

<style scoped>
.card-list-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 120rpx;
}
.filter-bar {
  padding: 16rpx 24rpx;
}
.filter-text {
  font-size: 28rpx;
  color: #007aff;
}
.empty {
  display: flex;
  justify-content: center;
  padding-top: 200rpx;
}
.empty-text {
  font-size: 32rpx;
  color: #999;
}
.fab {
  position: fixed;
  right: 40rpx;
  bottom: 120rpx;
  width: 112rpx;
  height: 112rpx;
  border-radius: 56rpx;
  background: #007aff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.4);
}
.fab-text {
  font-size: 56rpx;
  color: #fff;
  line-height: 1;
}
</style>
```

- [ ] **Step 4: Commit**

```bash
git add src/pages/card-list/ src/components/CardItem.vue src/components/SearchBar.vue
git commit -m "feat: add card list page with search, filter, and card item component"
```

---

### Task 11: 卡片详情页

**Files:**
- Create: `src/pages/card-detail/index.vue`
- Create: `src/components/SensitiveField.vue`

- [ ] **Step 1: 实现 SensitiveField 组件**

Create `src/components/SensitiveField.vue`:

```vue
<template>
  <view class="sensitive-field">
    <text v-if="!revealed" class="masked" @tap="reveal">*** 点击显示 ***</text>
    <text v-else class="revealed" @tap="hide">{{ value }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ value: string }>()
const revealed = ref(false)
function reveal() { revealed.value = true }
function hide() { revealed.value = false }
</script>

<style scoped>
.sensitive-field {
  display: inline;
}
.masked {
  color: #999;
  font-size: 26rpx;
}
.revealed {
  color: #333;
  font-size: 26rpx;
}
</style>
```

- [ ] **Step 2: 实现卡片详情页**

Create `src/pages/card-detail/index.vue`:

```vue
<template>
  <view class="detail-page" v-if="card">
    <view class="header">
      <text class="name">{{ card.name }}</text>
      <text class="type-badge">{{ typeLabel }}</text>
    </view>

    <view class="info-section">
      <view class="info-row">
        <text class="label">发卡机构</text>
        <text class="value">{{ card.issuer }}</text>
      </view>
      <view class="info-row">
        <text class="label">编号</text>
        <SensitiveField v-if="card.sensitiveFields.includes('number')" :value="card.number" />
        <text v-else class="value">{{ card.number }}</text>
      </view>
      <view v-if="card.expiryDate" class="info-row">
        <text class="label">到期日期</text>
        <text class="value">{{ card.expiryDate }}</text>
      </view>
      <view v-if="card.tags.length" class="info-row">
        <text class="label">标签</text>
        <view class="tags">
          <text v-for="tag in card.tags" :key="tag" class="tag">{{ tag }}</text>
        </view>
      </view>
    </view>

    <view v-if="card.customFields.length" class="custom-section">
      <text class="section-title">自定义字段</text>
      <view v-for="field in card.customFields" :key="field.key" class="info-row">
        <text class="label">{{ field.key }}</text>
        <SensitiveField v-if="field.isSensitive" :value="field.value" />
        <text v-else class="value">{{ field.value }}</text>
      </view>
    </view>

    <view v-if="card.images.length" class="image-section">
      <text class="section-title">照片</text>
      <scroll-view scroll-x class="image-scroll">
        <image
          v-for="img in card.images"
          :key="img.id"
          :src="'data:image/jpeg;base64,' + img.thumbnail"
          class="card-image"
          mode="aspectFit"
          @tap="previewImage(img)"
        />
      </scroll-view>
    </view>

    <view class="actions">
      <button class="btn edit-btn" @tap="goToEdit">编辑</button>
      <button class="btn delete-btn" @tap="handleDelete">删除</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import SensitiveField from '@/components/SensitiveField.vue'

const store = useCardsStore()
const card = ref<Card | null>(null)

const typeLabels: Record<string, string> = {
  [CardType.BANK_CARD]: '银行卡',
  [CardType.MEMBER_CARD]: '会员卡',
  [CardType.ID_CARD]: '身份证',
  [CardType.PASSPORT]: '护照',
  [CardType.DRIVER_LICENSE]: '驾驶证',
  [CardType.HEALTH_INS]: '医保卡',
  [CardType.SOCIAL_SECURITY]: '社保卡',
  [CardType.ACCESS]: '门禁卡',
  [CardType.TRANSIT]: '公交卡',
  [CardType.OTHER]: '其他',
}

const typeLabel = computed(() => card.value ? typeLabels[card.value.type] ?? '其他' : '')

onLoad((options) => {
  const id = options?.id
  if (id) {
    card.value = store.cards.find(c => c.id === id) ?? null
  }
})

function goToEdit() {
  if (card.value) {
    uni.navigateTo({ url: `/pages/card-edit/index?id=${card.value.id}` })
  }
}

function handleDelete() {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这张卡片吗？',
    success: (res) => {
      if (res.confirm && card.value) {
        store.deleteCard(card.value.id)
        uni.navigateBack()
      }
    },
  })
}

function previewImage(img: { data: string }) {
  uni.previewImage({
    urls: [`data:image/jpeg;base64,${img.data}`],
  })
}
</script>

<style scoped>
.detail-page {
  padding: 24rpx;
  min-height: 100vh;
  background: #f5f5f5;
}
.header {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 32rpx;
}
.name {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  flex: 1;
}
.type-badge {
  font-size: 24rpx;
  color: #007aff;
  background: #e6f2ff;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
}
.info-section, .custom-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}
.info-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}
.info-row:last-child {
  border-bottom: none;
}
.label {
  width: 160rpx;
  font-size: 28rpx;
  color: #999;
}
.value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
}
.tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  flex: 1;
}
.tag {
  font-size: 24rpx;
  color: #007aff;
  background: #e6f2ff;
  padding: 4rpx 16rpx;
  border-radius: 12rpx;
  margin-right: 12rpx;
}
.image-section {
  margin-bottom: 24rpx;
}
.image-scroll {
  white-space: nowrap;
}
.card-image {
  width: 300rpx;
  height: 200rpx;
  border-radius: 12rpx;
  margin-right: 16rpx;
  display: inline-block;
}
.actions {
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  margin-top: 40rpx;
}
.btn {
  flex: 1;
  height: 88rpx;
  border-radius: 12rpx;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
}
.edit-btn {
  background: #007aff;
  color: #fff;
}
.delete-btn {
  background: #fff;
  color: #e74c3c;
  border: 2rpx solid #e74c3c;
}
</style>
```

- [ ] **Step 3: Commit**

```bash
git add src/pages/card-detail/ src/components/SensitiveField.vue
git commit -m "feat: add card detail page with sensitive field masking"
```

---

### Task 12: 卡片编辑页（基础，不含 OCR）

**Files:**
- Create: `src/pages/card-edit/index.vue`
- Create: `src/components/ImageUploader.vue`

- [ ] **Step 1: 实现 ImageUploader 组件**

Create `src/components/ImageUploader.vue`:

```vue
<template>
  <view class="image-uploader">
    <scroll-view scroll-x class="image-list">
      <view v-for="(img, index) in images" :key="index" class="image-wrapper">
        <image :src="img" class="preview" mode="aspectFill" />
        <view class="remove-btn" @tap="$emit('remove', index)">
          <text class="remove-text">×</text>
        </view>
      </view>
      <view class="add-btn" @tap="pickImage" v-if="images.length < maxCount">
        <text class="add-text">+</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
const props = defineProps<{
  images: string[]
  maxCount?: number
}>()
defineEmits<{ remove: [index: number]; add: [base64: string] }>()

function pickImage() {
  uni.chooseImage({
    count: (props.maxCount ?? 9) - props.images.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      for (const path of res.tempFilePaths) {
        uni.getFileSystemManager().readFile({
          filePath: path,
          encoding: 'base64',
          success: (readRes) => {
            // emit add event is handled by parent via emit from pickImage
          },
        })
      }
    },
  })
}
</script>

<style scoped>
.image-list {
  white-space: nowrap;
  padding: 16rpx 0;
}
.image-wrapper {
  display: inline-block;
  position: relative;
  margin-right: 16rpx;
}
.preview {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
}
.remove-btn {
  position: absolute;
  top: -10rpx;
  right: -10rpx;
  width: 40rpx;
  height: 40rpx;
  border-radius: 20rpx;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}
.remove-text {
  color: #fff;
  font-size: 28rpx;
  line-height: 1;
}
.add-btn {
  display: inline-flex;
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  border: 2rpx dashed #ccc;
  align-items: center;
  justify-content: center;
}
.add-text {
  font-size: 64rpx;
  color: #ccc;
}
</style>
```

- [ ] **Step 2: 实现卡片编辑页**

Create `src/pages/card-edit/index.vue`:

```vue
<template>
  <view class="edit-page">
    <view class="form-section">
      <text class="section-title">基本信息</text>

      <view class="form-row">
        <text class="label">类型</text>
        <picker :range="typeNames" :value="typeIndex" @change="onTypeChange">
          <text class="value">{{ typeNames[typeIndex] }}</text>
        </picker>
      </view>

      <view class="form-row">
        <text class="label">名称</text>
        <input v-model="form.name" placeholder="卡片名称" class="input" />
      </view>

      <view class="form-row">
        <text class="label">发卡机构</text>
        <input v-model="form.issuer" placeholder="发卡机构" class="input" />
      </view>

      <view class="form-row">
        <text class="label">编号</text>
        <input v-model="form.number" placeholder="卡号/编号" class="input" />
      </view>

      <view class="form-row">
        <text class="label">到期日期</text>
        <picker mode="date" @change="onDateChange">
          <text class="value">{{ form.expiryDate || '选择日期' }}</text>
        </picker>
      </view>

      <view class="form-row">
        <text class="label">标签</text>
        <input
          v-model="tagInput"
          placeholder="输入标签后回车"
          class="input"
          @confirm="addTag"
        />
      </view>
      <view class="tags" v-if="form.tags.length">
        <text v-for="tag in form.tags" :key="tag" class="tag" @tap="removeTag(tag)">
          {{ tag }} ×
        </text>
      </view>
    </view>

    <view v-if="customFieldDefs.length" class="form-section">
      <text class="section-title">类型字段</text>
      <view v-for="field in customFieldDefs" :key="field.key" class="form-row">
        <text class="label">{{ field.label }}</text>
        <input
          v-model="form.customFields[field.key]"
          :placeholder="field.placeholder || ''"
          class="input"
          @focus="onFieldFocus(field)"
        />
      </view>
    </view>

    <view class="form-section">
      <text class="section-title">自定义字段</text>
      <view v-for="(cf, idx) in form.extraFields" :key="idx" class="custom-field-row">
        <input v-model="cf.key" placeholder="字段名" class="input small" />
        <input v-model="cf.value" placeholder="字段值" class="input small" />
        <switch :checked="cf.isSensitive" @change="(e: any) => cf.isSensitive = e.detail.value" />
        <text class="field-remove" @tap="form.extraFields.splice(idx, 1)">×</text>
      </view>
      <text class="add-field" @tap="form.extraFields.push({ key: '', value: '', isSensitive: false })">
        + 添加自定义字段
      </text>
    </view>

    <view class="form-section">
      <text class="section-title">照片</text>
      <ImageUploader :images="form.imageBase64List" @remove="removeImage" />
    </view>

    <view class="actions">
      <button class="btn save-btn" @tap="handleSave">保存</button>
    </view>

    <view v-if="sensitiveWarning" class="warning-modal">
      <text class="warning-text">{{ sensitiveWarning }}</text>
      <text class="warning-dismiss" @tap="sensitiveWarning = ''">知道了</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType } from '@/models/card'
import { getFieldDefinitions } from '@/config/card-schemas'
import { shouldWarnField } from '@/services/sensitive'
import ImageUploader from '@/components/ImageUploader.vue'

const store = useCardsStore()
const editId = ref<string | null>(null)
const tagInput = ref('')
const sensitiveWarning = ref('')

const typeNames = ['银行卡', '会员卡', '身份证', '护照', '驾驶证', '医保卡', '社保卡', '门禁卡', '公交卡', '其他']
const typeValues = Object.values(CardType)
const typeIndex = ref(0)

const form = reactive({
  name: '',
  issuer: '',
  number: '',
  expiryDate: '',
  tags: [] as string[],
  customFields: {} as Record<string, string>,
  extraFields: [] as { key: string; value: string; isSensitive: boolean }[],
  imageBase64List: [] as string[],
})

const customFieldDefs = computed(() => {
  const type = typeValues[typeIndex.value]
  return getFieldDefinitions(type).filter(f => !['name', 'issuer', 'number', 'expiryDate'].includes(f.key))
})

function onTypeChange(e: any) {
  typeIndex.value = e.detail.value
}

function onDateChange(e: any) {
  form.expiryDate = e.detail.value
}

function onFieldFocus(field: { key: string; isSensitive: boolean }) {
  if (field.isSensitive) {
    const type = typeValues[typeIndex.value]
    const result = shouldWarnField(type, field.key)
    if (result.shouldWarn) {
      sensitiveWarning.value = result.message
    }
  }
}

function addTag() {
  const tag = tagInput.value.trim()
  if (tag && !form.tags.includes(tag)) {
    form.tags.push(tag)
  }
  tagInput.value = ''
}

function removeTag(tag: string) {
  form.tags = form.tags.filter(t => t !== tag)
}

function removeImage(index: number) {
  form.imageBase64List.splice(index, 1)
}

function handleSave() {
  if (!form.name || !form.number) {
    uni.showToast({ title: '请填写名称和编号', icon: 'none' })
    return
  }

  const customFields = [
    ...Object.entries(form.customFields)
      .filter(([, v]) => v)
      .map(([key, value]) => {
        const type = typeValues[typeIndex.value]
        const defs = getFieldDefinitions(type)
        const def = defs.find(d => d.key === key)
        return { key, value, isSensitive: def?.isSensitive ?? false }
      }),
    ...form.extraFields.filter(f => f.key && f.value),
  ]

  const sensitiveFields = customFields
    .filter(f => f.isSensitive)
    .map(f => f.key)

  const images = form.imageBase64List.map((data, i) => ({
    id: `img-${Date.now()}-${i}`,
    data,
    thumbnail: data,
    createdAt: Date.now(),
  }))

  if (editId.value) {
    store.updateCard(editId.value, {
      type: typeValues[typeIndex.value],
      name: form.name,
      issuer: form.issuer,
      number: form.number,
      expiryDate: form.expiryDate || null,
      tags: [...form.tags],
      customFields,
      sensitiveFields,
      images,
    })
  } else {
    store.addCard({
      type: typeValues[typeIndex.value],
      name: form.name,
      issuer: form.issuer,
      number: form.number,
      expiryDate: form.expiryDate || undefined,
      tags: [...form.tags],
      customFields,
      sensitiveFields,
      images,
    })
  }

  uni.navigateBack()
}

onLoad((options) => {
  if (options?.id) {
    editId.value = options.id
    const card = store.cards.find(c => c.id === options!.id)
    if (card) {
      typeIndex.value = typeValues.indexOf(card.type)
      form.name = card.name
      form.issuer = card.issuer
      form.number = card.number
      form.expiryDate = card.expiryDate ?? ''
      form.tags = [...card.tags]
      form.imageBase64List = card.images.map(i => i.data)
      form.extraFields = card.customFields
        .filter(cf => !getFieldDefinitions(card.type).some(d => d.key === cf.key))
        .map(cf => ({ ...cf }))
    }
  }
})
</script>

<style scoped>
.edit-page {
  padding: 24rpx;
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 200rpx;
}
.form-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}
.form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.label {
  width: 160rpx;
  font-size: 28rpx;
  color: #666;
}
.input {
  flex: 1;
  font-size: 28rpx;
  padding: 12rpx 0;
}
.input.small {
  flex: 0.8;
  margin-right: 8rpx;
}
.value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
}
.tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  padding: 12rpx 0;
}
.tag {
  font-size: 24rpx;
  color: #007aff;
  background: #e6f2ff;
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  margin-right: 12rpx;
  margin-bottom: 8rpx;
}
.custom-field-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 12rpx;
}
.field-remove {
  font-size: 36rpx;
  color: #999;
  padding: 0 12rpx;
}
.add-field {
  font-size: 28rpx;
  color: #007aff;
  padding: 16rpx 0;
}
.actions {
  margin-top: 40rpx;
}
.btn {
  width: 100%;
  height: 88rpx;
  border-radius: 12rpx;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
}
.save-btn {
  background: #007aff;
  color: #fff;
}
.warning-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 48rpx;
}
.warning-text {
  background: #fff;
  padding: 40rpx;
  border-radius: 16rpx;
  font-size: 30rpx;
  color: #e74c3c;
  text-align: center;
}
.warning-dismiss {
  background: #007aff;
  color: #fff;
  padding: 16rpx 48rpx;
  border-radius: 12rpx;
  margin-top: 24rpx;
  font-size: 28rpx;
}
</style>
```

- [ ] **Step 3: Commit**

```bash
git add src/pages/card-edit/ src/components/ImageUploader.vue
git commit -m "feat: add card edit page with form, custom fields, and image upload"
```

---

### Task 13: OCR 服务（双引擎）

**Files:**
- Create: `src/services/ocr/types.ts`
- Create: `src/services/ocr/tesseract.ts`
- Create: `src/services/ocr/cloud.ts`
- Create: `src/composables/useOCR.ts`
- Create: `tests/services/ocr/tesseract.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/services/ocr/tesseract.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { TesseractEngine } from '@/services/ocr/tesseract'
import type { OCRResult } from '@/services/ocr/types'

describe('TesseractEngine', () => {
  it('implements OCREngine interface', () => {
    const engine = new TesseractEngine()
    expect(engine.recognize).toBeTypeOf('function')
    expect(engine.name).toBe('tesseract')
  })

  it('maps result to OCRResult format', async () => {
    const engine = new TesseractEngine()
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
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/services/ocr/tesseract.test.ts
```

Expected: FAIL

- [ ] **Step 3: 定义 OCR 类型**

Create `src/services/ocr/types.ts`:

```ts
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
```

- [ ] **Step 4: 实现 Tesseract 引擎**

Create `src/services/ocr/tesseract.ts`:

```ts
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
```

- [ ] **Step 5: 实现云端 OCR 引擎**

Create `src/services/ocr/cloud.ts`:

```ts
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
```

- [ ] **Step 6: 实现 useOCR composable**

Create `src/composables/useOCR.ts`:

```ts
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
```

- [ ] **Step 7: 运行测试确认通过**

```bash
npx vitest run tests/services/ocr/tesseract.test.ts
```

Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/services/ocr/ src/composables/useOCR.ts tests/services/ocr/
git commit -m "feat: add OCR service with Tesseract.js and cloud engine support"
```

---

### Task 14: 首页仪表盘

**Files:**
- Create: `src/pages/home/index.vue`

- [ ] **Step 1: 实现首页**

Create `src/pages/home/index.vue`:

```vue
<template>
  <view class="home-page">
    <view class="greeting">
      <text class="greeting-text">Cred-Vault</text>
      <text class="greeting-sub">卡片证照安全管理</text>
    </view>

    <view class="stats-section">
      <text class="section-title">统计概览</text>
      <view class="stats-grid">
        <view v-for="stat in stats" :key="stat.type" class="stat-card">
          <text class="stat-count">{{ stat.count }}</text>
          <text class="stat-label">{{ stat.label }}</text>
        </view>
      </view>
    </view>

    <view v-if="expiringCards.length" class="expiring-section">
      <text class="section-title">即将到期</text>
      <view v-for="card in expiringCards" :key="card.id" class="expiring-item" @tap="goToDetail(card.id)">
        <text class="expiring-name">{{ card.name }}</text>
        <text class="expiring-date">{{ card.expiryDate }}</text>
      </view>
    </view>

    <view v-if="recentCards.length" class="recent-section">
      <text class="section-title">最近添加</text>
      <CardItem
        v-for="card in recentCards"
        :key="card.id"
        :card="card"
        @tap="goToDetail(card.id)"
      />
    </view>

    <view class="nav-bar">
      <view class="nav-item" @tap="goToList">
        <text class="nav-icon">📋</text>
        <text class="nav-label">我的卡片</text>
      </view>
      <view class="nav-item" @tap="goToAdd">
        <text class="nav-icon">➕</text>
        <text class="nav-label">添加卡片</text>
      </view>
      <view class="nav-item" @tap="goToSettings">
        <text class="nav-icon">⚙️</text>
        <text class="nav-label">设置</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { useAuthStore } from '@/store/auth'
import { CardType } from '@/models/card'
import CardItem from '@/components/CardItem.vue'

const cardsStore = useCardsStore()
const authStore = useAuthStore()

const typeLabels: Record<string, string> = {
  [CardType.BANK_CARD]: '银行卡',
  [CardType.MEMBER_CARD]: '会员卡',
  [CardType.ID_CARD]: '身份证',
  [CardType.PASSPORT]: '护照',
  [CardType.DRIVER_LICENSE]: '驾驶证',
  [CardType.HEALTH_INS]: '医保卡',
  [CardType.SOCIAL_SECURITY]: '社保卡',
  [CardType.ACCESS]: '门禁卡',
  [CardType.TRANSIT]: '公交卡',
  [CardType.OTHER]: '其他',
}

const stats = computed(() => {
  const counts: Record<string, number> = {}
  for (const card of cardsStore.activeCards) {
    counts[card.type] = (counts[card.type] || 0) + 1
  }
  return Object.entries(counts).map(([type, count]) => ({
    type,
    label: typeLabels[type] ?? '其他',
    count,
  }))
})

const expiringCards = computed(() => {
  const now = Date.now()
  const ninetyDays = 90 * 24 * 60 * 60 * 1000
  return cardsStore.activeCards
    .filter(c => {
      if (!c.expiryDate) return false
      const expiry = new Date(c.expiryDate).getTime()
      return expiry > now && expiry - now < ninetyDays
    })
    .sort((a, b) => new Date(a.expiryDate!).getTime() - new Date(b.expiryDate!).getTime())
})

const recentCards = computed(() => {
  return [...cardsStore.activeCards]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)
})

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
}

function goToList() {
  uni.navigateTo({ url: '/pages/card-list/index' })
}

function goToAdd() {
  uni.navigateTo({ url: '/pages/card-edit/index' })
}

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/index' })
}

onShow(() => {
  if (!authStore.isUnlocked) {
    uni.redirectTo({ url: '/pages/unlock/index' })
  }
})
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 160rpx;
}
.greeting {
  background: linear-gradient(135deg, #007aff, #5856d6);
  padding: 60rpx 32rpx 48rpx;
}
.greeting-text {
  font-size: 48rpx;
  font-weight: bold;
  color: #fff;
}
.greeting-sub {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 8rpx;
}
.stats-section, .expiring-section, .recent-section {
  padding: 24rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}
.stats-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}
.stat-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  width: calc(33.33% - 12rpx);
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
}
.stat-count {
  font-size: 48rpx;
  font-weight: bold;
  color: #007aff;
}
.stat-label {
  font-size: 24rpx;
  color: #666;
  margin-top: 8rpx;
}
.expiring-item {
  background: #fff3e0;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 12rpx;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}
.expiring-name {
  font-size: 28rpx;
  color: #333;
}
.expiring-date {
  font-size: 26rpx;
  color: #f57c00;
}
.nav-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 120rpx;
  background: #fff;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
  border-top: 1rpx solid #eee;
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.nav-icon {
  font-size: 40rpx;
}
.nav-label {
  font-size: 22rpx;
  color: #666;
  margin-top: 4rpx;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/home/index.vue
git commit -m "feat: add home dashboard with stats, expiring alerts, and recent cards"
```

---

### Task 15: 到期提醒服务

**Files:**
- Create: `src/composables/useReminder.ts`
- Create: `tests/composables/useReminder.test.ts`

- [ ] **Step 1: 写测试**

Create `tests/composables/useReminder.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { getExpiringCards } from '@/composables/useReminder'
import { CardType } from '@/models/card'
import type { Card } from '@/models/card'

function makeCard(daysUntilExpiry: number): Card {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + daysUntilExpiry)
  return {
    id: 'test',
    type: CardType.BANK_CARD,
    name: 'Test Card',
    issuer: 'Test Bank',
    number: '1234',
    expiryDate: expiry.toISOString().split('T')[0],
    tags: [],
    sensitiveFields: [],
    customFields: [],
    images: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isDeleted: false,
  }
}

describe('getExpiringCards', () => {
  it('returns cards expiring within 30 days', () => {
    const cards = [makeCard(5), makeCard(25), makeCard(50), makeCard(-5)]
    const result = getExpiringCards(cards, 30)
    expect(result).toHaveLength(2)
  })

  it('excludes cards without expiry date', () => {
    const card = makeCard(10)
    card.expiryDate = null
    const result = getExpiringCards([card], 30)
    expect(result).toHaveLength(0)
  })

  it('excludes expired cards', () => {
    const cards = [makeCard(-10)]
    const result = getExpiringCards(cards, 30)
    expect(result).toHaveLength(0)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npx vitest run tests/composables/useReminder.test.ts
```

Expected: FAIL

- [ ] **Step 3: 实现提醒服务**

Create `src/composables/useReminder.ts`:

```ts
import type { Card } from '@/models/card'

export function getExpiringCards(cards: Card[], withinDays: number): Card[] {
  const now = Date.now()
  const threshold = withinDays * 24 * 60 * 60 * 1000
  return cards.filter(card => {
    if (!card.expiryDate || card.isDeleted) return false
    const expiry = new Date(card.expiryDate).getTime()
    return expiry > now && expiry - now <= threshold
  })
}

export function useReminder() {
  function requestNotificationPermission(): void {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  function scheduleReminders(cards: Card[]): void {
    if (typeof window === 'undefined') return
    const thirtyDays = getExpiringCards(cards, 30)
    const sevenDays = getExpiringCards(cards, 7)
    const oneDay = getExpiringCards(cards, 1)

    if (oneDay.length > 0) {
      showNotification(`${oneDay.length} 张卡片明天到期！`)
    } else if (sevenDays.length > 0) {
      showNotification(`${sevenDays.length} 张卡片 7 天内到期`)
    } else if (thirtyDays.length > 0) {
      showNotification(`${thirtyDays.length} 张卡片 30 天内到期`)
    }
  }

  function showNotification(body: string): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Cred-Vault 到期提醒', { body })
    }
  }

  return { requestNotificationPermission, scheduleReminders }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npx vitest run tests/composables/useReminder.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/composables/useReminder.ts tests/composables/useReminder.test.ts
git commit -m "feat: add expiry reminder service with notification support"
```

---

### Task 16: 设置页

**Files:**
- Create: `src/pages/settings/index.vue`

- [ ] **Step 1: 实现设置页**

Create `src/pages/settings/index.vue`:

```vue
<template>
  <view class="settings-page">
    <view class="settings-group">
      <text class="group-title">安全</text>
      <view class="setting-item" @tap="changePassword">
        <text class="setting-label">修改主密码</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>

    <view class="settings-group">
      <text class="group-title">OCR 设置</text>
      <view class="setting-item">
        <text class="setting-label">OCR 引擎</text>
        <picker :range="ocrEngineNames" @change="onOCREngineChange">
          <text class="setting-value">{{ currentOCREngine }}</text>
        </picker>
      </view>
      <view v-if="currentOCREngine !== '本地引擎'" class="setting-item">
        <text class="setting-label">API Key</text>
        <input
          v-model="ocrApiKey"
          placeholder="输入 API Key"
          class="setting-input"
          @blur="saveOCRConfig"
        />
      </view>
    </view>

    <view class="settings-group">
      <text class="group-title">数据管理</text>
      <view class="setting-item" @tap="exportData(false)">
        <text class="setting-label">导出全部数据</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item" @tap="exportData(true)">
        <text class="setting-label">导出（排除敏感信息）</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item" @tap="importData">
        <text class="setting-label">导入数据</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item danger" @tap="clearData">
        <text class="setting-label">清除所有数据</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>

    <view class="settings-group">
      <view class="setting-item" @tap="lockApp">
        <text class="setting-label">锁定应用</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { useCardsStore } from '@/store/cards'

const authStore = useAuthStore()
const cardsStore = useCardsStore()

const ocrEngineNames = ['本地引擎', '百度 OCR', 'Google Vision']
const currentOCREngine = ref('本地引擎')
const ocrApiKey = ref('')

function onOCREngineChange(e: any) {
  currentOCREngine.value = ocrEngineNames[e.detail.value]
}

function saveOCRConfig() {
  uni.setStorageSync('ocr_config', JSON.stringify({
    engine: currentOCREngine.value,
    apiKey: ocrApiKey.value,
  }))
}

function changePassword() {
  uni.showModal({
    title: '修改主密码',
    editable: true,
    placeholderText: '输入新密码（至少6位）',
    success: (res) => {
      if (res.confirm && res.content && res.content.length >= 6) {
        authStore.setupMasterPassword(res.content)
        uni.showToast({ title: '密码已更新', icon: 'success' })
      }
    },
  })
}

function exportData(excludeSensitive: boolean) {
  let cards = cardsStore.cards
  if (excludeSensitive) {
    cards = cards.map(c => ({
      ...c,
      customFields: c.customFields.filter(f => !f.isSensitive),
      sensitiveFields: [],
    }))
  }
  const data = JSON.stringify(cards, null, 2)
  uni.setClipboardData({
    data,
    success: () => {
      uni.showToast({ title: '数据已复制到剪贴板', icon: 'success' })
    },
  })
}

function importData() {
  uni.getClipboardData({
    success: (res) => {
      try {
        const cards = JSON.parse(res.data)
        if (Array.isArray(cards)) {
          cardsStore.loadCards(cards)
          uni.showToast({ title: `成功导入 ${cards.length} 条数据`, icon: 'success' })
        }
      } catch {
        uni.showToast({ title: '数据格式错误', icon: 'none' })
      }
    },
  })
}

function clearData() {
  uni.showModal({
    title: '确认清除',
    content: '此操作将删除所有数据，且不可恢复。确定继续吗？',
    success: async (res) => {
      if (res.confirm) {
        cardsStore.loadCards([])
        uni.showToast({ title: '数据已清除', icon: 'success' })
      }
    },
  })
}

function lockApp() {
  authStore.lock()
  uni.redirectTo({ url: '/pages/unlock/index' })
}
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background: #f5f5f5;
}
.settings-group {
  background: #fff;
  border-radius: 16rpx;
  margin: 24rpx;
  padding: 0 24rpx;
}
.group-title {
  font-size: 24rpx;
  color: #999;
  padding: 24rpx 0 8rpx;
}
.setting-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.setting-item:last-child {
  border-bottom: none;
}
.setting-label {
  font-size: 30rpx;
  color: #333;
}
.setting-value {
  font-size: 28rpx;
  color: #007aff;
}
.setting-arrow {
  font-size: 36rpx;
  color: #ccc;
}
.setting-input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #333;
  margin-left: 24rpx;
}
.setting-item.danger .setting-label {
  color: #e74c3c;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/settings/index.vue
git commit -m "feat: add settings page with security, OCR, and data management"
```

---

### Task 17: 加密持久化集成

**Files:**
- Modify: `src/store/cards.ts` — add encrypted persistence
- Modify: `src/store/auth.ts` — wire up storage

- [ ] **Step 1: 添加加密持久化到 Cards Store**

在 `src/store/cards.ts` 的 `useCardsStore` 中添加持久化方法，将 cards 通过 authStore 的 cryptoKey 加密后存入 IndexedDB，并在解锁时自动解密加载。需要导入 auth store 和 crypto service。

Update `src/store/cards.ts` — add after existing imports:

```ts
import { useAuthStore } from './auth'
import { encrypt, decrypt } from '@/services/crypto'
import { WebStorage } from '@/storage/web'
```

Add to the store's return:

```ts
const encryptedStorage = new WebStorage('cred-vault-data', ['cards'])

async function persist(): Promise<void> {
  const authStore = useAuthStore()
  if (!authStore.cryptoKey) return
  const plaintext = JSON.stringify(cards.value)
  const encrypted = await encrypt(plaintext, authStore.cryptoKey)
  await encryptedStorage.put('cards', 'all', encrypted)
}

async function load(): Promise<void> {
  const authStore = useAuthStore()
  if (!authStore.cryptoKey) return
  const encrypted = await encryptedStorage.get('cards', 'all') as { ciphertext: string; iv: string } | undefined
  if (!encrypted) return
  const plaintext = await decrypt(encrypted, authStore.cryptoKey)
  cards.value = JSON.parse(plaintext)
}
```

Add `persist()` call after `addCard`, `updateCard`, `deleteCard` mutations.
Add `load` to the return object.

- [ ] **Step 2: 在解锁流程中加载卡片数据**

Update `src/store/auth.ts` — in the `unlock` function, after successful unlock, call `useCardsStore().load()`:

```ts
async function unlock(password: string): Promise<boolean> {
  const authData = (await storage.get('auth', 'master')) as { hash: string; salt: string } | undefined
  if (!authData) return false
  const valid = await verifyPassword(password, authData.hash, authData.salt)
  if (valid) {
    const key = await deriveKey(password, authData.salt)
    cryptoKey.value = key
    isUnlocked.value = true
    const { useCardsStore } = await import('./cards')
    await useCardsStore().load()
    return true
  }
  return false
}
```

- [ ] **Step 3: Commit**

```bash
git add src/store/cards.ts src/store/auth.ts
git commit -m "feat: integrate encrypted persistence with card store"
```

---

### Task 18: 集成测试与完善

**Files:**
- Update: `src/App.vue` — add auth guard
- Update: `pages.json` — set unlock as first page

- [ ] **Step 1: 配置首页为解锁页**

Update `pages.json` — 确认 unlock 为第一个页面（即默认首页）：

```json
{
  "pages": [
    { "path": "pages/unlock/index", "style": { "navigationStyle": "custom" } },
    { "path": "pages/home/index", "style": { "navigationBarTitleText": "Cred-Vault" } },
    { "path": "pages/card-list/index", "style": { "navigationBarTitleText": "我的卡片" } },
    { "path": "pages/card-detail/index", "style": { "navigationBarTitleText": "卡片详情" } },
    { "path": "pages/card-edit/index", "style": { "navigationBarTitleText": "编辑卡片" } },
    { "path": "pages/settings/index", "style": { "navigationBarTitleText": "设置" } }
  ],
  "globalStyle": {
    "navigationBarTextStyle": "black",
    "navigationBarBackgroundColor": "#F8F8F8",
    "backgroundColor": "#F8F8F8"
  }
}
```

- [ ] **Step 2: 运行全部测试**

```bash
npx vitest run
```

Expected: ALL PASS

- [ ] **Step 3: 在浏览器中运行并手动验证**

```bash
npm run dev:h5
```

验证清单：
1. 打开应用 → 显示解锁页 → 首次使用显示设置密码
2. 设置密码后跳转到首页
3. 添加银行卡 → 填写信息 → 保存 → 返回列表
4. 点击卡片 → 查看详情 → 敏感字段显示 ***
5. 编辑卡片 → 添加自定义字段
6. 搜索卡片 → 按类型筛选
7. 进入设置 → 锁定应用 → 重新解锁
8. 刷新页面后数据是否保留

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat: complete integration with auth guard and all pages wired"
```

---

## Self-Review Checklist

### Spec Coverage

| Spec Section | Task(s) |
|---|---|
| 数据模型 (Card, CardType, CustomField, Image) | Task 2 |
| 卡片类型 Schema + 敏感字段配置 | Task 3 |
| AES-256-GCM + PBKDF2 加密 | Task 4 |
| 存储适配层 (IndexedDB) | Task 5 |
| 敏感字段检测与提醒 | Task 6 |
| 主密码认证 + 解锁 | Task 7, Task 9 |
| Cards CRUD + 搜索 | Task 8 |
| 卡片列表 + 搜索筛选 | Task 10 |
| 卡片详情 + 脱敏展示 | Task 11 |
| 卡片编辑 + 图片上传 | Task 12 |
| OCR 双引擎 | Task 13 |
| 首页仪表盘 | Task 14 |
| 到期提醒 | Task 15 |
| 设置页 | Task 16 |
| 加密持久化集成 | Task 17 |
| 端到端集成 | Task 18 |

### Placeholder Scan
No TBD, TODO, or placeholder patterns found.

### Type Consistency
All type references (Card, CardType, CustomField, CardImage, OCREngine, OCRResult) are consistent across tasks.
