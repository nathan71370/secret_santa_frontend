<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import CountdownClock from '@/components/CountdownClock.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import RevealCard from '@/components/RevealCard.vue'
import { ApiError } from '@/api/client'
import { getCurrentEdition, getMyTarget, setGiftBought, setRegistration } from '@/api/endpoints'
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
/** Le chargement de l'édition a échoué : on ne sait pas s'il y en a une. */
const loadFailed = ref(false)
const refreshing = ref(false)
let refreshTimer: ReturnType<typeof setTimeout> | undefined
let alive = true

async function refresh() {
  clearTimeout(refreshTimer)
  refreshing.value = true
  error.value = ''
  loadFailed.value = false
  try {
    const next = await getCurrentEdition()
    let nextTarget: PlayerRef | null = null
    if (next?.status === 'drawn' && next.myRegistration === true) {
      try {
        nextTarget = await getMyTarget()
      } catch {
        /* Inscrit mais cible illisible : message neutre + « Réessayer » dans la vue. */
      }
    }
    edition.value = next
    target.value = nextTarget
  } catch (e) {
    loadFailed.value = true
    error.value = e instanceof ApiError ? e.message : 'Impossible de charger le Secret Santa.'
  } finally {
    loading.value = false
    refreshing.value = false
    // Deadline passée mais tirage pas encore visible : on repasse dans 30 s.
    if (alive && closed.value && (loadFailed.value || edition.value?.status === 'open')) {
      refreshTimer = setTimeout(refresh, 30_000)
    }
  }
}

async function answer(participating: boolean) {
  saving.value = true
  error.value = ''
  try {
    edition.value = await setRegistration(participating)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : "Ta réponse n'a pas été enregistrée."
    if (e instanceof ApiError && e.code === 'REGISTRATION_CLOSED') {
      // L'admin a peut-être tiré en avance : on recharge tout de suite pour afficher la cible.
      closed.value = true
      void refresh()
    }
  } finally {
    saving.value = false
  }
}

async function markBought(bought: boolean) {
  saving.value = true
  error.value = ''
  try {
    edition.value = await setGiftBought(bought)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : "Ton cadeau n'a pas été enregistré."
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
onUnmounted(() => {
  alive = false
  clearTimeout(refreshTimer)
})
</script>

<template>
  <p v-if="loading" class="muted">Chargement…</p>

  <template v-else>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <section v-if="!edition && loadFailed" class="hero stack">
      <p class="eyebrow">Secret Santa</p>
      <h1>Le pôle Nord ne répond pas</h1>
      <p class="muted lead">Impossible de savoir où en est le Secret Santa pour l'instant.</p>
      <div class="row">
        <button type="button" class="btn btn--primary" :disabled="refreshing" @click="refresh">Réessayer</button>
      </div>
    </section>

    <section v-else-if="!edition" class="hero stack">
      <p class="eyebrow">Secret Santa</p>
      <h1>Le traîneau n'est pas encore parti</h1>
      <p class="muted lead">Aucune édition n'est ouverte cette année pour l'instant. Tu recevras un mail dès que les inscriptions commencent.</p>
    </section>

    <template v-else>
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
              <span aria-hidden="true">🎁</span> Je participe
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
          <p v-if="answeredYes && !closed" class="notice notice--success">C'est noté&nbsp;! Tu peux changer d'avis jusqu'à la fin du compte à rebours.</p>
        </div>

        <aside class="tag-card stack side">
          <p class="eyebrow tag-eyebrow">Budget</p>
          <p class="budget">{{ edition.budgetEur }}&nbsp;€ <span>maximum</span></p>
          <p class="eyebrow tag-eyebrow">{{ participants.length }} {{ participants.length > 1 ? 'lutins inscrits' : 'lutin inscrit' }}</p>
          <ul v-if="participants.length" class="people">
            <li v-for="p in participants" :key="p.playerId">
              <RouterLink :to="`/joueurs/${p.playerId}`" class="person">
                <PlayerAvatar :pseudo="p.pseudo" :photo="p.avatarUrl" size="sm" />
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
        <template v-if="target && session.me">
          <h1>Le tirage a parlé</h1>
          <RevealCard :target="target" :year="edition.year" :player-id="session.me.playerId" />
          <div v-if="edition.myGiftBought !== null" class="gift stack">
            <p v-if="edition.revealAt" class="muted">Révélation le <strong>{{ formatDateTime(edition.revealAt) }}</strong></p>
            <button
              type="button"
              class="btn bought"
              :class="edition.myGiftBought ? 'btn--primary' : 'btn--ghost'"
              :aria-pressed="edition.myGiftBought"
              :disabled="saving"
              @click="markBought(!edition.myGiftBought)"
            >
              <span aria-hidden="true">{{ edition.myGiftBought ? '✓' : '🎁' }}</span>
              {{ edition.myGiftBought ? 'Cadeau acheté' : "J'ai acheté mon cadeau" }}
            </button>
            <p class="muted hint">
              <template v-if="edition.myGiftBought">Les autres le voient sur ta photo. Touche encore pour annuler.</template>
              <template v-else>Les autres verront que ton cadeau est prêt, pas ce que c'est ni pour qui.</template>
            </p>
          </div>
        </template>
        <template v-else-if="edition.myRegistration === true">
          <h1>Le tirage a eu lieu</h1>
          <p class="muted lead">Ta cible n'est pas disponible pour le moment. Réessaie dans un instant.</p>
          <button type="button" class="btn btn--primary" :disabled="refreshing" @click="refresh">Réessayer</button>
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
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(24px, 5vw, 56px); align-items: start; }
.hero { --gap: 22px; padding-top: 4vh; }
.lead { font-size: 1.1rem; max-width: 52ch; }
.lead strong, .gift strong { color: var(--text); }
.gift { --gap: 10px; align-items: center; }
.bought { min-height: 52px; padding: 0 26px; font-size: 1rem; }
.gift .hint { font-size: 0.9rem; max-width: 40ch; }
.choices { margin-top: 6px; }
.choice { min-height: 52px; padding: 0 26px; font-size: 1rem; }
@media (max-width: 480px) { .choice { flex: 1 1 140px; padding: 0 16px; } }
.center { align-items: center; text-align: center; --gap: 22px; padding-top: 3vh; }
.side { --gap: 10px; margin-top: 4vh; transform: rotate(1.2deg); }
.tag-eyebrow { color: var(--berry-600); }
.budget { font: 600 2.4rem/1 var(--font-display); margin-bottom: 14px; }
.budget span { font: 500 1rem var(--font-body); color: var(--ink-600); }
.people { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.person { display: flex; align-items: center; gap: 10px; color: var(--ink-900); text-decoration: none; font-weight: 600; }
.person:hover span { text-decoration: underline; }
.empty { color: var(--ink-600); }
@media (max-width: 820px) {
  .grid { grid-template-columns: 1fr; }
  .side { width: min(440px, 100%); margin-top: 8px; }
}
</style>
