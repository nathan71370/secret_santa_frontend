import { describe, expect, it } from 'vitest'
import { editionChanges } from './editionChanges'

const revealAt = '2026-12-31T19:00:00.000Z'
const initial = { budgetEur: 30, deadline: '2026-12-20T19:00:00Z', revealAt: '2026-12-31T19:00:00Z' }

describe('editionChanges', () => {
  it('rien de modifié : objet vide', () => {
    expect(editionChanges(initial, { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z', revealAt })).toEqual({})
  })

  it('ignore les secondes que le champ datetime-local ne montre pas', () => {
    const withSeconds = { ...initial, deadline: '2026-12-20T19:00:42Z' }
    expect(editionChanges(withSeconds, { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z', revealAt })).toEqual({})
  })

  it('seulement le budget', () => {
    expect(editionChanges(initial, { budgetEur: 40, deadline: '2026-12-20T19:00:00.000Z', revealAt })).toEqual({ budgetEur: 40 })
  })

  it('seulement la deadline', () => {
    expect(editionChanges(initial, { budgetEur: 30, deadline: '2026-12-21T19:00:00.000Z', revealAt })).toEqual({
      deadline: '2026-12-21T19:00:00.000Z',
    })
  })

  it('les deux', () => {
    expect(editionChanges(initial, { budgetEur: 50, deadline: '2026-12-22T19:00:00.000Z', revealAt })).toEqual({
      budgetEur: 50,
      deadline: '2026-12-22T19:00:00.000Z',
    })
  })

  it('seulement la révélation', () => {
    const next = { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z', revealAt: '2026-12-24T19:00:00.000Z' }
    expect(editionChanges(initial, next)).toEqual({ revealAt: '2026-12-24T19:00:00.000Z' })
  })

  it('une édition sans date de révélation la reçoit', () => {
    const next = { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z', revealAt }
    expect(editionChanges({ ...initial, revealAt: null }, next)).toEqual({ revealAt })
  })
})
