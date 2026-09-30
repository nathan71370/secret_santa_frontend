import { describe, expect, it } from 'vitest'

describe('outillage', () => {
  it('lance les tests en jsdom', () => {
    expect(typeof document.createElement).toBe('function')
  })
})
