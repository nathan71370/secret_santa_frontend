export const DEFAULT_LOGIN_URL = 'https://auth.limperiam.com/login'

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public body: unknown = null,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type Redirect = (url: string) => void
let redirect: Redirect = (url) => window.location.assign(url)

/** Pour les tests : remplace la navigation vers le login. */
export function setRedirect(fn: Redirect) {
  redirect = fn
}

function field(body: unknown, key: string): string | undefined {
  if (body && typeof body === 'object' && key in body) {
    const value = (body as Record<string, unknown>)[key]
    return typeof value === 'string' ? value : undefined
  }
  return undefined
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (typeof init.body === 'string') headers.set('content-type', 'application/json')

  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...init, headers, credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'NETWORK', 'Le serveur ne répond pas. Vérifie ta connexion.')
  }

  if (res.status === 204) return undefined as T
  const text = await res.text().catch(() => '')
  let body: unknown = null
  let parsed = false
  if (text) {
    try {
      body = JSON.parse(text)
      parsed = true
    } catch {
      /* corps non JSON : traité plus bas selon le statut */
    }
  }

  if (res.status === 401) {
    const login = field(body, 'loginUrl') ?? DEFAULT_LOGIN_URL
    redirect(`${login}?next=${encodeURIComponent(window.location.href)}`)
    throw new ApiError(401, 'NOT_AUTHENTICATED', 'Connexion requise.', body)
  }
  if (!res.ok) {
    throw new ApiError(res.status, field(body, 'error') ?? 'HTTP_ERROR', field(body, 'message') ?? `Erreur ${res.status}.`, body)
  }
  // Un 2xx doit être du JSON (ou vide) : du HTML signale que /api est retombé sur la SPA.
  const html = (res.headers.get('content-type') ?? '').includes('text/html')
  if (text && (!parsed || html)) {
    throw new ApiError(502, 'BAD_RESPONSE', 'Réponse inattendue du serveur. Réessaie dans un instant.')
  }
  return (text ? body : undefined) as T
}

export function json(method: string, data?: unknown): RequestInit {
  return { method, body: data === undefined ? undefined : JSON.stringify(data) }
}
