import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/client'

const getMe = vi.fn()
vi.mock('@/api/endpoints', () => ({ getMe: () => getMe() }))

const { useSession } = await import('./session')

describe('session', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getMe.mockReset()
  })

  it('charge une seule fois, même sur appels concurrents', async () => {
    getMe.mockResolvedValue({ playerId: 1, pseudo: 'A', email: 'a@x.fr', isAdmin: false })
    const s = useSession()
    await Promise.all([s.load(), s.load()])
    await s.load()
    expect(getMe).toHaveBeenCalledTimes(1)
    expect(s.status).toBe('ready')
    expect(s.me?.pseudo).toBe('A')
  })

  it('403 : pas d’accès', async () => {
    getMe.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Accès refusé.'))
    const s = useSession()
    await s.load()
    expect(s.status).toBe('forbidden')
  })

  it('401 : redirection en cours', async () => {
    getMe.mockRejectedValue(new ApiError(401, 'NOT_AUTHENTICATED', 'Connexion requise.'))
    const s = useSession()
    await s.load()
    expect(s.status).toBe('redirecting')
  })

  it('panne : erreur, et un nouvel essai est possible', async () => {
    getMe.mockRejectedValueOnce(new ApiError(0, 'NETWORK', 'x'))
    const s = useSession()
    await s.load()
    expect(s.status).toBe('error')
    getMe.mockResolvedValue({ playerId: 1, pseudo: 'A', email: 'a@x.fr', isAdmin: true })
    await s.load()
    expect(s.status).toBe('ready')
  })
})
