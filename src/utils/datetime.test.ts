import { describe, expect, it } from 'vitest'
import { endOfYearLocalInput, fromLocalInput, parseLocalInput, toLocalInput } from './datetime'

describe('datetime', () => {
  it('aller-retour avec <input type="datetime-local">', () => {
    const iso = '2026-12-20T17:00:00.000Z'
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso)
  })

  it('format du champ : AAAA-MM-JJTHH:mm', () => {
    expect(toLocalInput('2026-12-20T17:00:00Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('parseLocalInput : null pour une valeur vide ou invalide, ISO sinon', () => {
    expect(parseLocalInput('')).toBeNull()
    expect(parseLocalInput('pas une date')).toBeNull()
    const iso = '2026-12-20T17:00:00.000Z'
    expect(parseLocalInput(toLocalInput(iso))).toBe(iso)
  })

  it('endOfYearLocalInput : 31 décembre 23:59 de l’année donnée', () => {
    expect(endOfYearLocalInput(new Date(2026, 5, 1))).toBe('2026-12-31T23:59')
  })
})
