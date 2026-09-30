import { describe, expect, it } from 'vitest'
import { editionChanges } from './editionChanges'

const initial = { budgetEur: 30, deadline: '2026-12-20T19:00:00Z' }

describe('editionChanges', () => {
  it('rien de modifié : objet vide', () => {
    expect(editionChanges(initial, { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z' })).toEqual({})
  })

  it('ignore les secondes que le champ datetime-local ne montre pas', () => {
    const withSeconds = { budgetEur: 30, deadline: '2026-12-20T19:00:42Z' }
    expect(editionChanges(withSeconds, { budgetEur: 30, deadline: '2026-12-20T19:00:00.000Z' })).toEqual({})
  })

  it('seulement le budget', () => {
    expect(editionChanges(initial, { budgetEur: 40, deadline: '2026-12-20T19:00:00.000Z' })).toEqual({ budgetEur: 40 })
  })

  it('seulement la deadline', () => {
    expect(editionChanges(initial, { budgetEur: 30, deadline: '2026-12-21T19:00:00.000Z' })).toEqual({
      deadline: '2026-12-21T19:00:00.000Z',
    })
  })

  it('les deux', () => {
    expect(editionChanges(initial, { budgetEur: 50, deadline: '2026-12-22T19:00:00.000Z' })).toEqual({
      budgetEur: 50,
      deadline: '2026-12-22T19:00:00.000Z',
    })
  })
})
