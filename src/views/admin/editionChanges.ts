type EditionFields = { budgetEur: number; deadline: string }

/** Minute UTC d'un instant ISO : le champ datetime-local ne montre ni secondes ni millisecondes. */
const minute = (iso: string) => Math.floor(new Date(iso).getTime() / 60_000)

/** Champs réellement modifiés par l'admin, pour un PATCH partiel (objet vide : rien à envoyer). */
export function editionChanges(initial: EditionFields, next: EditionFields): Partial<EditionFields> {
  const changes: Partial<EditionFields> = {}
  if (next.budgetEur !== initial.budgetEur) changes.budgetEur = next.budgetEur
  if (minute(next.deadline) !== minute(initial.deadline)) changes.deadline = next.deadline
  return changes
}
