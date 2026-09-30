import { describe, expect, it } from 'vitest'
import { hue, initials } from './avatar'

describe('avatar', () => {
  it('initiales', () => {
    expect(initials('Alice')).toBe('AL')
    expect(initials('jean-paul durand')).toBe('JD')
    expect(initials('  bob  ')).toBe('BO')
    expect(initials('Z')).toBe('Z')
    expect(initials('Élodie Roux')).toBe('ÉR')
    expect(initials('')).toBe('?')
  })

  it('teinte stable et bornée', () => {
    expect(hue('Alice')).toBe(hue('Alice'))
    for (const p of ['Alice', 'Bob', 'Chloé', 'x']) {
      expect(hue(p)).toBeGreaterThanOrEqual(0)
      expect(hue(p)).toBeLessThan(360)
    }
  })
})
