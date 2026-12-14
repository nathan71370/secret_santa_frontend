<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import CountdownClock from '@/components/CountdownClock.vue'
import EditionForm from './admin/EditionForm.vue'
import { editionChanges } from './admin/editionChanges'
import LegacyImport from './admin/LegacyImport.vue'
import PlayerMerge from './admin/PlayerMerge.vue'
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
import { endOfYearLocalInput, formatDateTime, parseLocalInput, toLocalInput } from '@/utils/datetime'

const edition = ref<Edition | null>(null)
const directory = ref<DirectoryEntry[]>([])
const mails = ref<MailRow[]>([])
const loading = ref(true)
/** L'édition elle-même n'a pas pu être chargée : on ne sait pas s'il y en a une. */
const loadFailed = ref(false)
const reloading = ref(false)
const busy = ref(false)
const error = ref('')
/** Échec de l'annuaire SSO : affiché dans sa section, sans masquer l'édition. */
const directoryError = ref('')
/** Lignes dont la réponse est en cours d'envoi : leurs boutons restent désactivés. */
const pendingRows = reactive(new Set<number>())
const flash = ref('')

const confirmDraw = ref(false)
const confirmCancel = ref(false)
const cancelUnderstood = ref(false)
const cancelDeadline = ref('')
const cancelInvalid = ref('')
const maxDeadline = endOfYearLocalInput()

function fail(e: unknown, fallback: string) {
  error.value = e instanceof ApiError ? e.message : fallback
}

async function load() {
  error.value = ''
  reloading.value = true
  try {
    let current: Edition | null
    try {
      current = await getCurrentEdition()
    } catch (e) {
      loadFailed.value = true
      fail(e, "Impossible de charger l'administration.")
      return
    }
    loadFailed.value = false
    edition.value = current
    if (current?.status === 'drawn') {
      directory.value = []
      await refreshMails()
    } else {
      mails.value = []
      // L'annuaire ne sert qu'au tableau des inscriptions (édition ouverte ou en échec).
      if (current) await loadDirectory()
    }
  } finally {
    loading.value = false
    reloading.value = false
  }
}

async function loadDirectory() {
  directoryError.value = ''
  try {
    directory.value = await getDirectory()
  } catch (e) {
    directoryError.value = e instanceof ApiError ? e.message : "Impossible de charger la liste des comptes."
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
    await load()
    fail(e, fallback)
  } finally {
    busy.value = false
  }
}

const onCreate = (data: { budgetEur: number; deadline: string; revealAt: string }) =>
  run(() => createEdition(data), 'Édition créée : l’annonce part à tout le monde.', 'Création impossible.')

async function onPatch(data: { budgetEur: number; deadline: string; revealAt: string }) {
  if (!edition.value) return
  const changes = editionChanges(edition.value, data)
  if (Object.keys(changes).length === 0) {
    error.value = ''
    flash.value = 'Rien à enregistrer.'
    return
  }
  await run(() => patchEdition(changes), 'Édition mise à jour.', 'Mise à jour impossible.')
}

async function onRegistration(playerId: number, value: boolean | null) {
  if (pendingRows.has(playerId)) return
  pendingRows.add(playerId)
  const row = directory.value.find((r) => r.playerId === playerId)
  const previous = row ? { registration: row.registration, answeredByAdmin: row.answeredByAdmin } : null
  if (row) Object.assign(row, { registration: value, answeredByAdmin: value !== null })
  error.value = ''
  try {
    await setRegistrationFor(playerId, value)
    edition.value = await getCurrentEdition()
  } catch (e) {
    if (row && previous) Object.assign(row, previous)
    fail(e, 'Réponse non enregistrée.')
  } finally {
    pendingRows.delete(playerId)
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
  const lastDay = new Date(new Date().getFullYear(), 11, 31, 20, 0, 0, 0)
  cancelDeadline.value = toLocalInput((d > lastDay ? lastDay : d).toISOString())
  cancelInvalid.value = ''
  cancelUnderstood.value = false
  confirmCancel.value = true
}

async function onCancel() {
  const iso = parseLocalInput(cancelDeadline.value)
  if (!iso) {
    cancelInvalid.value = 'Choisis une date et une heure de fin valides.'
    return
  }
  if (cancelDeadline.value > maxDeadline) {
    cancelInvalid.value = `La nouvelle fin doit tomber au plus tard le 31 décembre ${new Date().getFullYear()}.`
    return
  }
  cancelInvalid.value = ''
  await run(() => cancelDraw(iso), 'Tirage annulé : inscriptions rouvertes.', 'Annulation impossible.')
  confirmCancel.value = false
}

async function refreshMails() {
  try {
    mails.value = await getMails()
  } catch (e) {
    fail(e, 'Impossible de rafraîchir les envois.')
  }
}

async function onResend(playerId: number) {
  const row = mails.value.find((m) => m.playerId === playerId)
  if (row) row.mailStatus = 'pending'
  error.value = ''
  try {
    await resendMail(playerId)
    setTimeout(refreshMails, 3000)
  } catch (e) {
    fail(e, 'Renvoi impossible.')
    await refreshMails()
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
      <!-- Un tirage raté affiche déjà sa raison dans le résumé : pas de doublon. -->
      <p v-if="error && error !== edition?.failureReason" class="notice notice--error" role="alert">{{ error }}</p>
      <p v-if="flash" class="notice notice--success" role="status">{{ flash }}</p>

      <!-- Édition illisible : surtout pas le formulaire de création. -->
      <section v-if="!edition && loadFailed" class="card stack">
        <h2>Le pôle Nord ne répond pas</h2>
        <p class="muted">Impossible de savoir où en est l'édition {{ new Date().getFullYear() }} pour l'instant.</p>
        <div class="row">
          <button type="button" class="btn btn--primary" :disabled="reloading" @click="load">Réessayer</button>
        </div>
      </section>

      <!-- Pas d'édition -->
      <section v-else-if="!edition" class="card stack">
        <h2>Lancer l'édition {{ new Date().getFullYear() }}</h2>
        <p class="muted">Un mail d'annonce part à tous les comptes ayant accès à l'app. Relance automatique 48&nbsp;h avant la fin, tirage automatique à l'heure dite. 15&nbsp;jours avant la révélation, un mail demande à chacun si son cadeau est acheté.</p>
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
                <template v-if="edition.revealAt"> · révélation le {{ formatDateTime(edition.revealAt) }}</template>
              </p>
            </div>
            <CountdownClock v-if="edition.status === 'open'" :deadline="edition.deadline" class="clock" />
          </div>

          <p v-if="edition.status === 'failed'" class="notice notice--error">{{ edition.failureReason }} Repousse la deadline ci-dessous pour rouvrir les inscriptions, ou retente le tirage.</p>

          <template v-if="edition.status !== 'drawn'">
            <EditionForm
              :key="`${edition.status}-${edition.deadline}-${edition.budgetEur}-${edition.revealAt}`"
              :initial="{ budgetEur: edition.budgetEur, deadline: edition.deadline, revealAt: edition.revealAt }"
              submit-label="Enregistrer"
              :busy="busy"
              @submit="onPatch"
            />
            <div class="row">
              <button type="button" class="btn btn--primary" :disabled="busy" @click="confirmDraw = true">Tirer maintenant</button>
            </div>
          </template>
          <template v-else>
            <p class="muted">La date de révélation reste modifiable. Le mail «&nbsp;plus que 15&nbsp;jours&nbsp;» part 15&nbsp;jours avant, à ceux qui n'ont pas confirmé leur cadeau.</p>
            <EditionForm
              :key="`drawn-${edition.revealAt}`"
              :initial="{ budgetEur: edition.budgetEur, deadline: edition.deadline, revealAt: edition.revealAt }"
              submit-label="Enregistrer"
              reveal-only
              :busy="busy"
              @submit="onPatch"
            />
          </template>
        </section>

        <!-- Inscriptions -->
        <section v-if="edition.status !== 'drawn'" class="card stack">
          <h2>Qui participe&nbsp;?</h2>
          <p class="muted">Tu peux répondre à la place de quelqu'un qui ne passera pas sur le site.</p>
          <p v-if="directoryError" class="notice notice--error" role="alert">{{ directoryError }}</p>
          <div v-if="directoryError" class="row">
            <button type="button" class="btn btn--ghost btn--sm" @click="loadDirectory">Réessayer</button>
          </div>
          <RegistrationsTable v-else :rows="directory" :pending="pendingRows" :disabled="busy || edition.status !== 'open'" @change="onRegistration" />
        </section>

        <!-- Mails -->
        <section v-else class="card stack">
          <h2>Envoi des tirages</h2>
          <p class="muted">Chaque participant reçoit sa cible par mail. Tu vois seulement si l'envoi a réussi, jamais qui offre à qui.</p>
          <MailStatusTable :rows="mails" @resend="onResend" />
          <div class="row">
            <button type="button" class="btn btn--ghost btn--sm" @click="refreshMails">Actualiser</button>
            <button type="button" class="btn btn--danger btn--sm" :disabled="busy" @click="openCancel">Annuler le tirage…</button>
          </div>
        </section>
      </template>

      <section class="card stack">
        <h2>Importer un ancien tirage</h2>
        <LegacyImport />
      </section>

      <section class="card stack">
        <h2>Fusionner des doublons</h2>
        <PlayerMerge />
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
        <input v-model="cancelDeadline" type="datetime-local" :max="maxDeadline" required @input="cancelInvalid = ''" />
      </label>
      <p v-if="cancelInvalid" class="notice notice--error" role="alert">{{ cancelInvalid }}</p>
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
.check { --gap: 10px; align-items: flex-start; color: var(--text); flex-wrap: nowrap; }
.check input { margin-top: 5px; flex: none; }
</style>
