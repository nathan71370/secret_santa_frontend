import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, loginUrl, setRedirect } from './client'

function respond(status: number, body?: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  )
}

describe('api', () => {
  const redirect = vi.fn()
  beforeEach(() => setRedirect(redirect))
  afterEach(() => {
    vi.unstubAllGlobals()
    redirect.mockReset()
  })

  it('préfixe /api, envoie le cookie et renvoie le JSON', async () => {
    const fetchMock = respond(200, { pseudo: 'Alice' })
    vi.stubGlobal('fetch', fetchMock)
    await expect(api('/me')).resolves.toEqual({ pseudo: 'Alice' })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/me')
    expect(init.credentials).toBe('same-origin')
  })

  it('ajoute le content-type JSON quand le corps est une chaîne', async () => {
    const fetchMock = respond(200, {})
    vi.stubGlobal('fetch', fetchMock)
    await api('/x', { method: 'PUT', body: JSON.stringify({ a: 1 }) })
    const init = fetchMock.mock.calls[0]![1]
    expect(new Headers(init.headers).get('content-type')).toBe('application/json')
  })

  it("laisse le navigateur poser le content-type d'un FormData", async () => {
    const fetchMock = respond(201, {})
    vi.stubGlobal('fetch', fetchMock)
    await api('/x', { method: 'POST', body: new FormData() })
    const init = fetchMock.mock.calls[0]![1]
    expect(new Headers(init.headers).has('content-type')).toBe(false)
  })

  it('204 renvoie undefined', async () => {
    vi.stubGlobal('fetch', respond(204))
    await expect(api('/x', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('401 : part vers /auth/login avec next = chemin courant', async () => {
    window.history.replaceState(null, '', '/joueurs/3?onglet=cadeaux#haut')
    vi.stubGlobal('fetch', respond(401, { error: 'NOT_AUTHENTICATED' }))
    await expect(api('/me')).rejects.toMatchObject({ status: 401, code: 'NOT_AUTHENTICATED' })
    expect(redirect).toHaveBeenCalledWith(`/auth/login?next=${encodeURIComponent('/joueurs/3?onglet=cadeaux#haut')}`)
    window.history.replaceState(null, '', '/')
  })

  it("401 : l'adresse de connexion ne vient jamais de la réponse", async () => {
    vi.stubGlobal('fetch', respond(401, { error: 'NOT_AUTHENTICATED', loginUrl: 'https://evil.test/login' }))
    await expect(api('/me')).rejects.toBeInstanceOf(ApiError)
    expect(redirect).toHaveBeenCalledTimes(1)
    expect(redirect.mock.calls[0]![0]).toBe('/auth/login?next=%2F')
  })

  it('401 sans corps JSON : même redirection', async () => {
    vi.stubGlobal('fetch', respond(401, null))
    await expect(api('/me')).rejects.toBeInstanceOf(ApiError)
    expect(redirect.mock.calls[0]![0]).toBe('/auth/login?next=%2F')
  })

  it('les autres erreurs portent code et message du backend', async () => {
    vi.stubGlobal('fetch', respond(409, { error: 'REGISTRATION_CLOSED', message: 'Les inscriptions sont closes.' }))
    const err = await api('/x').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 409, code: 'REGISTRATION_CLOSED', message: 'Les inscriptions sont closes.' })
    expect(redirect).not.toHaveBeenCalled()
  })

  it('200 en HTML (SPA au lieu de l’API) : ApiError BAD_RESPONSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } }),
      ),
    )
    await expect(api('/me')).rejects.toMatchObject({
      status: 502,
      code: 'BAD_RESPONSE',
      message: 'Réponse inattendue du serveur. Réessaie dans un instant.',
    })
  })

  it('200 non vide et pas du JSON, sans content-type fiable : ApiError BAD_RESPONSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('pas du json', { status: 200, headers: { 'content-type': 'application/json' } })),
    )
    await expect(api('/me')).rejects.toMatchObject({ status: 502, code: 'BAD_RESPONSE' })
  })

  it('200 au corps vide : résout (PUT d’inscription côté admin)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 200 })))
    await expect(api('/admin/editions/current/registrations/3', { method: 'PUT' })).resolves.toBeUndefined()
  })

  it('503 JSON UNAVAILABLE (nginx pendant un redéploiement) : ApiError avec le message', async () => {
    vi.stubGlobal(
      'fetch',
      respond(503, { error: 'UNAVAILABLE', message: 'Le serveur redémarre, réessaie dans un instant.' }),
    )
    await expect(api('/me')).rejects.toMatchObject({
      status: 503,
      code: 'UNAVAILABLE',
      message: 'Le serveur redémarre, réessaie dans un instant.',
    })
  })

  it('erreur réseau : ApiError status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
  })
})

describe('loginUrl', () => {
  it('garde chemin, requête et ancre, jamais l’origine', () => {
    expect(loginUrl({ pathname: '/admin', search: '?x=1&y=é', hash: '#bas' })).toBe(
      `/auth/login?next=${encodeURIComponent('/admin?x=1&y=é#bas')}`,
    )
    expect(loginUrl({ pathname: '/', search: '', hash: '' })).toBe('/auth/login?next=%2F')
  })
})
