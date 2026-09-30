import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearChunkReloadFlag, isChunkLoadError, reloadOnChunkError } from './chunkReload'

describe('isChunkLoadError', () => {
  it('reconnaît les messages Chrome, Safari et Firefox', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/A.js'))).toBe(true)
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: https://x/a.js'))).toBe(true)
  })

  it('ignore les autres erreurs', () => {
    expect(isChunkLoadError(new Error('boom'))).toBe(false)
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false)
    expect(isChunkLoadError(null)).toBe(false)
  })
})

describe('reloadOnChunkError', () => {
  const chunkError = new TypeError('Failed to fetch dynamically imported module: /assets/AdminView-x.js')
  beforeEach(() => sessionStorage.clear())

  it('recharge la page cible une seule fois', () => {
    const assign = vi.fn()
    expect(reloadOnChunkError(chunkError, '/admin', assign)).toBe(true)
    expect(assign).toHaveBeenCalledWith('/admin')
    expect(reloadOnChunkError(chunkError, '/admin', assign)).toBe(false)
    expect(assign).toHaveBeenCalledTimes(1)
  })

  it('le drapeau retiré après une navigation réussie autorise un nouveau rechargement', () => {
    const assign = vi.fn()
    reloadOnChunkError(chunkError, '/admin', assign)
    clearChunkReloadFlag()
    expect(reloadOnChunkError(chunkError, '/joueurs', assign)).toBe(true)
    expect(assign).toHaveBeenLastCalledWith('/joueurs')
  })

  it('ne fait rien pour une autre erreur', () => {
    const assign = vi.fn()
    expect(reloadOnChunkError(new Error('boom'), '/admin', assign)).toBe(false)
    expect(assign).not.toHaveBeenCalled()
  })

  it('sans sessionStorage utilisable, ne recharge pas (pas de boucle possible)', () => {
    const assign = vi.fn()
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(reloadOnChunkError(chunkError, '/admin', assign)).toBe(false)
    expect(assign).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
