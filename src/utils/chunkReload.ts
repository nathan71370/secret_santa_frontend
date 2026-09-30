const FLAG = 'secret-santa:chunk-reload'
const CHUNK_ERROR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i

/** Échec de chargement d'un chunk Vite (typiquement : nouveau déploiement, anciens hash disparus). */
export function isChunkLoadError(err: unknown): boolean {
  return err instanceof Error && CHUNK_ERROR.test(err.message)
}

/**
 * Sur un chunk introuvable, recharge la page cible une seule fois (drapeau en sessionStorage).
 * Sans sessionStorage utilisable, on ne recharge pas : mieux vaut une erreur qu'une boucle.
 */
export function reloadOnChunkError(
  err: unknown,
  target: string,
  assign: (url: string) => void = (url) => window.location.assign(url),
): boolean {
  if (!isChunkLoadError(err)) return false
  try {
    if (sessionStorage.getItem(FLAG)) return false
    sessionStorage.setItem(FLAG, '1')
  } catch {
    return false
  }
  assign(target)
  return true
}

/** À appeler après une navigation réussie : un futur déploiement pourra de nouveau recharger. */
export function clearChunkReloadFlag() {
  try {
    sessionStorage.removeItem(FLAG)
  } catch {
    /* stockage indisponible : rien à nettoyer */
  }
}
