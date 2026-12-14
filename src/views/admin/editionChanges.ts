type EditionFields = { budgetEur: number; deadline: string; revealAt: string }
/** The stored edition may have no reveal date yet. */
type StoredFields = { budgetEur: number; deadline: string; revealAt: string | null }

/** Minute UTC d'un instant ISO : le champ datetime-local ne montre ni secondes ni millisecondes. */
const minute = (iso: string) => Math.floor(new Date(iso).getTime() / 60_000)

/** Champs réellement modifiés par l'admin, pour un PATCH partiel (objet vide : rien à envoyer). */
export function editionChanges(initial: StoredFields, next: EditionFields): Partial<EditionFields> {
  const changes: Partial<EditionFields> = {}
  if (next.budgetEur !== initial.budgetEur) changes.budgetEur = next.budgetEur
  if (minute(next.deadline) !== minute(initial.deadline)) changes.deadline = next.deadline
  if (!initial.revealAt || minute(next.revealAt) !== minute(initial.revealAt)) changes.revealAt = next.revealAt
  return changes
}
