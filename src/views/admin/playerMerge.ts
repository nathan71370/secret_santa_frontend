import type { AdminPlayer } from '@/api/types'

const norm = (s: string) => s.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '')

/** Fiches supprimables : seules celles qu'aucun compte SSO ne recréerait. */
export function mergeSources(players: AdminPlayer[]): AdminPlayer[] {
  return players.filter((p) => !p.linked)
}

/**
 * Fiches où rattacher `from` : toutes les autres, celles qui portent le même
 * pseudo d'abord, puis les fiches reliées au SSO (la nouvelle adresse).
 * Une fiche qui a joué une même année que `from` est écartée : le serveur
 * refuserait la fusion.
 */
export function mergeTargets(players: AdminPlayer[], from: AdminPlayer | null): AdminPlayer[] {
  if (!from) return []
  const years = new Set(from.years)
  const rank = (p: AdminPlayer) => (norm(p.pseudo) === norm(from.pseudo) ? 0 : 2) + (p.linked ? 0 : 1)
  return players
    .filter((p) => p.playerId !== from.playerId && !p.years.some((y) => years.has(y)))
    .sort((a, b) => rank(a) - rank(b) || norm(a.pseudo).localeCompare(norm(b.pseudo)))
}

export function playerLabel(p: AdminPlayer): string {
  const years = p.years.length ? ` · ${p.years.join(', ')}` : ''
  return `${p.pseudo} — ${p.email}${years}`
}
