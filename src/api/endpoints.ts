import { api, json } from './client'
import type {
  AdminPlayer,
  DirectoryEntry,
  Edition,
  Gift,
  ImportReport,
  MailRow,
  Me,
  MergeReport,
  Participant,
  PlayerRef,
  Profile,
} from './types'

export const getMe = () => api<Me>('/me')

export const getCurrentEdition = () => api<Edition | null>('/editions/current')
export const setRegistration = (participating: boolean) =>
  api<Edition>('/editions/current/registration', json('PUT', { participating }))
export const getMyTarget = () => api<PlayerRef>('/editions/current/my-target')

export const setGiftBought = (bought: boolean) =>
  api<Edition>('/editions/current/gift-bought', json('PUT', { bought }))

export const listPlayers = () => api<Participant[]>('/players')
export const getProfile = (id: number) => api<Profile>(`/players/${id}`)
export const createGift = (form: FormData) => api<Gift>('/me/gifts', { method: 'POST', body: form })
export const updateGift = (id: number, form: FormData) => api<Gift>(`/me/gifts/${id}`, { method: 'PUT', body: form })
export const deleteGift = (id: number) => api<void>(`/me/gifts/${id}`, { method: 'DELETE' })

export const getDirectory = () => api<DirectoryEntry[]>('/admin/sso-users')
export const createEdition = (data: { budgetEur: number; deadline: string; revealAt: string }) =>
  api<Edition>('/admin/editions', json('POST', data))
export const patchEdition = (data: { budgetEur?: number; deadline?: string; revealAt?: string }) =>
  api<Edition>('/admin/editions/current', json('PATCH', data))
export const setRegistrationFor = (playerId: number, participating: boolean | null) =>
  api<void>(`/admin/editions/current/registrations/${playerId}`, json('PUT', { participating }))
export const drawNow = () => api<Edition>('/admin/editions/current/draw', json('POST', {}))
export const cancelDraw = (deadline: string) => api<Edition>('/admin/editions/current/draw', json('DELETE', { deadline }))
export const getMails = () => api<MailRow[]>('/admin/editions/current/mails')
export const resendMail = (playerId: number) =>
  api<{ mailStatus: string }>(`/admin/editions/current/mails/${playerId}/resend`, json('POST', {}))
export const listAllPlayers = () => api<AdminPlayer[]>('/admin/players')
export const mergePlayer = (from: number, into: number) =>
  api<MergeReport>(`/admin/players/${from}/merge`, json('POST', { into }))
export const importLegacy = (form: FormData) => api<ImportReport>('/admin/import', { method: 'POST', body: form })
