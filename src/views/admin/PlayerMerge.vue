<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { ApiError } from '@/api/client'
import { listAllPlayers, mergePlayer } from '@/api/endpoints'
import type { AdminPlayer } from '@/api/types'
import { mergeSources, mergeTargets, playerLabel } from './playerMerge'

const players = ref<AdminPlayer[]>([])
const loading = ref(true)
const loadError = ref('')
const fromId = ref<number | null>(null)
const intoId = ref<number | null>(null)
const confirming = ref(false)
const busy = ref(false)
const error = ref('')
const done = ref('')

const sources = computed(() => mergeSources(players.value))
const from = computed(() => players.value.find((p) => p.playerId === fromId.value) ?? null)
const targets = computed(() => mergeTargets(players.value, from.value))
const into = computed(() => targets.value.find((p) => p.playerId === intoId.value) ?? null)

// Nouvelle fiche de départ : la cible la plus probable (même pseudo) est proposée.
watch(fromId, () => {
  intoId.value = targets.value[0]?.playerId ?? null
  error.value = ''
})

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    players.value = await listAllPlayers()
  } catch (e) {
    loadError.value = e instanceof ApiError ? e.message : 'Impossible de charger les fiches.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

function plural(n: number, one: string, many: string) {
  return `${n} ${n > 1 ? many : one}`
}

async function onConfirm() {
  if (!from.value || !into.value) return
  busy.value = true
  error.value = ''
  try {
    const r = await mergePlayer(from.value.playerId, into.value.playerId)
    done.value =
      `${from.value.email} fusionnée dans ${into.value.email} : ` +
      `${plural(r.assignments, 'place de tirage', 'places de tirage')}, ` +
      `${plural(r.registrations, 'inscription', 'inscriptions')}, ${plural(r.gifts, 'cadeau', 'cadeaux')}.`
    fromId.value = null
    await load()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Fusion impossible.'
  } finally {
    busy.value = false
    confirming.value = false
  }
}
</script>

<template>
  <div class="stack" style="--gap: 14px">
    <p class="muted">
      Quelqu'un a changé d'adresse entre deux tirages&nbsp;? L'import a créé une seconde fiche à son ancienne adresse.
      Rattache-la à la bonne&nbsp;: ses tirages et ses cadeaux suivent, et l'ancienne disparaît.
    </p>

    <p v-if="loading" class="muted">Chargement…</p>
    <div v-else-if="loadError" class="row" style="--gap: 12px">
      <p class="notice notice--error" role="alert">{{ loadError }}</p>
      <button type="button" class="btn btn--ghost btn--sm" @click="load">Réessayer</button>
    </div>
    <p v-else-if="!sources.length" class="notice">Aucune fiche d'ancienne adresse : rien à fusionner.</p>

    <form v-else class="row" style="--gap: 14px; align-items: flex-end" @submit.prevent="confirming = true">
      <label class="field pick">
        <span>Ancienne fiche (supprimée)</span>
        <select v-model="fromId" required>
          <option :value="null" disabled>Choisir…</option>
          <option v-for="p in sources" :key="p.playerId" :value="p.playerId">{{ playerLabel(p) }}</option>
        </select>
      </label>
      <label class="field pick">
        <span>Fiche à garder</span>
        <select v-model="intoId" required :disabled="!from">
          <option :value="null" disabled>{{ from && !targets.length ? 'Aucune fiche compatible' : 'Choisir…' }}</option>
          <option v-for="p in targets" :key="p.playerId" :value="p.playerId">
            {{ playerLabel(p) }}{{ p.linked ? '' : ' (non reliée)' }}
          </option>
        </select>
      </label>
      <button type="submit" class="btn btn--ghost" :disabled="!from || !into || busy">Fusionner</button>
    </form>

    <p v-if="done" class="notice notice--success" role="status">{{ done }}</p>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>

    <ConfirmDialog
      :open="confirming"
      title="Fusionner ces fiches ?"
      confirm-label="Fusionner"
      danger
      :busy="busy"
      @confirm="onConfirm"
      @cancel="confirming = false"
    >
      <template v-if="from && into">
        <div class="pair">
          <PlayerAvatar :pseudo="from.pseudo" :photo="from.avatarUrl" size="sm" />
          <span>{{ playerLabel(from) }}</span>
        </div>
        <p class="arrow" aria-hidden="true">↓</p>
        <div class="pair">
          <PlayerAvatar :pseudo="into.pseudo" :photo="into.avatarUrl" size="sm" />
          <span>{{ playerLabel(into) }}</span>
        </div>
        <p>Tirages, inscriptions et cadeaux de <strong>{{ from.email }}</strong> passent à <strong>{{ into.email }}</strong>, puis l'ancienne fiche est supprimée. C'est irréversible.</p>
      </template>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.pick { flex: 1 1 260px; min-width: 0; }
.pick select { width: 100%; }
.pair { display: flex; align-items: center; gap: 10px; color: var(--text); overflow-wrap: anywhere; }
.arrow { margin: 0; padding-left: 8px; color: var(--gold-300); }
strong { color: var(--text); }
</style>
