# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev:h5` / `npm run build:h5` — run/build the uni-app web target via Vite.
- `npm run dev:mp-weixin` / `npm run build:mp-weixin` — WeChat mini-program target.
- `npm run test` — Vitest in watch mode. `npm run test:run` for a single CI-style run.
- Run one file: `npx vitest run tests/services/crypto.test.ts`. Filter by name: `npx vitest run -t "encrypt"`.
- `npm run type-check` — `vue-tsc --noEmit` over the project (uses `tsconfig.json`).

Vitest uses `happy-dom` + `fake-indexeddb`; the `@/*` path alias points at `src/*` (mirrors `tsconfig.json`).

## Architecture

Cred-Vault is a uni-app (Vue 3 + Pinia + TypeScript) credential vault. All sensitive data stays on-device; the app runs on H5 and `mp-weixin` from the same source tree under `src/`. Pages are declared in `src/pages.json` (unlock → home → card-list → card-detail/card-edit → settings).

**Crypto + auth flow (`src/services/crypto.ts`, `src/store/auth.ts`).** Master password is hashed with PBKDF2-SHA256 @ 600k iterations and a random salt; the resulting `{hash, salt}` record lives in the `auth` table. On unlock, the salt is re-used to derive an AES-GCM `CryptoKey` that is held only in memory on the auth store (`cryptoKey`). `lock()` clears it. `verifyPassword` recomputes the PBKDF2 hash and compares — there is no persisted key material that can decrypt the vault without the password.

**Two-database split.** `WebStorage` (Dexie wrapper over IndexedDB, `src/storage/web.ts`) is instantiated twice on purpose:
- `cred-vault-auth` holds the password hash/salt in plaintext (it is already a hash).
- `cred-vault-data` holds a single encrypted blob at `cards/all` — the entire `cards` array is JSON-serialized then AES-GCM encrypted with the in-memory key. Every mutation in `useCardsStore` (`addCard`/`updateCard`/`deleteCard`) ends with `persist()`, which re-encrypts and overwrites the blob. `load()` is called from `auth.unlock()` after the key is derived. Deletes are soft (`isDeleted: true`); reads filter via the `activeCards` computed.

Storage is intentionally abstracted behind `StorageAdapter` (`src/storage/interface.ts`) so a native adapter can be added for the mini-program target without touching stores.

**Card schemas (`src/config/card-schemas.ts`).** `CardType` enum drives per-type field definitions and `sensitiveFieldKeys`. UI consumes `getFieldDefinitions(type)` / `getSensitiveFields(type)` rather than hardcoding fields. When adding a card type, extend the enum in `src/models/card.ts` AND add a schema entry — missing schemas fall back to `[]`.

**OCR (`src/services/ocr/`, `src/composables/useOCR.ts`).** Pluggable engines implement `OCREngine` (`recognize(imageBase64) → OCRResult`). `TesseractEngine` is the default (in-browser via `tesseract.js`); `cloud.ts` is the alternate. `useOCR` lets callers swap engines via `setEngine()`.

**Store circular-import dance.** `auth.ts` and `cards.ts` reference each other (`cards.persist()` reads `auth.cryptoKey`; `auth.unlock()` triggers `cards.load()`). Both use dynamic `await import(...)` inside functions to break the cycle — preserve this pattern when editing either store.

## Repo Conventions Worth Knowing

- `src/main.ts` uses `createSSRApp` (required by uni-app), not `createApp`.
- `tsconfig.json` includes `@dcloudio/types` for uni-app globals (e.g. `uni.*`); these are not available under Vitest, so unit tests should target pure modules (services/stores/composables), not page components that call `uni.*`.
- Existing pages and components are written in Simplified Chinese in user-facing strings; match that when extending UI.
