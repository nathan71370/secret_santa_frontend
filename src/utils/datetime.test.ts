import { describe, expect, it } from 'vitest'
import { fromLocalInput, toLocalInput } from './datetime'

describe('datetime', () => {
  it('aller-retour avec <input type="datetime-local">', () => {
    const iso = '2026-12-20T17:00:00.000Z'
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso)
  })

  it('format du champ : AAAA-MM-JJTHH:mm', () => {
    expect(toLocalInput('2026-12-20T17:00:00Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
})
