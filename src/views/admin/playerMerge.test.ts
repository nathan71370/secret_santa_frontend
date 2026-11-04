import { describe, expect, it } from 'vitest'
import type { AdminPlayer } from '@/api/types'
import { mergeSources, mergeTargets, playerLabel } from './playerMerge'

const p = (playerId: number, pseudo: string, linked: boolean, years: number[] = []): AdminPlayer => ({
  playerId,
  pseudo,
  email: `${pseudo.toLowerCase()}${playerId}@x.fr`,
  avatarUrl: null,
  linked,
  years,
})

const oldBob = p(1, 'Bob', false, [2023, 2024])
const newBob = p(2, 'bob', true)
const alice = p(3, 'Alice', true, [2024])
const chloe = p(4, 'Chloé', true)
const importedBob = p(5, 'Bob', false)
const all = [alice, oldBob, newBob, chloe, importedBob]

describe('fusion de doublons', () => {
  it('seules les fiches non reliées peuvent disparaître', () => {
    expect(mergeSources(all).map((x) => x.playerId)).toEqual([1, 5])
  })

  it('même pseudo et compte relié en tête, années communes écartées', () => {
    expect(mergeTargets(all, oldBob).map((x) => x.playerId)).toEqual([2, 5, 4])
  })

  it('aucune cible sans fiche de départ', () => {
    expect(mergeTargets(all, null)).toEqual([])
  })

  it('libellé avec adresse et années', () => {
    expect(playerLabel(oldBob)).toBe('Bob — bob1@x.fr · 2023, 2024')
    expect(playerLabel(newBob)).toBe('bob — bob2@x.fr')
  })
})
