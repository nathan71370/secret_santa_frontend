import { describe, expect, it } from 'vitest'
import { remaining } from './useCountdown'

describe('remaining', () => {
  const now = new Date('2026-12-01T10:00:00Z')

  it('découpe en jours, heures, minutes, secondes', () => {
    const target = new Date('2026-12-03T13:04:05Z')
    expect(remaining(target, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false })
  })

  it('terminé quand la cible est passée', () => {
    expect(remaining(new Date('2026-11-30T00:00:00Z'), now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true })
  })

  it('terminé pile à la cible', () => {
    expect(remaining(now, now).done).toBe(true)
  })
})
