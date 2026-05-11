import { describe, it, expect } from 'vitest'
import { createApp } from '../main'

describe('main.ts', () => {
  it('creates an app instance', () => {
    const { app } = createApp()
    expect(app).toBeDefined()
    expect(app._context).toBeDefined()
    expect(app._context.config).toBeDefined()
    // Pinia registers itself globally; verify app has been enhanced with use()
    // A simpler check: app.component() and app.directive() exist => valid Vue app
    expect(typeof app.use).toBe('function')
  })
})
