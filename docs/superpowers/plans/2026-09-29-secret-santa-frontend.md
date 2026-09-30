# Secret Santa — Frontend Vue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** L'interface de `santa.limperiam.com` : s'inscrire avant la deadline, découvrir sa cible, parcourir les profils et l'historique des cadeaux, et piloter l'édition côté admin — servie par nginx dans la stack Komodo `secret_santa_frontend`.

**Architecture:** SPA Vue 3 + Vite + TypeScript. Tous les appels partent en relatif vers `/api` (même origine que le backend grâce au routage Traefik par chemin) : le cookie SSO suit tout seul, aucun CORS. Un client `fetch` unique gère le 401 (redirection vers le login SSO) ; un store Pinia porte la session ; le routeur garde les routes admin. Design system en CSS maison (variables), direction « veillée d'hiver ».

**Tech Stack:** Vue 3.5+, Vue Router 4, Pinia 3, Vite, TypeScript, vue-tsc, Vitest + jsdom. Node 24. nginx alpine.

**Spec:** `/Users/nathanmercier/Documents/Project/backend/secret_santa_rs/docs/superpowers/specs/2026-09-29-secret-santa-design.md`
**Contrat d'API :** `/Users/nathanmercier/Documents/Project/backend/secret_santa_rs/docs/superpowers/plans/2026-09-29-secret-santa-backend.md` (section « Interfaces » de chaque tâche).

## Global Constraints

- Routes du front : `/` (accueil), `/joueurs` (participants), `/joueurs/:id` (profil — lien des mails), `/admin`, `/pas-d-acces`.
- 401 → `window.location.assign(<loginUrl renvoyé par l'API ou https://auth.limperiam.com/login>?next=<URL courante encodée>)`.
- 403 sur `/api/me` → page « pas d'accès ».
- Dates reçues/envoyées en ISO 8601 UTC ; affichées en heure locale du navigateur, en français.
- Aucune paire affichée nulle part, sauf « ta cible » pour la personne connectée.
- Textes en français, tutoiement. Mise en page utilisable à 360 px de large (gouttières 16 px, pas de défilement horizontal).
- Respect de `prefers-reduced-motion` : neige et animations coupées.
- Accessibilité : boutons à état avec `aria-pressed`, dialogues natifs `<dialog>`, `alt` sur les photos, contraste AA sur fond nuit.
- Chaque commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Structure des fichiers

```
frontend/secret-santa/
  package.json, vite.config.ts, tsconfig.json, index.html, env.d.ts
  src/main.ts, src/App.vue, src/router.ts
  src/api/types.ts          DTO du backend
  src/api/client.ts         fetch, ApiError, redirection 401
  src/api/endpoints.ts      une fonction par route
  src/stores/session.ts     session courante
  src/composables/useCountdown.ts
  src/utils/avatar.ts       initiales + teinte
  src/utils/datetime.ts     formats FR, <input type=datetime-local>
  src/styles/tokens.css, src/styles/base.css
  src/components/           AppHeader, SnowFall, PlayerAvatar, CountdownClock,
                            RevealCard, GiftCard, GiftForm, ConfirmDialog
  src/views/                HomeView, PlayersView, ProfileView, AdminView,
                            NoAccessView, NotFoundView
  src/views/admin/          EditionForm, RegistrationsTable, MailStatusTable, LegacyImport
  Dockerfile, nginx.conf, compose.yaml, .dockerignore, README.md
```

---

### Task 1: Squelette Vite + Vue + tests

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `env.d.ts`, `index.html`, `.gitignore`, `src/main.ts`, `src/App.vue`, `src/smoke.test.ts`

**Interfaces:**
- Produces: `npm run dev|build|test|typecheck`, alias `@` → `src/`, proxy de dev `/api` → `http://localhost:8080`.

- [ ] **Step 1: Initialiser le dépôt et installer**

```bash
cd /Users/nathanmercier/Documents/Project/frontend/secret-santa
git init -b main
npm init -y
npm install vue vue-router pinia
npm install -D vite @vitejs/plugin-vue typescript vue-tsc vitest jsdom @types/node
```

Remplacer les champs de `package.json` (garder les `dependencies`/`devDependencies` installées) :

```json
{
  "name": "secret-santa",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "typecheck": "vue-tsc --noEmit"
  }
}
```

`.gitignore` :

```
node_modules
dist
*.local
```

- [ ] **Step 2: Configuration**

`vite.config.ts` :

```ts
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Le backend tourne en local avec PUBLIC_ORIGIN=http://localhost:5173.
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
  },
})
```

`tsconfig.json` :

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client", "node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "jsx": "preserve",
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true,
    "noEmit": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["env.d.ts", "src/**/*.ts", "src/**/*.vue", "vite.config.ts"]
}
```

`env.d.ts` :

```ts
/// <reference types="vite/client" />

import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    admin?: boolean
    public?: boolean
  }
}
```

`index.html` :

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#070d1a" />
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎁</text></svg>" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght,SOFT,WONK@9..144,400..700,0..100,0..1&display=swap"
      rel="stylesheet"
    />
    <title>Secret Santa</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`src/main.ts` (provisoire, complété en Task 3) :

```ts
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')
```

`src/App.vue` (provisoire) :

```vue
<template>
  <p>Secret Santa</p>
</template>
```

`src/smoke.test.ts` :

```ts
import { describe, expect, it } from 'vitest'

describe('outillage', () => {
  it('lance les tests en jsdom', () => {
    expect(typeof document.createElement).toBe('function')
  })
})
```

- [ ] **Step 3: Vérifier**

Run: `npm test && npm run build`
Expected : 1 test PASS ; build OK, `dist/index.html` produit.

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "Squelette Vite + Vue 3 + Vitest

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Client d'API, types, utilitaires (TDD)

**Files:**
- Create: `src/api/types.ts`, `src/api/client.ts`, `src/api/endpoints.ts`, `src/api/client.test.ts`, `src/utils/avatar.ts`, `src/utils/avatar.test.ts`, `src/utils/datetime.ts`, `src/utils/datetime.test.ts`, `src/composables/useCountdown.ts`, `src/composables/useCountdown.test.ts`
- Delete: `src/smoke.test.ts`

**Interfaces:**
- Produces:
  - Types : `EditionStatus`, `Me`, `PlayerRef`, `Edition`, `Gift`, `Profile`, `DirectoryEntry`, `MailStatus`, `MailRow`, `SkippedLine`, `ImportReport`.
  - `class ApiError extends Error { status: number; code: string; body: unknown }` ; `api<T>(path, init?) => Promise<T>` ; `setRedirect(fn)` (tests) ; `DEFAULT_LOGIN_URL`.
  - `endpoints` : `getMe`, `getCurrentEdition`, `setRegistration(bool)`, `getMyTarget`, `listPlayers`, `getProfile(id)`, `createGift(FormData)`, `updateGift(id, FormData)`, `deleteGift(id)`, `getDirectory`, `createEdition({budgetEur, deadline})`, `patchEdition({budgetEur?, deadline?})`, `setRegistrationFor(playerId, bool|null)`, `drawNow`, `cancelDraw(deadline)`, `getMails`, `resendMail(playerId)`, `importLegacy(FormData)`.
  - `initials(pseudo)`, `hue(pseudo)` ; `formatDateTime(iso)`, `toLocalInput(iso)`, `fromLocalInput(value)` ; `remaining(target: Date, now: Date): Remaining`, `useCountdown(target: Ref<Date | null>)`.

- [ ] **Step 1: Écrire les tests**

`src/api/client.test.ts` :

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, setRedirect } from './client'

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

  it('401 redirige vers le login SSO avec next=URL courante', async () => {
    vi.stubGlobal('fetch', respond(401, { error: 'NOT_AUTHENTICATED', loginUrl: 'https://auth.test/login' }))
    await expect(api('/me')).rejects.toMatchObject({ status: 401 })
    expect(redirect).toHaveBeenCalledWith(`https://auth.test/login?next=${encodeURIComponent(window.location.href)}`)
  })

  it('401 sans loginUrl utilise le login par défaut', async () => {
    vi.stubGlobal('fetch', respond(401, null))
    await expect(api('/me')).rejects.toBeInstanceOf(ApiError)
    expect(redirect.mock.calls[0]![0]).toMatch(/^https:\/\/auth\.limperiam\.com\/login\?next=/)
  })

  it('les autres erreurs portent code et message du backend', async () => {
    vi.stubGlobal('fetch', respond(409, { error: 'REGISTRATION_CLOSED', message: 'Les inscriptions sont closes.' }))
    const err = await api('/x').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 409, code: 'REGISTRATION_CLOSED', message: 'Les inscriptions sont closes.' })
    expect(redirect).not.toHaveBeenCalled()
  })

  it('erreur réseau : ApiError status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
  })
})
```

`src/utils/avatar.test.ts` :

```ts
import { describe, expect, it } from 'vitest'
import { hue, initials } from './avatar'

describe('avatar', () => {
  it('initiales', () => {
    expect(initials('Alice')).toBe('AL')
    expect(initials('jean-paul durand')).toBe('JD')
    expect(initials('  bob  ')).toBe('BO')
    expect(initials('Z')).toBe('Z')
    expect(initials('Élodie Roux')).toBe('ÉR')
    expect(initials('')).toBe('?')
  })

  it('teinte stable et bornée', () => {
    expect(hue('Alice')).toBe(hue('Alice'))
    for (const p of ['Alice', 'Bob', 'Chloé', 'x']) {
      expect(hue(p)).toBeGreaterThanOrEqual(0)
      expect(hue(p)).toBeLessThan(360)
    }
  })
})
```

`src/utils/datetime.test.ts` :

```ts
import { describe, expect, it } from 'vitest'
import { fromLocalInput, toLocalInput } from './datetime'

describe('datetime', () => {
  it('aller-retour avec <input type="datetime-local">', () => {
    const iso = '2026-12-20T17:00:00.000Z'
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso)
  })

  it('format du champ : AAAA-MM-JJTHH:mm', () => {
    expect(toLocalInput('2026-12-20T17:00:00Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
})
```

`src/composables/useCountdown.test.ts` :

```ts
import { describe, expect, it } from 'vitest'
import { remaining } from './useCountdown'

describe('remaining', () => {
  const now = new Date('2026-12-01T10:00:00Z')

  it('découpe en jours, heures, minutes, secondes', () => {
    const target = new Date('2026-12-03T13:04:05Z')
    expect(remaining(target, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false })
  })

  it('terminé quand la cible est passée', () => {
    expect(remaining(new Date('2026-11-30T00:00:00Z'), now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true })
  })

  it('terminé pile à la cible', () => {
    expect(remaining(now, now).done).toBe(true)
  })
})
```

Supprimer `src/smoke.test.ts`.

- [ ] **Step 2: Vérifier l'échec**

Run: `npm test`
Expected: FAIL — modules introuvables.

- [ ] **Step 3: Implémenter les types et le client**

`src/api/types.ts` :

```ts
export type EditionStatus = 'open' | 'drawn' | 'failed'

export interface Me {
  playerId: number
  pseudo: string
  email: string
  isAdmin: boolean
}

export interface PlayerRef {
  playerId: number
  pseudo: string
}

export interface Edition {
  year: number
  budgetEur: number
  deadline: string
  status: EditionStatus
  /** Renseigné pour l'admin seulement. */
  failureReason: string | null
  drawnAt: string | null
  participants: PlayerRef[]
  myRegistration: boolean | null
  imported: boolean
}

export interface Gift {
  id: number
  year: number
  description: string
  photoUrl: string | null
}

export interface Profile {
  playerId: number
  pseudo: string
  gifts: Gift[]
}

export interface DirectoryEntry {
  playerId: number
  pseudo: string
  email: string
  registration: boolean | null
  answeredByAdmin: boolean
}

export type MailStatus = 'pending' | 'sent' | 'failed' | 'none'

export interface MailRow {
  playerId: number
  pseudo: string
  mailStatus: MailStatus
  mailError: string | null
}

export interface SkippedLine {
  line: number
  reason: string
}

export interface ImportReport {
  year: number
  imported: number
  skipped: SkippedLine[]
}
```

`src/api/client.ts` :

```ts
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
  const body: unknown = await res.json().catch(() => null)

  if (res.status === 401) {
    const login = field(body, 'loginUrl') ?? DEFAULT_LOGIN_URL
    redirect(`${login}?next=${encodeURIComponent(window.location.href)}`)
    throw new ApiError(401, 'NOT_AUTHENTICATED', 'Connexion requise.', body)
  }
  if (!res.ok) {
    throw new ApiError(res.status, field(body, 'error') ?? 'HTTP_ERROR', field(body, 'message') ?? `Erreur ${res.status}.`, body)
  }
  return body as T
}

export function json(method: string, data?: unknown): RequestInit {
  return { method, body: data === undefined ? undefined : JSON.stringify(data) }
}
```

`src/api/endpoints.ts` :

```ts
import { api, json } from './client'
import type { DirectoryEntry, Edition, Gift, ImportReport, MailRow, Me, PlayerRef, Profile } from './types'

export const getMe = () => api<Me>('/me')

export const getCurrentEdition = () => api<Edition | null>('/editions/current')
export const setRegistration = (participating: boolean) =>
  api<Edition>('/editions/current/registration', json('PUT', { participating }))
export const getMyTarget = () => api<PlayerRef>('/editions/current/my-target')

export const listPlayers = () => api<PlayerRef[]>('/players')
export const getProfile = (id: number) => api<Profile>(`/players/${id}`)
export const createGift = (form: FormData) => api<Gift>('/me/gifts', { method: 'POST', body: form })
export const updateGift = (id: number, form: FormData) => api<Gift>(`/me/gifts/${id}`, { method: 'PUT', body: form })
export const deleteGift = (id: number) => api<void>(`/me/gifts/${id}`, { method: 'DELETE' })

export const getDirectory = () => api<DirectoryEntry[]>('/admin/sso-users')
export const createEdition = (data: { budgetEur: number; deadline: string }) =>
  api<Edition>('/admin/editions', json('POST', data))
export const patchEdition = (data: { budgetEur?: number; deadline?: string }) =>
  api<Edition>('/admin/editions/current', json('PATCH', data))
export const setRegistrationFor = (playerId: number, participating: boolean | null) =>
  api<void>(`/admin/editions/current/registrations/${playerId}`, json('PUT', { participating }))
export const drawNow = () => api<Edition>('/admin/editions/current/draw', json('POST', {}))
export const cancelDraw = (deadline: string) => api<Edition>('/admin/editions/current/draw', json('DELETE', { deadline }))
export const getMails = () => api<MailRow[]>('/admin/editions/current/mails')
export const resendMail = (playerId: number) =>
  api<{ mailStatus: string }>(`/admin/editions/current/mails/${playerId}/resend`, json('POST', {}))
export const importLegacy = (form: FormData) => api<ImportReport>('/admin/import', { method: 'POST', body: form })
```

- [ ] **Step 4: Implémenter les utilitaires**

`src/utils/avatar.ts` :

```ts
export function initials(pseudo: string): string {
  const words = pseudo.trim().split(/[\s\-_.]+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return [...words[0]!].slice(0, 2).join('').toUpperCase()
  return ([...words[0]!][0]! + [...words[words.length - 1]!][0]!).toUpperCase()
}

/** Teinte stable dérivée du pseudo, pour colorer l'avatar. */
export function hue(pseudo: string): number {
  let h = 0
  for (const ch of pseudo) h = (h * 31 + ch.codePointAt(0)!) % 360
  return h
}
```

`src/utils/datetime.ts` :

```ts
const long = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

/** « samedi 20 décembre à 18:00 » */
export function formatDateTime(iso: string): string {
  return long.format(new Date(iso))
}

const pad = (n: number) => String(n).padStart(2, '0')

/** ISO UTC → valeur d'un <input type="datetime-local"> (heure locale). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Valeur d'un <input type="datetime-local"> → ISO UTC. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString()
}
```

`src/composables/useCountdown.ts` :

```ts
import { computed, onMounted, onUnmounted, ref, type Ref } from 'vue'

export interface Remaining {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function remaining(target: Date, now: Date): Remaining {
  const total = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000))
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
    done: total === 0,
  }
}

export function useCountdown(target: Ref<Date | null>) {
  const now = ref(new Date())
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    timer = setInterval(() => (now.value = new Date()), 1000)
  })
  onUnmounted(() => clearInterval(timer))
  return computed(() => (target.value ? remaining(target.value, now.value) : null))
}
```

- [ ] **Step 5: Lancer les tests**

Run: `npm test && npm run typecheck`
Expected: PASS (15 tests), typecheck propre.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Client d'API, types du backend et utilitaires testés

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Design system, session, routeur, coquille de l'app

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/stores/session.ts`, `src/stores/session.test.ts`, `src/router.ts`, `src/components/AppHeader.vue`, `src/components/SnowFall.vue`, `src/components/PlayerAvatar.vue`, `src/components/ConfirmDialog.vue`, `src/views/NoAccessView.vue`, `src/views/NotFoundView.vue`, et des vues provisoires `HomeView.vue`, `PlayersView.vue`, `ProfileView.vue`, `AdminView.vue`
- Modify: `src/main.ts`, `src/App.vue`

**Interfaces:**
- Consumes: `getMe`, `ApiError`, `initials`, `hue`.
- Produces: `useSession()` → `{ me: Ref<Me|null>, status: Ref<'idle'|'loading'|'ready'|'forbidden'|'redirecting'|'error'>, load(): Promise<void> }` ; `router` ; composants `PlayerAvatar` (props `pseudo: string`, `size?: 'sm'|'md'|'lg'|'xl'`), `ConfirmDialog` (props `open`, `title`, `confirmLabel`, `danger?`, `busy?`, `confirmDisabled?` ; events `confirm`, `cancel` ; slot par défaut) ; classes CSS globales `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--danger`, `.btn--sm`, `.card`, `.tag-card`, `.chip`, `.field`, `.notice`, `.notice--error`, `.notice--success`, `.eyebrow`, `.stack`, `.row`, `.visually-hidden`.

- [ ] **Step 1: Direction visuelle**

Invoquer le skill `frontend-design:frontend-design` avant d'écrire les styles, avec cette direction à affiner (pas à remplacer) : **« veillée d'hiver »** — nuit d'encre bleu profond, lueur dorée de bougie, rouge canneberge pour les actions, cartes crème façon étiquette de cadeau (œillet + ficelle), titres en Fraunces (serif douce, axes SOFT/WONK), texte en Figtree ; neige discrète en arrière-plan. Le code ci-dessous est la base attendue ; le skill sert à polir détails, rythme et micro-interactions sans casser les noms de classes listés dans « Interfaces ».

- [ ] **Step 2: Test du store de session**

`src/stores/session.test.ts` :

```ts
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
```

Run: `npm test`
Expected: FAIL — `./session` introuvable.

- [ ] **Step 3: Implémenter le store et le routeur**

`src/stores/session.ts` :

```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '@/api/client'
import { getMe } from '@/api/endpoints'
import type { Me } from '@/api/types'

export type SessionStatus = 'idle' | 'loading' | 'ready' | 'forbidden' | 'redirecting' | 'error'

export const useSession = defineStore('session', () => {
  const me = ref<Me | null>(null)
  const status = ref<SessionStatus>('idle')
  let pending: Promise<void> | null = null

  function load(): Promise<void> {
    if (status.value === 'ready') return Promise.resolve()
    pending ??= (async () => {
      status.value = 'loading'
      try {
        me.value = await getMe()
        status.value = 'ready'
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) status.value = 'forbidden'
        else if (e instanceof ApiError && e.status === 401) status.value = 'redirecting'
        else status.value = 'error'
      } finally {
        pending = null
      }
    })()
    return pending
  }

  return { me, status, load }
})
```

`src/router.ts` :

```ts
import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from './stores/session'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/joueurs', name: 'players', component: () => import('./views/PlayersView.vue') },
    {
      path: '/joueurs/:id(\\d+)',
      name: 'profile',
      component: () => import('./views/ProfileView.vue'),
      props: (route) => ({ id: Number(route.params.id) }),
    },
    { path: '/admin', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { admin: true } },
    { path: '/pas-d-acces', name: 'no-access', component: () => import('./views/NoAccessView.vue'), meta: { public: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

router.beforeEach(async (to) => {
  if (to.meta.public) return true
  const session = useSession()
  await session.load()
  if (session.status === 'forbidden') return { name: 'no-access' }
  if (session.status === 'redirecting') return false
  // En panne (`error`), on laisse passer : App.vue affiche le message.
  if (to.meta.admin && !session.me?.isAdmin) return { name: 'home' }
  return true
})
```

`src/main.ts` :

```ts
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './styles/tokens.css'
import './styles/base.css'

createApp(App).use(createPinia()).use(router).mount('#app')
```

- [ ] **Step 4: Styles globaux**

`src/styles/tokens.css` :

```css
:root {
  --night-950: #070d1a;
  --night-900: #0c1628;
  --night-800: #13203a;
  --night-700: #1c2d4d;
  --night-600: #2a3f66;

  --cream-50: #fffaf0;
  --cream-100: #f7eddb;
  --cream-200: #eadcc0;
  --cream-400: #c9b48d;

  --ink-900: #1b1f2a;
  --ink-600: #4c5466;

  --gold-300: #f3d08a;
  --gold-400: #e8b85c;
  --gold-600: #b9852a;

  --berry-400: #e0564a;
  --berry-500: #c8372c;
  --berry-600: #a52a21;

  --pine-300: #8fd3b3;
  --pine-400: #58b08a;
  --pine-600: #2d7254;

  --text: #f3ecdf;
  --text-muted: #b1bbcf;
  --text-faint: #8190ab;
  --line: rgb(207 224 245 / 0.12);

  --font-display: 'Fraunces', 'Iowan Old Style', Georgia, serif;
  --font-body: 'Figtree', 'Segoe UI', system-ui, sans-serif;

  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 22px;
  --radius-pill: 999px;

  --shadow-lift: 0 1px 0 rgb(255 255 255 / 0.06) inset, 0 24px 48px -24px rgb(0 0 0 / 0.75);
  --shadow-paper: 0 2px 0 rgb(0 0 0 / 0.08), 0 22px 40px -22px rgb(0 0 0 / 0.8);
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);

  color-scheme: dark;
}
```

`src/styles/base.css` :

```css
*, *::before, *::after { box-sizing: border-box; }

html { -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  min-height: 100dvh;
  background:
    radial-gradient(1100px 560px at 85% -10%, rgb(232 184 92 / 0.11), transparent 60%),
    radial-gradient(900px 520px at -15% 20%, rgb(88 176 138 / 0.08), transparent 60%),
    var(--night-950);
  color: var(--text);
  font-family: var(--font-body);
  font-size: 17px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3 {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.015em;
  font-variation-settings: 'SOFT' 100, 'WONK' 1;
  text-wrap: balance;
}
h1 { font-size: clamp(2.2rem, 6vw, 3.6rem); }
h2 { font-size: clamp(1.5rem, 3.5vw, 2rem); }
h3 { font-size: 1.2rem; }

p { margin: 0; }
a { color: var(--gold-300); text-underline-offset: 3px; }
img { max-width: 100%; display: block; }

:focus-visible { outline: 2px solid var(--gold-400); outline-offset: 3px; border-radius: 6px; }

.page {
  position: relative;
  z-index: 1;
  width: min(1080px, 100% - 32px);
  margin-inline: auto;
  padding-block: 28px 96px;
}

.eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--gold-400);
}

.muted { color: var(--text-muted); }
.stack { display: flex; flex-direction: column; gap: var(--gap, 16px); }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gap, 12px); }

.visually-hidden {
  position: absolute !important;
  width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}

/* Boutons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 20px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font: 600 0.95rem/1 var(--font-body);
  color: var(--text);
  background: var(--night-700);
  cursor: pointer;
  text-decoration: none;
  transition: transform 160ms var(--ease-out), background-color 160ms, border-color 160ms, box-shadow 160ms;
}
.btn:hover:not(:disabled) { transform: translateY(-1px); }
.btn:active:not(:disabled) { transform: translateY(0); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn--primary {
  background: linear-gradient(180deg, var(--berry-400), var(--berry-500));
  box-shadow: 0 10px 24px -12px rgb(200 55 44 / 0.9), inset 0 1px 0 rgb(255 255 255 / 0.25);
}
.btn--primary:hover:not(:disabled) { background: linear-gradient(180deg, #e8665a, var(--berry-500)); }
.btn--ghost { background: transparent; border-color: var(--line); }
.btn--ghost:hover:not(:disabled) { border-color: rgb(207 224 245 / 0.3); }
.btn--danger { background: transparent; border-color: rgb(224 86 74 / 0.5); color: #ffb4ab; }
.btn--sm { min-height: 34px; padding: 0 14px; font-size: 0.85rem; }

/* Cartes */
.card {
  background: linear-gradient(180deg, rgb(28 45 77 / 0.72), rgb(19 32 58 / 0.72));
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: clamp(18px, 4vw, 28px);
  box-shadow: var(--shadow-lift);
  backdrop-filter: blur(6px);
}

/* Étiquette de cadeau : papier crème, œillet et ficelle */
.tag-card {
  position: relative;
  background:
    radial-gradient(circle at 24px 24px, var(--night-950) 0 7px, transparent 8px),
    linear-gradient(180deg, var(--cream-50), var(--cream-100));
  color: var(--ink-900);
  border-radius: 18px 18px 18px 18px / 18px 18px 18px 18px;
  padding: 28px 24px 24px 52px;
  box-shadow: var(--shadow-paper);
}
.tag-card::before {
  content: '';
  position: absolute;
  top: 24px; left: 24px;
  width: 7px; height: 7px;
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--gold-600);
}
.tag-card a { color: var(--berry-600); }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  background: rgb(232 184 92 / 0.12);
  border: 1px solid rgb(232 184 92 / 0.3);
  color: var(--gold-300);
  font-size: 0.85rem;
  font-weight: 600;
}

/* Formulaires */
.field { display: flex; flex-direction: column; gap: 6px; }
.field > span { font-size: 0.85rem; font-weight: 600; color: var(--text-muted); }
.field input, .field textarea, .field select {
  width: 100%;
  min-height: 44px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: rgb(7 13 26 / 0.55);
  color: var(--text);
  font: inherit;
}
.field textarea { min-height: 96px; resize: vertical; }
.field input:focus, .field textarea:focus { outline: none; border-color: var(--gold-400); box-shadow: 0 0 0 3px rgb(232 184 92 / 0.2); }

.notice {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  background: rgb(207 224 245 / 0.06);
  border: 1px solid var(--line);
  color: var(--text-muted);
}
.notice--error { background: rgb(200 55 44 / 0.12); border-color: rgb(224 86 74 / 0.4); color: #ffcdc6; }
.notice--success { background: rgb(88 176 138 / 0.12); border-color: rgb(88 176 138 / 0.4); color: var(--pine-300); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 5: Composants de base**

`src/components/PlayerAvatar.vue` :

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { hue, initials } from '@/utils/avatar'

const props = withDefaults(defineProps<{ pseudo: string; size?: 'sm' | 'md' | 'lg' | 'xl' }>(), { size: 'md' })
const style = computed(() => ({ '--h': String(hue(props.pseudo)) }))
</script>

<template>
  <span class="avatar" :class="`avatar--${size}`" :style="style" aria-hidden="true">{{ initials(pseudo) }}</span>
</template>

<style scoped>
.avatar {
  --size: 44px;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, hsl(var(--h) 55% 58%), hsl(var(--h) 45% 32%));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.25), 0 0 0 2px rgb(7 13 26 / 0.8), 0 0 0 3px hsl(var(--h) 40% 50% / 0.5);
  color: #fff;
  font: 700 calc(var(--size) * 0.36) / 1 var(--font-body);
  letter-spacing: 0.02em;
}
.avatar--sm { --size: 32px; }
.avatar--lg { --size: 64px; }
.avatar--xl { --size: 96px; }
</style>
```

`src/components/SnowFall.vue` :

```vue
<script setup lang="ts">
// Flocons générés une fois ; positions et durées aléatoires via variables CSS.
const flakes = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  style: {
    '--x': `${Math.random() * 100}vw`,
    '--drift': `${(Math.random() - 0.5) * 12}vw`,
    '--size': `${2 + Math.random() * 3}px`,
    '--duration': `${14 + Math.random() * 16}s`,
    '--delay': `${-Math.random() * 30}s`,
    '--opacity': String(0.25 + Math.random() * 0.5),
  },
}))
</script>

<template>
  <div class="snow" aria-hidden="true">
    <span v-for="f in flakes" :key="f.id" class="flake" :style="f.style" />
  </div>
</template>

<style scoped>
.snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.flake {
  position: absolute;
  top: -10px;
  left: var(--x);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #fff;
  opacity: var(--opacity);
  filter: blur(0.5px);
  animation: fall var(--duration) linear var(--delay) infinite;
}
@keyframes fall {
  to { transform: translate(var(--drift), 105vh); }
}
@media (prefers-reduced-motion: reduce) {
  .snow { display: none; }
}
</style>
```

`src/components/AppHeader.vue` :

```vue
<script setup lang="ts">
import PlayerAvatar from './PlayerAvatar.vue'
import { useSession } from '@/stores/session'

const session = useSession()
</script>

<template>
  <header class="header">
    <RouterLink to="/" class="brand">
      <span class="brand__mark" aria-hidden="true">✦</span>
      <span>Secret Santa</span>
    </RouterLink>
    <nav class="nav" aria-label="Navigation principale">
      <RouterLink to="/" class="nav__link">Accueil</RouterLink>
      <RouterLink to="/joueurs" class="nav__link">Participants</RouterLink>
      <RouterLink v-if="session.me?.isAdmin" to="/admin" class="nav__link">Admin</RouterLink>
    </nav>
    <RouterLink v-if="session.me" :to="`/joueurs/${session.me.playerId}`" class="me" :title="`Mon profil (${session.me.pseudo})`">
      <PlayerAvatar :pseudo="session.me.pseudo" size="sm" />
      <span class="visually-hidden">Mon profil</span>
    </RouterLink>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(1080px, 100% - 32px);
  margin-inline: auto;
  padding: 14px 0;
  background: linear-gradient(180deg, var(--night-950) 55%, transparent);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
  text-decoration: none;
  font: 600 1.25rem/1 var(--font-display);
  font-variation-settings: 'SOFT' 100, 'WONK' 1;
}
.brand__mark { color: var(--gold-400); font-size: 1.1rem; text-shadow: 0 0 12px rgb(232 184 92 / 0.8); }
.nav { display: flex; gap: 4px; margin-left: auto; overflow-x: auto; }
.nav__link {
  padding: 8px 12px;
  border-radius: var(--radius-pill);
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  white-space: nowrap;
}
.nav__link:hover { color: var(--text); }
.nav__link.router-link-exact-active { color: var(--night-950); background: var(--gold-300); }
.me { display: inline-flex; border-radius: 50%; }
@media (max-width: 480px) {
  .brand span:last-child { display: none; }
}
</style>
```

`src/components/ConfirmDialog.vue` :

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  confirmDisabled?: boolean
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  (open) => {
    if (!dialog.value) return
    if (open && !dialog.value.open) dialog.value.showModal()
    if (!open && dialog.value.open) dialog.value.close()
  },
  { flush: 'post' },
)
</script>

<template>
  <dialog ref="dialog" class="dialog" @cancel.prevent="emit('cancel')">
    <form method="dialog" class="stack" @submit.prevent="emit('confirm')">
      <h2>{{ title }}</h2>
      <div class="stack body"><slot /></div>
      <div class="row actions">
        <button type="button" class="btn btn--ghost" :disabled="busy" @click="emit('cancel')">Annuler</button>
        <button type="submit" class="btn" :class="danger ? 'btn--danger' : 'btn--primary'" :disabled="busy || confirmDisabled">
          {{ busy ? 'Un instant…' : confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(480px, 100% - 32px);
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--night-900);
  color: var(--text);
  box-shadow: var(--shadow-lift);
}
.dialog::backdrop { background: rgb(3 6 14 / 0.7); backdrop-filter: blur(3px); }
.body { color: var(--text-muted); }
.actions { justify-content: flex-end; margin-top: 8px; }
</style>
```

- [ ] **Step 6: Coquille et vues simples**

`src/App.vue` :

```vue
<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import SnowFall from '@/components/SnowFall.vue'
import { useSession } from '@/stores/session'

const session = useSession()
</script>

<template>
  <SnowFall />
  <AppHeader v-if="session.status === 'ready'" />
  <main class="page">
    <p v-if="session.status === 'error'" class="notice notice--error">
      Le serveur ne répond pas. Réessaie dans un instant.
    </p>
    <RouterView v-else />
  </main>
</template>
```

`src/views/NoAccessView.vue` :

```vue
<template>
  <section class="stack center">
    <p class="eyebrow">Accès réservé</p>
    <h1>Pas d'invitation pour ce Secret Santa</h1>
    <p class="muted">Ton compte existe, mais cette application ne t'est pas ouverte. Demande à Nathan de t'ajouter.</p>
    <a class="btn btn--ghost" href="https://dashboard.limperiam.com">Retour au tableau de bord</a>
  </section>
</template>

<style scoped>
.center { align-items: center; text-align: center; padding-top: 12vh; --gap: 20px; }
</style>
```

`src/views/NotFoundView.vue` :

```vue
<template>
  <section class="stack center">
    <p class="eyebrow">404</p>
    <h1>Ce paquet est vide</h1>
    <RouterLink to="/" class="btn btn--primary">Retour à l'accueil</RouterLink>
  </section>
</template>

<style scoped>
.center { align-items: center; text-align: center; padding-top: 12vh; --gap: 20px; }
</style>
```

Vues provisoires (remplacées aux tâches suivantes) — `src/views/HomeView.vue`, `PlayersView.vue`, `AdminView.vue` :

```vue
<template><h1>À venir</h1></template>
```

`src/views/ProfileView.vue` (provisoire) :

```vue
<script setup lang="ts">
defineProps<{ id: number }>()
</script>
<template><h1>À venir</h1></template>
```

- [ ] **Step 7: Vérifier**

Run: `npm test && npm run build`
Expected: PASS (19 tests), build OK.

Vérification visuelle : lancer le backend en mode dev (README du backend), puis `npm run dev`, ouvrir `http://localhost:5173` : en-tête, neige, liens ; `/admin` accessible avec l'utilisateur de dev admin ; sur un écran de 360 px, pas de défilement horizontal.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "Design system, session, routeur et coquille de l'application

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Accueil — compte à rebours, inscription, révélation

**Files:**
- Create: `src/components/CountdownClock.vue`, `src/components/RevealCard.vue`
- Modify: `src/views/HomeView.vue`

**Interfaces:**
- Consumes: `getCurrentEdition`, `setRegistration`, `getMyTarget`, `ApiError`, `useCountdown`, `formatDateTime`, `PlayerAvatar`.
- Produces: `CountdownClock` (prop `deadline: string` ; event `done` émis une fois, immédiatement si déjà passée) ; `RevealCard` (props `target: PlayerRef`, `year: number`).

- [ ] **Step 1: `CountdownClock.vue`**

```vue
<script setup lang="ts">
import { computed, toRef, watch } from 'vue'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps<{ deadline: string }>()
const emit = defineEmits<{ done: [] }>()

const target = computed(() => new Date(toRef(props, 'deadline').value))
const left = useCountdown(target)

watch(
  () => left.value?.done,
  (done) => {
    if (done) emit('done')
  },
  { immediate: true },
)

const units = computed(() => {
  const l = left.value
  if (!l) return []
  return [
    { value: l.days, label: l.days > 1 ? 'jours' : 'jour' },
    { value: l.hours, label: 'h' },
    { value: l.minutes, label: 'min' },
    { value: l.seconds, label: 's' },
  ]
})
</script>

<template>
  <div class="clock" role="timer" aria-live="off">
    <div v-for="u in units" :key="u.label" class="unit">
      <span class="value">{{ String(u.value).padStart(2, '0') }}</span>
      <span class="label">{{ u.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.clock { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; max-width: 460px; }
.unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14px 6px 10px;
  border-radius: var(--radius-md);
  background: rgb(7 13 26 / 0.6);
  border: 1px solid rgb(232 184 92 / 0.25);
  box-shadow: inset 0 0 24px rgb(232 184 92 / 0.06);
}
.value {
  font: 600 clamp(1.8rem, 7vw, 2.6rem) / 1 var(--font-display);
  font-variant-numeric: tabular-nums;
  color: var(--gold-300);
  text-shadow: 0 0 18px rgb(232 184 92 / 0.35);
}
.label { margin-top: 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--text-faint); }
</style>
```

- [ ] **Step 2: `RevealCard.vue`**

```vue
<script setup lang="ts">
import { ref } from 'vue'
import PlayerAvatar from './PlayerAvatar.vue'
import type { PlayerRef } from '@/api/types'

const props = defineProps<{ target: PlayerRef; year: number }>()

const key = `santa-revealed-${props.year}`
function readRevealed(): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}
const revealed = ref(readRevealed())

function reveal() {
  revealed.value = true
  try {
    localStorage.setItem(key, '1')
  } catch {
    /* navigation privée : on oublie simplement */
  }
}
</script>

<template>
  <div class="scene">
    <button
      class="card3d"
      :class="{ 'is-revealed': revealed }"
      type="button"
      :aria-pressed="revealed"
      :aria-label="revealed ? `Ta cible : ${target.pseudo}` : 'Découvrir ma cible'"
      @click="reveal"
    >
      <span class="face front" aria-hidden="true">
        <span class="ribbon ribbon--v" />
        <span class="ribbon ribbon--h" />
        <span class="bow">🎀</span>
        <span class="hint">Touche pour ouvrir</span>
      </span>
      <span class="face back">
        <span class="eyebrow">Tu offres un cadeau à</span>
        <PlayerAvatar :pseudo="target.pseudo" size="xl" />
        <span class="name">{{ target.pseudo }}</span>
      </span>
    </button>
    <RouterLink v-if="revealed" :to="`/joueurs/${target.playerId}`" class="btn btn--ghost profile-link">
      Voir ses cadeaux des années passées
    </RouterLink>
  </div>
</template>

<style scoped>
.scene { display: flex; flex-direction: column; align-items: center; gap: 18px; perspective: 1400px; }
.card3d {
  position: relative;
  width: min(340px, 100%);
  aspect-ratio: 4 / 5;
  border: 0;
  padding: 0;
  background: none;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 900ms var(--ease-out);
}
.card3d.is-revealed { transform: rotateY(180deg); cursor: default; }
.face {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-lg);
  backface-visibility: hidden;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.front {
  background:
    repeating-linear-gradient(45deg, rgb(255 255 255 / 0.05) 0 12px, transparent 12px 24px),
    linear-gradient(160deg, var(--berry-400), var(--berry-600));
  box-shadow: var(--shadow-paper);
  animation: breathe 3.2s ease-in-out infinite;
}
.ribbon { position: absolute; background: linear-gradient(90deg, var(--gold-600), var(--gold-300), var(--gold-600)); }
.ribbon--v { top: 0; bottom: 0; left: calc(50% - 16px); width: 32px; }
.ribbon--h { left: 0; right: 0; top: calc(42% - 16px); height: 32px; background: linear-gradient(180deg, var(--gold-600), var(--gold-300), var(--gold-600)); }
.bow { position: relative; font-size: 4rem; top: -6%; filter: drop-shadow(0 6px 10px rgb(0 0 0 / 0.35)); }
.hint {
  position: absolute;
  bottom: 22px;
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  background: rgb(7 13 26 / 0.55);
  color: var(--cream-50);
  font-weight: 600;
  font-size: 0.9rem;
}
.back {
  transform: rotateY(180deg);
  background: linear-gradient(180deg, var(--cream-50), var(--cream-100));
  color: var(--ink-900);
  box-shadow: var(--shadow-paper);
  padding: 24px;
  text-align: center;
}
.back .eyebrow { color: var(--berry-600); }
.name {
  font: 600 clamp(2rem, 8vw, 2.8rem) / 1.05 var(--font-display);
  font-variation-settings: 'SOFT' 100, 'WONK' 1;
  word-break: break-word;
}
@keyframes breathe {
  0%, 100% { transform: translateY(0) rotate(-0.6deg); }
  50% { transform: translateY(-6px) rotate(0.6deg); }
}
</style>
```

- [ ] **Step 3: `HomeView.vue`**

```vue
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import CountdownClock from '@/components/CountdownClock.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import RevealCard from '@/components/RevealCard.vue'
import { ApiError } from '@/api/client'
import { getCurrentEdition, getMyTarget, setRegistration } from '@/api/endpoints'
import type { Edition, PlayerRef } from '@/api/types'
import { useSession } from '@/stores/session'
import { formatDateTime } from '@/utils/datetime'

const session = useSession()
const edition = ref<Edition | null>(null)
const target = ref<PlayerRef | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const closed = ref(false)
let refreshTimer: ReturnType<typeof setTimeout> | undefined

async function refresh() {
  error.value = ''
  try {
    edition.value = await getCurrentEdition()
    target.value = null
    if (edition.value?.status === 'drawn' && edition.value.myRegistration) {
      try {
        target.value = await getMyTarget()
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 404)) throw e
      }
    }
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Impossible de charger le Secret Santa.'
  } finally {
    loading.value = false
  }
}

async function answer(participating: boolean) {
  saving.value = true
  error.value = ''
  try {
    edition.value = await setRegistration(participating)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : "Ta réponse n'a pas été enregistrée."
    if (e instanceof ApiError && e.code === 'REGISTRATION_CLOSED') closed.value = true
  } finally {
    saving.value = false
  }
}

/** Deadline atteinte : le tirage part dans la minute, on recharge ensuite. */
function onDeadline() {
  closed.value = true
  clearTimeout(refreshTimer)
  refreshTimer = setTimeout(refresh, 70_000)
}

const participants = computed(() => edition.value?.participants ?? [])
const answeredYes = computed(() => edition.value?.myRegistration === true)
const answeredNo = computed(() => edition.value?.myRegistration === false)

onMounted(refresh)
onUnmounted(() => clearTimeout(refreshTimer))
</script>

<template>
  <p v-if="loading" class="muted">Chargement…</p>

  <section v-else-if="!edition" class="hero stack">
    <p class="eyebrow">Secret Santa</p>
    <h1>Le traîneau n'est pas encore parti</h1>
    <p class="muted lead">Aucune édition n'est ouverte cette année pour l'instant. Tu recevras un mail dès que les inscriptions commencent.</p>
  </section>

  <template v-else>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <!-- Inscriptions ouvertes -->
    <section v-if="edition.status === 'open'" class="grid">
      <div class="hero stack">
        <p class="eyebrow">Secret Santa {{ edition.year }}</p>
        <h1 v-if="!closed">Tu en es, cette année&nbsp;?</h1>
        <h1 v-else>Les jeux sont faits</h1>
        <p class="muted lead">
          <template v-if="!closed">Réponds avant le <strong>{{ formatDateTime(edition.deadline) }}</strong>. Sans réponse, tu ne participes pas.</template>
          <template v-else>Le tirage part dans un instant : ta cible arrive par mail et ici même.</template>
        </p>
        <CountdownClock :deadline="edition.deadline" @done="onDeadline" />
        <div class="row choices" role="group" aria-label="Ta participation">
          <button
            type="button"
            class="btn choice"
            :class="answeredYes ? 'btn--primary' : 'btn--ghost'"
            :aria-pressed="answeredYes"
            :disabled="saving || closed"
            @click="answer(true)"
          >
            🎁 Je participe
          </button>
          <button
            type="button"
            class="btn choice"
            :class="answeredNo ? 'btn--primary' : 'btn--ghost'"
            :aria-pressed="answeredNo"
            :disabled="saving || closed"
            @click="answer(false)"
          >
            Pas cette année
          </button>
        </div>
        <p v-if="answeredYes" class="notice notice--success">C'est noté&nbsp;! Tu peux changer d'avis jusqu'à la fin du compte à rebours.</p>
      </div>

      <aside class="tag-card stack side">
        <p class="eyebrow tag-eyebrow">Budget</p>
        <p class="budget">{{ edition.budgetEur }}&nbsp;€ <span>maximum</span></p>
        <p class="eyebrow tag-eyebrow">{{ participants.length }} {{ participants.length > 1 ? 'lutins inscrits' : 'lutin inscrit' }}</p>
        <ul v-if="participants.length" class="people">
          <li v-for="p in participants" :key="p.playerId">
            <RouterLink :to="`/joueurs/${p.playerId}`" class="person">
              <PlayerAvatar :pseudo="p.pseudo" size="sm" />
              <span>{{ p.pseudo }}</span>
            </RouterLink>
          </li>
        </ul>
        <p v-else class="empty">Personne pour l'instant. Montre l'exemple&nbsp;!</p>
      </aside>
    </section>

    <!-- Tirage effectué -->
    <section v-else-if="edition.status === 'drawn'" class="stack center">
      <p class="eyebrow">Secret Santa {{ edition.year }} · budget {{ edition.budgetEur }}&nbsp;€</p>
      <template v-if="target">
        <h1>Le tirage a parlé</h1>
        <RevealCard :target="target" :year="edition.year" />
      </template>
      <template v-else>
        <h1>Le tirage a eu lieu</h1>
        <p class="muted lead">Tu ne participes pas cette année. Rendez-vous l'an prochain&nbsp;!</p>
      </template>
      <RouterLink to="/joueurs" class="btn btn--ghost">Voir les participants</RouterLink>
    </section>

    <!-- Échec -->
    <section v-else class="hero stack">
      <p class="eyebrow">Secret Santa {{ edition.year }}</p>
      <h1>Petit contretemps au pôle Nord</h1>
      <p class="muted lead">Le tirage n'a pas pu se faire. L'organisateur est prévenu et va relancer les inscriptions.</p>
      <p v-if="session.me?.isAdmin && edition.failureReason" class="notice notice--error">{{ edition.failureReason }}</p>
    </section>
  </template>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 56px); align-items: start; }
@media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
.hero { --gap: 22px; padding-top: 4vh; }
.lead { font-size: 1.1rem; max-width: 52ch; }
.lead strong { color: var(--text); }
.choices { margin-top: 6px; }
.choice { min-height: 52px; padding: 0 26px; font-size: 1rem; }
.center { align-items: center; text-align: center; --gap: 22px; padding-top: 3vh; }
.side { --gap: 10px; margin-top: 4vh; transform: rotate(1.2deg); }
.tag-eyebrow { color: var(--berry-600); }
.budget { font: 600 2.4rem/1 var(--font-display); margin-bottom: 14px; }
.budget span { font: 500 1rem var(--font-body); color: var(--ink-600); }
.people { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.person { display: flex; align-items: center; gap: 10px; color: var(--ink-900); text-decoration: none; font-weight: 600; }
.person:hover span { text-decoration: underline; }
.empty { color: var(--ink-600); }
</style>
```

- [ ] **Step 4: Vérifier**

Run: `npm run build && npm test`
Expected: OK.

Vérification manuelle (backend en dev, utilisateur admin) :
1. Sans édition : message d'attente.
2. `curl` de création d'édition (README du backend) avec une deadline à +3 min, recharger : compte à rebours, boutons, budget ; « Je participe » → le bouton passe en rouge plein, mon avatar apparaît dans la liste.
3. À la deadline : titre « Les jeux sont faits », boutons désactivés ; ~70 s plus tard, rechargement automatique. En dev avec un seul utilisateur, le tirage échoue (moins de 3) → écran « Petit contretemps » avec la raison (admin).
4. Largeur 360 px : la colonne latérale passe dessous, pas de défilement horizontal.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Accueil : compte à rebours, inscription et révélation de la cible

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Participants, profils et cadeaux

**Files:**
- Create: `src/components/GiftCard.vue`, `src/components/GiftForm.vue`
- Modify: `src/views/PlayersView.vue`, `src/views/ProfileView.vue`

**Interfaces:**
- Consumes: `listPlayers`, `getProfile`, `createGift`, `updateGift`, `deleteGift`, `useSession`, `PlayerAvatar`, `ConfirmDialog`.
- Produces: `GiftCard` (props `gift: Gift`, `editable: boolean` ; events `edit`, `remove`) ; `GiftForm` (prop `gift?: Gift` ; events `saved: [Gift]`, `cancel`).

- [ ] **Step 1: `PlayersView.vue`**

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { ApiError } from '@/api/client'
import { listPlayers } from '@/api/endpoints'
import type { PlayerRef } from '@/api/types'

const players = ref<PlayerRef[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    players.value = await listPlayers()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Impossible de charger les participants.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="stack" style="--gap: 28px">
    <header class="stack" style="--gap: 10px">
      <p class="eyebrow">La bande</p>
      <h1>Les lutins</h1>
      <p class="muted">Tous ceux qui ont déjà joué. Clique sur quelqu'un pour voir les cadeaux qu'il a reçus.</p>
    </header>

    <p v-if="loading" class="muted">Chargement…</p>
    <p v-else-if="error" class="notice notice--error">{{ error }}</p>
    <p v-else-if="!players.length" class="notice">Personne n'a encore joué. Ça viendra&nbsp;!</p>

    <ul v-else class="grid">
      <li v-for="(p, i) in players" :key="p.playerId" :style="{ '--i': i }">
        <RouterLink :to="`/joueurs/${p.playerId}`" class="player">
          <PlayerAvatar :pseudo="p.pseudo" size="lg" />
          <span class="name">{{ p.pseudo }}</span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
}
.grid li { animation: rise 500ms var(--ease-out) both; animation-delay: calc(var(--i) * 40ms); }
.player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 22px 12px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: rgb(19 32 58 / 0.55);
  color: var(--text);
  text-decoration: none;
  transition: transform 180ms var(--ease-out), border-color 180ms, background-color 180ms;
}
.player:hover { transform: translateY(-3px) rotate(-0.6deg); border-color: rgb(232 184 92 / 0.45); background: rgb(28 45 77 / 0.7); }
.name { font-weight: 600; text-align: center; word-break: break-word; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
</style>
```

- [ ] **Step 2: `GiftCard.vue`**

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { Gift } from '@/api/types'

defineProps<{ gift: Gift; editable: boolean }>()
const emit = defineEmits<{ edit: []; remove: [] }>()
const viewer = ref<HTMLDialogElement | null>(null)
</script>

<template>
  <article class="gift">
    <button v-if="gift.photoUrl" type="button" class="thumb" @click="viewer?.showModal()">
      <img :src="gift.photoUrl" :alt="`Photo : ${gift.description}`" loading="lazy" />
    </button>
    <div v-else class="thumb thumb--empty" aria-hidden="true">🎁</div>
    <p class="desc">{{ gift.description }}</p>
    <div v-if="editable" class="row actions">
      <button type="button" class="btn btn--ghost btn--sm" @click="emit('edit')">Modifier</button>
      <button type="button" class="btn btn--danger btn--sm" @click="emit('remove')">Supprimer</button>
    </div>
    <dialog v-if="gift.photoUrl" ref="viewer" class="viewer" @click="viewer?.close()">
      <img :src="gift.photoUrl" :alt="`Photo : ${gift.description}`" />
      <p>{{ gift.description }}</p>
    </dialog>
  </article>
</template>

<style scoped>
.gift {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 12px 16px;
  border-radius: var(--radius-md);
  background: var(--cream-50);
  color: var(--ink-900);
  box-shadow: var(--shadow-paper);
}
.gift:nth-child(odd) { transform: rotate(-0.8deg); }
.gift:nth-child(even) { transform: rotate(0.7deg); }
.thumb { padding: 0; border: 0; border-radius: 8px; overflow: hidden; aspect-ratio: 4 / 3; background: var(--cream-200); cursor: zoom-in; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.thumb--empty { display: grid; place-items: center; font-size: 2.4rem; cursor: default; }
.desc { font-weight: 500; overflow-wrap: anywhere; }
.actions { --gap: 8px; }
.actions .btn--ghost { color: var(--ink-900); border-color: rgb(27 31 42 / 0.2); }
.actions .btn--danger { color: var(--berry-600); border-color: rgb(165 42 33 / 0.35); }
.viewer {
  max-width: min(900px, 100% - 32px);
  padding: 12px;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--cream-50);
  color: var(--ink-900);
  cursor: zoom-out;
}
.viewer::backdrop { background: rgb(3 6 14 / 0.85); }
.viewer img { max-height: 75vh; margin-inline: auto; border-radius: 10px; }
.viewer p { padding: 10px 4px 2px; }
</style>
```

- [ ] **Step 3: `GiftForm.vue`**

```vue
<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { ApiError } from '@/api/client'
import { createGift, updateGift } from '@/api/endpoints'
import type { Gift } from '@/api/types'

const props = defineProps<{ gift?: Gift }>()
const emit = defineEmits<{ saved: [Gift]; cancel: [] }>()

const thisYear = new Date().getFullYear()
const year = ref(props.gift?.year ?? thisYear)
const description = ref(props.gift?.description ?? '')
const file = ref<File | null>(null)
const removePhoto = ref(false)
const preview = ref<string | null>(null)
const saving = ref(false)
const error = ref('')

const currentPhoto = computed(() => (removePhoto.value ? null : (preview.value ?? props.gift?.photoUrl ?? null)))

function onFile(event: Event) {
  const f = (event.target as HTMLInputElement).files?.[0] ?? null
  if (preview.value) URL.revokeObjectURL(preview.value)
  file.value = f
  preview.value = f ? URL.createObjectURL(f) : null
  removePhoto.value = false
}

function dropPhoto() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = null
  file.value = null
  removePhoto.value = true
}

onUnmounted(() => {
  if (preview.value) URL.revokeObjectURL(preview.value)
})

async function submit() {
  saving.value = true
  error.value = ''
  const form = new FormData()
  form.set('year', String(year.value))
  form.set('description', description.value)
  if (file.value) form.set('photo', file.value)
  if (removePhoto.value) form.set('removePhoto', 'true')
  try {
    const saved = props.gift ? await updateGift(props.gift.id, form) : await createGift(form)
    emit('saved', saved)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : "Le cadeau n'a pas été enregistré."
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="card stack form" @submit.prevent="submit">
    <h3>{{ gift ? 'Modifier ce cadeau' : 'Ajouter un cadeau reçu' }}</h3>
    <div class="row fields">
      <label class="field year">
        <span>Année</span>
        <input v-model.number="year" type="number" min="2000" :max="thisYear + 1" required />
      </label>
      <label class="field grow">
        <span>Le cadeau</span>
        <textarea v-model="description" maxlength="500" required placeholder="Un pull avec un renne qui clignote…" />
      </label>
    </div>
    <div class="row photo">
      <img v-if="currentPhoto" :src="currentPhoto" alt="Aperçu de la photo" class="preview" />
      <label class="btn btn--ghost btn--sm">
        {{ currentPhoto ? 'Changer la photo' : 'Ajouter une photo' }}
        <input type="file" accept="image/jpeg,image/png,image/webp" class="visually-hidden" @change="onFile" />
      </label>
      <button v-if="currentPhoto" type="button" class="btn btn--ghost btn--sm" @click="dropPhoto">Retirer la photo</button>
      <span class="muted hint">JPEG, PNG ou WebP, 5&nbsp;Mo max.</span>
    </div>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>
    <div class="row end">
      <button type="button" class="btn btn--ghost" :disabled="saving" @click="emit('cancel')">Annuler</button>
      <button type="submit" class="btn btn--primary" :disabled="saving">{{ saving ? 'Enregistrement…' : 'Enregistrer' }}</button>
    </div>
  </form>
</template>

<style scoped>
.form { --gap: 18px; }
.fields { align-items: flex-start; }
.year { width: 120px; }
.grow { flex: 1 1 260px; }
.photo { --gap: 10px; }
.preview { width: 72px; height: 72px; object-fit: cover; border-radius: 10px; }
.hint { font-size: 0.85rem; }
.end { justify-content: flex-end; }
</style>
```

- [ ] **Step 4: `ProfileView.vue`**

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import GiftCard from '@/components/GiftCard.vue'
import GiftForm from '@/components/GiftForm.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { ApiError } from '@/api/client'
import { deleteGift, getProfile } from '@/api/endpoints'
import type { Gift, Profile } from '@/api/types'
import { useSession } from '@/stores/session'

const props = defineProps<{ id: number }>()
const session = useSession()

const profile = ref<Profile | null>(null)
const loading = ref(true)
const error = ref('')
const editing = ref<Gift | 'new' | null>(null)
const toDelete = ref<Gift | null>(null)
const deleting = ref(false)

const isMine = computed(() => session.me?.playerId === props.id)
const byYear = computed(() => {
  const groups = new Map<number, Gift[]>()
  for (const g of profile.value?.gifts ?? []) groups.set(g.year, [...(groups.get(g.year) ?? []), g])
  return [...groups.entries()].sort(([a], [b]) => b - a)
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    profile.value = await getProfile(props.id)
  } catch (e) {
    profile.value = null
    error.value = e instanceof ApiError && e.status === 404 ? "Ce lutin n'existe pas." : 'Impossible de charger ce profil.'
  } finally {
    loading.value = false
  }
}

function onSaved(gift: Gift) {
  if (!profile.value) return
  const others = profile.value.gifts.filter((g) => g.id !== gift.id)
  profile.value.gifts = [gift, ...others].sort((a, b) => b.year - a.year || b.id - a.id)
  editing.value = null
}

async function confirmDelete() {
  if (!toDelete.value || !profile.value) return
  deleting.value = true
  try {
    await deleteGift(toDelete.value.id)
    profile.value.gifts = profile.value.gifts.filter((g) => g.id !== toDelete.value!.id)
    toDelete.value = null
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Suppression impossible.'
  } finally {
    deleting.value = false
  }
}

watch(() => props.id, load, { immediate: true })
</script>

<template>
  <p v-if="loading" class="muted">Chargement…</p>
  <p v-else-if="!profile" class="notice notice--error">{{ error }}</p>

  <section v-else class="stack" style="--gap: 32px">
    <header class="row head">
      <PlayerAvatar :pseudo="profile.pseudo" size="xl" />
      <div class="stack" style="--gap: 6px">
        <p class="eyebrow">{{ isMine ? 'Mon profil' : 'Profil' }}</p>
        <h1>{{ profile.pseudo }}</h1>
        <p class="muted">
          {{ profile.gifts.length ? `${profile.gifts.length} cadeau${profile.gifts.length > 1 ? 'x' : ''} reçu${profile.gifts.length > 1 ? 's' : ''}` : 'Aucun cadeau renseigné pour l’instant.' }}
        </p>
      </div>
      <button v-if="isMine && editing === null" type="button" class="btn btn--primary add" @click="editing = 'new'">
        + Ajouter un cadeau
      </button>
    </header>

    <p v-if="error" class="notice notice--error">{{ error }}</p>

    <GiftForm v-if="editing === 'new'" @saved="onSaved" @cancel="editing = null" />

    <div v-for="[year, gifts] in byYear" :key="year" class="stack year">
      <h2 class="year__title"><span>{{ year }}</span></h2>
      <div class="gifts">
        <template v-for="g in gifts" :key="g.id">
          <GiftForm v-if="editing !== 'new' && editing?.id === g.id" :gift="g" class="span-all" @saved="onSaved" @cancel="editing = null" />
          <GiftCard v-else :gift="g" :editable="isMine" @edit="editing = g" @remove="toDelete = g" />
        </template>
      </div>
    </div>

    <p v-if="!profile.gifts.length && isMine && editing === null" class="notice">
      Note ici les cadeaux que tu as reçus au fil des Secret Santa : ça aidera tes futurs lutins.
    </p>

    <ConfirmDialog
      :open="toDelete !== null"
      title="Supprimer ce cadeau ?"
      confirm-label="Supprimer"
      danger
      :busy="deleting"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    >
      <p>« {{ toDelete?.description }} » disparaîtra de ton historique.</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.head { --gap: 20px; align-items: center; }
.add { margin-left: auto; }
@media (max-width: 560px) { .add { margin-left: 0; width: 100%; } }
.year { --gap: 16px; }
.year__title { display: flex; align-items: center; gap: 14px; font-size: 1.5rem; color: var(--gold-300); }
.year__title::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, rgb(232 184 92 / 0.4), transparent); }
.gifts { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 18px; }
.span-all { grid-column: 1 / -1; }
</style>
```

- [ ] **Step 5: Vérifier**

Run: `npm run build && npm test`
Expected: OK.

Vérification manuelle : sur mon profil, ajouter un cadeau avec photo (aperçu local), le modifier en retirant la photo, le supprimer (dialogue de confirmation) ; la photo s'ouvre en grand au clic ; `/joueurs` me liste dès que j'ai un cadeau ; `/joueurs/9999` → « Ce lutin n'existe pas. » ; 360 px sans défilement horizontal.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Participants, profils et historique des cadeaux

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Administration

**Files:**
- Create: `src/views/admin/EditionForm.vue`, `src/views/admin/RegistrationsTable.vue`, `src/views/admin/MailStatusTable.vue`, `src/views/admin/LegacyImport.vue`
- Modify: `src/views/AdminView.vue`

**Interfaces:**
- Consumes: `getCurrentEdition`, `getDirectory`, `createEdition`, `patchEdition`, `setRegistrationFor`, `drawNow`, `cancelDraw`, `getMails`, `resendMail`, `importLegacy`, `toLocalInput`, `fromLocalInput`, `formatDateTime`, `CountdownClock`, `ConfirmDialog`, `PlayerAvatar`.
- Produces: `EditionForm` (props `initial?: { budgetEur: number; deadline: string }`, `submitLabel: string`, `busy?: boolean` ; event `submit: [{ budgetEur: number; deadline: string }]`) ; `RegistrationsTable` (props `rows: DirectoryEntry[]`, `disabled: boolean` ; event `change: [playerId: number, value: boolean | null]`) ; `MailStatusTable` (props `rows: MailRow[]` ; event `resend: [playerId: number]`) ; `LegacyImport` (autonome).

- [ ] **Step 1: `EditionForm.vue`**

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { fromLocalInput, toLocalInput } from '@/utils/datetime'

const props = defineProps<{ initial?: { budgetEur: number; deadline: string }; submitLabel: string; busy?: boolean }>()
const emit = defineEmits<{ submit: [{ budgetEur: number; deadline: string }] }>()

function defaultDeadline(): string {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  d.setHours(20, 0, 0, 0)
  return d.toISOString()
}

const budget = ref(props.initial?.budgetEur ?? 30)
const deadline = ref(toLocalInput(props.initial?.deadline ?? defaultDeadline()))

function submit() {
  emit('submit', { budgetEur: budget.value, deadline: fromLocalInput(deadline.value) })
}
</script>

<template>
  <form class="row form" @submit.prevent="submit">
    <label class="field budget">
      <span>Budget max (€)</span>
      <input v-model.number="budget" type="number" min="1" max="1000" required />
    </label>
    <label class="field deadline">
      <span>Fin des inscriptions</span>
      <input v-model="deadline" type="datetime-local" required />
    </label>
    <button type="submit" class="btn btn--primary" :disabled="busy">{{ busy ? 'Un instant…' : submitLabel }}</button>
  </form>
</template>

<style scoped>
.form { align-items: flex-end; --gap: 14px; }
.budget { width: 150px; }
.deadline { flex: 1 1 220px; }
</style>
```

- [ ] **Step 2: `RegistrationsTable.vue`**

```vue
<script setup lang="ts">
import { computed } from 'vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import type { DirectoryEntry } from '@/api/types'

const props = defineProps<{ rows: DirectoryEntry[]; disabled: boolean }>()
const emit = defineEmits<{ change: [playerId: number, value: boolean | null] }>()

const options: { value: boolean | null; label: string }[] = [
  { value: true, label: 'Oui' },
  { value: false, label: 'Non' },
  { value: null, label: '—' },
]

const counts = computed(() => ({
  yes: props.rows.filter((r) => r.registration === true).length,
  no: props.rows.filter((r) => r.registration === false).length,
  none: props.rows.filter((r) => r.registration === null).length,
}))
</script>

<template>
  <div class="stack" style="--gap: 12px">
    <p class="row counts">
      <span class="chip">✓ {{ counts.yes }} participent</span>
      <span class="chip chip--muted">✗ {{ counts.no }} déclinent</span>
      <span class="chip chip--muted">… {{ counts.none }} sans réponse</span>
    </p>
    <ul class="list">
      <li v-for="r in rows" :key="r.playerId" class="item">
        <PlayerAvatar :pseudo="r.pseudo" size="sm" />
        <div class="who">
          <span class="pseudo">{{ r.pseudo }}</span>
          <span class="email">{{ r.email }}</span>
        </div>
        <span v-if="r.answeredByAdmin" class="by-admin" title="Réponse saisie par l'admin">par toi</span>
        <div class="segmented" role="group" :aria-label="`Participation de ${r.pseudo}`">
          <button
            v-for="o in options"
            :key="String(o.value)"
            type="button"
            :class="{ on: r.registration === o.value }"
            :aria-pressed="r.registration === o.value"
            :disabled="disabled"
            @click="r.registration !== o.value && emit('change', r.playerId, o.value)"
          >
            {{ o.label }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.counts { --gap: 8px; }
.chip--muted { background: rgb(207 224 245 / 0.06); border-color: var(--line); color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.who { display: flex; flex-direction: column; min-width: 0; flex: 1 1 160px; }
.pseudo { font-weight: 600; }
.email { font-size: 0.82rem; color: var(--text-faint); overflow: hidden; text-overflow: ellipsis; }
.by-admin { font-size: 0.75rem; color: var(--gold-400); }
.segmented { display: inline-flex; border: 1px solid var(--line); border-radius: var(--radius-pill); overflow: hidden; }
.segmented button {
  min-width: 48px;
  min-height: 36px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font: 600 0.85rem var(--font-body);
  cursor: pointer;
}
.segmented button + button { border-left: 1px solid var(--line); }
.segmented button.on { background: var(--gold-300); color: var(--night-950); }
.segmented button:disabled { cursor: not-allowed; opacity: 0.6; }
</style>
```

- [ ] **Step 3: `MailStatusTable.vue`**

```vue
<script setup lang="ts">
import type { MailRow, MailStatus } from '@/api/types'

defineProps<{ rows: MailRow[] }>()
const emit = defineEmits<{ resend: [playerId: number] }>()

const labels: Record<MailStatus, string> = { pending: 'En attente', sent: 'Envoyé', failed: 'Échec', none: '—' }
</script>

<template>
  <ul class="list">
    <li v-for="r in rows" :key="r.playerId" class="item">
      <span class="pseudo">{{ r.pseudo }}</span>
      <span class="status" :class="`status--${r.mailStatus}`">{{ labels[r.mailStatus] }}</span>
      <span v-if="r.mailError" class="error" :title="r.mailError">{{ r.mailError }}</span>
      <button type="button" class="btn btn--ghost btn--sm resend" :disabled="r.mailStatus === 'pending'" @click="emit('resend', r.playerId)">
        Renvoyer
      </button>
    </li>
  </ul>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; }
.item { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 0; border-bottom: 1px solid var(--line); }
.pseudo { font-weight: 600; flex: 1 1 140px; }
.status { font-size: 0.8rem; font-weight: 700; padding: 3px 10px; border-radius: var(--radius-pill); }
.status--sent { background: rgb(88 176 138 / 0.15); color: var(--pine-300); }
.status--pending { background: rgb(232 184 92 / 0.15); color: var(--gold-300); }
.status--failed { background: rgb(200 55 44 / 0.18); color: #ffb4ab; }
.status--none { color: var(--text-faint); }
.error { flex-basis: 100%; font-size: 0.8rem; color: #ffb4ab; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.resend { margin-left: auto; }
</style>
```

- [ ] **Step 4: `LegacyImport.vue`**

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ApiError } from '@/api/client'
import { importLegacy } from '@/api/endpoints'
import type { ImportReport, SkippedLine } from '@/api/types'

const year = ref(new Date().getFullYear() - 1)
const budget = ref(30)
const file = ref<File | null>(null)
const busy = ref(false)
const report = ref<ImportReport | null>(null)
const error = ref('')
const skipped = ref<SkippedLine[]>([])

async function submit() {
  if (!file.value) return
  busy.value = true
  error.value = ''
  report.value = null
  skipped.value = []
  const form = new FormData()
  form.set('year', String(year.value))
  form.set('budgetEur', String(budget.value))
  form.set('file', file.value)
  try {
    report.value = await importLegacy(form)
    skipped.value = report.value.skipped
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Import impossible.'
    const body = e instanceof ApiError ? (e.body as { skipped?: SkippedLine[] } | null) : null
    skipped.value = body?.skipped ?? []
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="stack" style="--gap: 14px" @submit.prevent="submit">
    <p class="muted">
      Reprend le <code>players.txt</code> de l'ancienne version (<code>nom;email;cible</code>) comme tirage d'une année passée,
      pour que personne ne retombe sur la même personne.
    </p>
    <div class="row" style="--gap: 14px; align-items: flex-end">
      <label class="field" style="width: 120px">
        <span>Année</span>
        <input v-model.number="year" type="number" min="2000" :max="new Date().getFullYear()" required />
      </label>
      <label class="field" style="width: 140px">
        <span>Budget (€)</span>
        <input v-model.number="budget" type="number" min="1" max="1000" required />
      </label>
      <label class="field" style="flex: 1 1 220px">
        <span>Fichier</span>
        <input type="file" accept=".txt,text/plain" required @change="file = ($event.target as HTMLInputElement).files?.[0] ?? null" />
      </label>
      <button type="submit" class="btn btn--ghost" :disabled="busy || !file">{{ busy ? 'Import…' : 'Importer' }}</button>
    </div>
    <p v-if="report" class="notice notice--success">{{ report.imported }} paires importées pour {{ report.year }}.</p>
    <p v-if="error" class="notice notice--error">{{ error }}</p>
    <ul v-if="skipped.length" class="skipped">
      <li v-for="s in skipped" :key="s.line">Ligne {{ s.line }} ignorée : {{ s.reason }}</li>
    </ul>
  </form>
</template>

<style scoped>
.skipped { margin: 0; padding-left: 20px; color: var(--text-muted); font-size: 0.9rem; }
code { font-size: 0.9em; color: var(--gold-300); }
</style>
```

- [ ] **Step 5: `AdminView.vue`**

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import CountdownClock from '@/components/CountdownClock.vue'
import EditionForm from './admin/EditionForm.vue'
import LegacyImport from './admin/LegacyImport.vue'
import MailStatusTable from './admin/MailStatusTable.vue'
import RegistrationsTable from './admin/RegistrationsTable.vue'
import { ApiError } from '@/api/client'
import {
  cancelDraw,
  createEdition,
  drawNow,
  getCurrentEdition,
  getDirectory,
  getMails,
  patchEdition,
  resendMail,
  setRegistrationFor,
} from '@/api/endpoints'
import type { DirectoryEntry, Edition, MailRow } from '@/api/types'
import { formatDateTime, fromLocalInput, toLocalInput } from '@/utils/datetime'

const edition = ref<Edition | null>(null)
const directory = ref<DirectoryEntry[]>([])
const mails = ref<MailRow[]>([])
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const flash = ref('')

const confirmDraw = ref(false)
const confirmCancel = ref(false)
const cancelUnderstood = ref(false)
const cancelDeadline = ref('')

function fail(e: unknown, fallback: string) {
  error.value = e instanceof ApiError ? e.message : fallback
}

async function load() {
  error.value = ''
  try {
    const [e, d] = await Promise.all([getCurrentEdition(), getDirectory()])
    edition.value = e
    directory.value = d
    mails.value = e?.status === 'drawn' ? await getMails() : []
  } catch (e) {
    fail(e, "Impossible de charger l'administration.")
  } finally {
    loading.value = false
  }
}

async function run(action: () => Promise<unknown>, success: string, fallback: string) {
  busy.value = true
  error.value = ''
  flash.value = ''
  try {
    await action()
    flash.value = success
    await load()
  } catch (e) {
    fail(e, fallback)
    await load()
  } finally {
    busy.value = false
  }
}

const onCreate = (data: { budgetEur: number; deadline: string }) =>
  run(() => createEdition(data), 'Édition créée : l’annonce part à tout le monde.', 'Création impossible.')

const onPatch = (data: { budgetEur: number; deadline: string }) =>
  run(() => patchEdition(data), 'Édition mise à jour.', 'Mise à jour impossible.')

async function onRegistration(playerId: number, value: boolean | null) {
  const row = directory.value.find((r) => r.playerId === playerId)
  const previous = row ? { registration: row.registration, answeredByAdmin: row.answeredByAdmin } : null
  if (row) Object.assign(row, { registration: value, answeredByAdmin: value !== null })
  try {
    await setRegistrationFor(playerId, value)
    edition.value = await getCurrentEdition()
  } catch (e) {
    if (row && previous) Object.assign(row, previous)
    fail(e, 'Réponse non enregistrée.')
  }
}

async function onDraw() {
  await run(drawNow, 'Tirage effectué : les mails partent (un par seconde).', 'Tirage impossible.')
  confirmDraw.value = false
}

function openCancel() {
  const d = new Date()
  d.setDate(d.getDate() + 2)
  d.setHours(20, 0, 0, 0)
  cancelDeadline.value = toLocalInput(d.toISOString())
  cancelUnderstood.value = false
  confirmCancel.value = true
}

async function onCancel() {
  await run(() => cancelDraw(fromLocalInput(cancelDeadline.value)), 'Tirage annulé : inscriptions rouvertes.', 'Annulation impossible.')
  confirmCancel.value = false
}

async function onResend(playerId: number) {
  const row = mails.value.find((m) => m.playerId === playerId)
  if (row) row.mailStatus = 'pending'
  try {
    await resendMail(playerId)
    setTimeout(async () => (mails.value = await getMails()), 3000)
  } catch (e) {
    fail(e, 'Renvoi impossible.')
  }
}

onMounted(load)
</script>

<template>
  <section class="stack" style="--gap: 28px">
    <header class="stack" style="--gap: 8px">
      <p class="eyebrow">Atelier du père Noël</p>
      <h1>Administration</h1>
    </header>

    <p v-if="loading" class="muted">Chargement…</p>
    <template v-else>
      <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>
      <p v-if="flash" class="notice notice--success" role="status">{{ flash }}</p>

      <!-- Pas d'édition -->
      <section v-if="!edition" class="card stack">
        <h2>Lancer l'édition {{ new Date().getFullYear() }}</h2>
        <p class="muted">Un mail d'annonce part à tous les comptes ayant accès à l'app. Relance automatique 48&nbsp;h avant la fin, tirage automatique à l'heure dite.</p>
        <EditionForm submit-label="Ouvrir les inscriptions" :busy="busy" @submit="onCreate" />
      </section>

      <template v-else>
        <!-- Résumé -->
        <section class="card stack">
          <div class="row summary">
            <div class="stack" style="--gap: 6px">
              <p class="eyebrow">Édition {{ edition.year }}</p>
              <h2 v-if="edition.status === 'open'">Inscriptions ouvertes</h2>
              <h2 v-else-if="edition.status === 'drawn'">Tirage effectué</h2>
              <h2 v-else>Tirage en échec</h2>
              <p class="muted">
                Budget {{ edition.budgetEur }}&nbsp;€ ·
                <template v-if="edition.status === 'drawn' && edition.drawnAt">tiré le {{ formatDateTime(edition.drawnAt) }}</template>
                <template v-else>fin le {{ formatDateTime(edition.deadline) }}</template>
                · {{ edition.participants.length }} participant{{ edition.participants.length > 1 ? 's' : '' }}
              </p>
            </div>
            <CountdownClock v-if="edition.status === 'open'" :deadline="edition.deadline" class="clock" />
          </div>

          <p v-if="edition.status === 'failed'" class="notice notice--error">{{ edition.failureReason }} Repousse la deadline ci-dessous pour rouvrir les inscriptions, ou retente le tirage.</p>

          <template v-if="edition.status !== 'drawn'">
            <EditionForm
              :key="edition.deadline + edition.budgetEur"
              :initial="{ budgetEur: edition.budgetEur, deadline: edition.deadline }"
              submit-label="Enregistrer"
              :busy="busy"
              @submit="onPatch"
            />
            <div class="row">
              <button type="button" class="btn btn--primary" :disabled="busy" @click="confirmDraw = true">Tirer maintenant</button>
            </div>
          </template>
        </section>

        <!-- Inscriptions -->
        <section v-if="edition.status !== 'drawn'" class="card stack">
          <h2>Qui participe&nbsp;?</h2>
          <p class="muted">Tu peux répondre à la place de quelqu'un qui ne passera pas sur le site.</p>
          <RegistrationsTable :rows="directory" :disabled="busy || edition.status !== 'open'" @change="onRegistration" />
        </section>

        <!-- Mails -->
        <section v-else class="card stack">
          <h2>Envoi des tirages</h2>
          <p class="muted">Chaque participant reçoit sa cible par mail. Tu vois seulement si l'envoi a réussi, jamais qui offre à qui.</p>
          <MailStatusTable :rows="mails" @resend="onResend" />
          <div class="row">
            <button type="button" class="btn btn--ghost btn--sm" @click="load">Actualiser</button>
            <button type="button" class="btn btn--danger btn--sm" :disabled="busy" @click="openCancel">Annuler le tirage…</button>
          </div>
        </section>
      </template>

      <section class="card stack">
        <h2>Importer un ancien tirage</h2>
        <LegacyImport />
      </section>
    </template>

    <ConfirmDialog
      :open="confirmDraw"
      title="Tirer maintenant ?"
      confirm-label="Lancer le tirage"
      :busy="busy"
      @confirm="onDraw"
      @cancel="confirmDraw = false"
    >
      <p>Les inscriptions se ferment et chaque participant reçoit sa cible par mail. C'est irréversible, sauf annulation (et les mails envoyés ne se rattrapent pas).</p>
    </ConfirmDialog>

    <ConfirmDialog
      :open="confirmCancel"
      title="Annuler le tirage ?"
      confirm-label="Annuler le tirage"
      danger
      :busy="busy"
      :confirm-disabled="!cancelUnderstood"
      @confirm="onCancel"
      @cancel="confirmCancel = false"
    >
      <p>Les paires sont effacées et les inscriptions rouvertes jusqu'à la nouvelle deadline, puis un nouveau tirage partira.</p>
      <label class="field">
        <span>Nouvelle fin des inscriptions</span>
        <input v-model="cancelDeadline" type="datetime-local" required />
      </label>
      <label class="row check">
        <input v-model="cancelUnderstood" type="checkbox" />
        <span>J'ai compris que les mails déjà envoyés ne sont pas rattrapés.</span>
      </label>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.summary { justify-content: space-between; align-items: flex-start; --gap: 20px; }
.clock { flex: 0 1 380px; }
.check { --gap: 10px; align-items: flex-start; color: var(--text); }
.check input { margin-top: 5px; }
</style>
```

- [ ] **Step 6: Vérifier**

Run: `npm run build && npm test`
Expected: OK.

Vérification manuelle (backend en dev, admin) :
1. Sans édition : formulaire, « Ouvrir les inscriptions » → message de succès, résumé avec compte à rebours ; l'annonce apparaît dans les logs du backend.
2. Modifier budget/deadline → « Édition mise à jour ».
3. La table « Qui participe ? » me liste ; basculer Oui/Non/— ; le badge « par toi » apparaît.
4. « Tirer maintenant » → dialogue → avec un seul inscrit, message d'erreur « Il faut au moins 3 participants » ; résumé « Tirage en échec » avec la raison ; repousser la deadline → « Inscriptions ouvertes ».
5. Import : fichier `players.txt` de test (3 lignes), année précédente → « 3 paires importées » ; réimporter la même année → message d'erreur « existe déjà ».
6. À 360 px : formulaires et listes passent à la ligne, pas de défilement horizontal.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Administration : édition, inscriptions, tirage, envois et import

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Docker, nginx, Komodo, README

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `nginx.conf`, `compose.yaml`, `README.md`

**Interfaces:**
- Produces: service Compose `secret-santa-frontend` routé par `Host(santa.limperiam.com)` (priorité 1, sous le backend à 100).

- [ ] **Step 1: `nginx.conf`**

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;

    # Fichiers versionnés par Vite (hash dans le nom) : cache long.
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header X-Content-Type-Options "nosniff" always;
        try_files $uri =404;
    }

    # Tout le reste retombe sur index.html (routes de la SPA), jamais mis en cache.
    location / {
        add_header Cache-Control "no-cache";
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header X-Frame-Options "DENY" always;
        try_files $uri $uri/ /index.html;
    }
}
```

- [ ] **Step 2: `Dockerfile` et `.dockerignore`**

`Dockerfile` :

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

`.dockerignore` :

```
node_modules
dist
docs
.git
```

- [ ] **Step 3: `compose.yaml`**

```yaml
services:
  secret-santa-frontend:
    build: .
    image: secret-santa-frontend:latest
    # Pas de container_name : Komodo nomme les conteneurs d'après le Stack.
    restart: unless-stopped

    networks:
      - traefik

    # Même hôte que le backend. Le routeur du backend (`PathPrefix(/api)`,
    # priorité 100) passe avant celui-ci : tout ce qui n'est pas /api arrive ici.
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.secret-santa-frontend.rule=Host(`${SANTA_HOST:-santa.limperiam.com}`)"
      - "traefik.http.routers.secret-santa-frontend.entrypoints=websecure"
      - "traefik.http.routers.secret-santa-frontend.tls=true"
      - "traefik.http.routers.secret-santa-frontend.priority=1"
      - "traefik.http.services.secret-santa-frontend.loadbalancer.server.port=80"

    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]
      interval: 30s
      timeout: 5s
      retries: 3

networks:
  traefik:
    external: true
    name: traefik
```

- [ ] **Step 4: Construire et tester l'image**

Run: `docker build -t secret-santa-frontend:test . && docker run --rm -d -p 18081:80 --name santa-front-test secret-santa-frontend:test`
Puis : `curl -sI http://127.0.0.1:18081/joueurs/3 | head -1` et `curl -s http://127.0.0.1:18081/joueurs/3 | grep -c 'id="app"'`
Expected : `HTTP/1.1 200 OK` et `1` (le fallback SPA sert `index.html`). Puis `docker stop santa-front-test`.

- [ ] **Step 5: README**

````markdown
# secret-santa (frontend)

Interface de `https://santa.limperiam.com` : Vue 3 + Vite, servie par nginx.
Le backend (`backend/secret_santa_rs`) est une autre stack Komodo sur le même
domaine : Traefik envoie `/api` au backend et tout le reste ici. Même origine
pour le navigateur : le cookie SSO suit tout seul, pas de CORS.

## Développement

1. Lancer le backend en mode développement (voir son README), avec
   `PUBLIC_ORIGIN=http://localhost:5173`.
2. Ici :

```bash
npm install
npm run dev      # http://localhost:5173, /api proxifié vers localhost:8080
npm test
npm run build    # vérifie aussi les types (vue-tsc)
```

## Déploiement

Stack Komodo `secret_santa_frontend` sur ce dépôt (`compose.yaml`), aucune
variable obligatoire (`SANTA_HOST` pour un autre domaine). Déployer après le
backend. Le routeur Traefik du frontend a la priorité 1, celui du backend 100.
````

- [ ] **Step 6: Commit**

```bash
git add Dockerfile .dockerignore nginx.conf compose.yaml README.md
git commit -m "Image nginx et stack Komodo du frontend

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Vérification de bout en bout

**Files:** aucun (sauf corrections).

- [ ] **Step 1: Parcours complet en local**

Backend (`backend/secret_santa_rs`) en dev avec `AUTH_DEV_USER='ton@email.fr,Nathan,admin'`, frontend en `npm run dev`. Dans le navigateur, sur `http://localhost:5173` :

1. Importer un `players.txt` de 3 lignes pour l'année précédente.
2. Créer l'édition (deadline à +2 min), répondre « Je participe ».
3. Dans une console SQLite (`sqlite3 ../../backend/secret_santa_rs/data/santa.db`), inscrire deux joueurs importés pour atteindre 3 participants :
   `INSERT INTO registrations (edition_id, player_id, participating, updated_at) SELECT e.id, p.id, 1, datetime('now') FROM editions e, players p WHERE e.status = 'open' AND p.id <> 1 LIMIT 2;`
4. Attendre la deadline : le compte à rebours se termine, la page se recharge ~70 s plus tard sur la carte cadeau ; la retourner : la cible s'affiche, et respecte la contrainte de l'import.
5. Admin : section « Envoi des tirages », tous en « Envoyé » (mails journalisés dans les logs du backend) ; aucun receveur visible.
6. Profil de la cible : ajouter/voir des cadeaux.

- [ ] **Step 2: Contrôles finaux**

Run: `npm test && npm run build` (frontend) et `cargo test && cargo clippy --all-targets -- -D warnings` (backend).
Expected : tout vert. Corriger et committer ce qui ne l'est pas.
