export type EditionStatus = 'open' | 'drawn' | 'failed'

export interface Me {
  playerId: number
  pseudo: string
  /** URL absolue servie par limperiam-auth ; null sans photo. */
  avatarUrl: string | null
  email: string
  isAdmin: boolean
}

export interface PlayerRef {
  playerId: number
  pseudo: string
  avatarUrl: string | null
}

/** A line of the participants page. */
export interface Participant extends PlayerRef {
  /** They confirmed that their gift for this edition is bought. */
  giftBought: boolean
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
  /** When the gifts are handed over; null when not set. */
  revealAt: string | null
  /** Whether I confirmed my gift; null when I have none to give. */
  myGiftBought: boolean | null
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
  avatarUrl: string | null
  gifts: Gift[]
}

export interface DirectoryEntry {
  playerId: number
  pseudo: string
  avatarUrl: string | null
  email: string
  registration: boolean | null
  answeredByAdmin: boolean
}

export type MailStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'none'

export interface MailRow {
  playerId: number
  pseudo: string
  mailStatus: MailStatus
  mailError: string | null
}

/** Fiche vue par l'admin, pour repérer les doublons. */
export interface AdminPlayer {
  playerId: number
  pseudo: string
  email: string
  avatarUrl: string | null
  /** Reliée à un compte SSO ; sinon, venue d'un import. */
  linked: boolean
  years: number[]
}

export interface MergeReport {
  registrations: number
  assignments: number
  gifts: number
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
