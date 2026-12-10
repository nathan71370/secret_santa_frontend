<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import GiftCard from '@/components/GiftCard.vue'
import GiftForm from '@/components/GiftForm.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import SignOutForm from '@/components/SignOutForm.vue'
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
const deleteError = ref('')

const isMine = computed(() => session.me?.playerId === props.id)
const giftCount = computed(() => profile.value?.gifts.length ?? 0)
const byYear = computed(() => {
  const groups = new Map<number, Gift[]>()
  for (const g of profile.value?.gifts ?? []) groups.set(g.year, [...(groups.get(g.year) ?? []), g])
  return [...groups.entries()].sort(([a], [b]) => b - a)
})

async function load() {
  loading.value = true
  error.value = ''
  editing.value = null
  toDelete.value = null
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

function askDelete(gift: Gift) {
  deleteError.value = ''
  toDelete.value = gift
}

function cancelDelete() {
  if (deleting.value) return
  toDelete.value = null
  deleteError.value = ''
}

async function confirmDelete() {
  const gift = toDelete.value
  if (!gift || !profile.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await deleteGift(gift.id)
    profile.value.gifts = profile.value.gifts.filter((g) => g.id !== gift.id)
    toDelete.value = null
  } catch (e) {
    deleteError.value = e instanceof ApiError ? e.message : 'Suppression impossible.'
  } finally {
    deleting.value = false
  }
}

watch(() => props.id, load, { immediate: true })
</script>

<template>
  <p v-if="loading" class="muted">Chargement…</p>
  <div v-else-if="!profile" class="stack missing">
    <p class="notice notice--error" role="alert">{{ error }}</p>
    <RouterLink to="/joueurs" class="btn btn--ghost">Voir tous les lutins</RouterLink>
  </div>

  <section v-else class="stack" style="--gap: 32px">
    <header class="row head">
      <PlayerAvatar :pseudo="profile.pseudo" :photo="profile.avatarUrl" size="xl" />
      <div class="stack who" style="--gap: 6px">
        <p class="eyebrow">{{ isMine ? 'Mon profil' : 'Profil' }}</p>
        <h1>{{ profile.pseudo }}</h1>
        <p class="muted">
          {{ giftCount ? `${giftCount} cadeau${giftCount > 1 ? 'x' : ''} reçu${giftCount > 1 ? 's' : ''}` : 'Aucun cadeau renseigné pour l’instant.' }}
        </p>
      </div>
      <button v-if="isMine && editing === null" type="button" class="btn btn--primary add" @click="editing = 'new'">
        + Ajouter un cadeau
      </button>
    </header>

    <GiftForm v-if="editing === 'new'" @saved="onSaved" @cancel="editing = null" />

    <div v-for="[year, gifts] in byYear" :key="year" class="stack year">
      <h2 class="year__title"><span>{{ year }}</span></h2>
      <div class="gifts">
        <template v-for="g in gifts" :key="g.id">
          <GiftForm v-if="editing !== 'new' && editing?.id === g.id" :gift="g" class="span-all" @saved="onSaved" @cancel="editing = null" />
          <GiftCard v-else :gift="g" :editable="isMine" @edit="editing = g" @remove="askDelete(g)" />
        </template>
      </div>
    </div>

    <p v-if="!giftCount && isMine && editing === null" class="notice">
      Note ici les cadeaux que tu as reçus au fil des Secret Santa : ça aidera tes futurs lutins.
    </p>

    <footer v-if="isMine" class="row account">
      <SignOutForm />
    </footer>

    <ConfirmDialog
      :open="toDelete !== null"
      title="Supprimer ce cadeau ?"
      confirm-label="Supprimer"
      danger
      :busy="deleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    >
      <p class="quote">« {{ toDelete?.description }} » disparaîtra de ton historique.</p>
      <p v-if="deleteError" class="notice notice--error" role="alert">{{ deleteError }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.missing { align-items: flex-start; }
.head { --gap: 20px; align-items: center; }
.who { flex: 1 1 200px; min-width: 0; }
.who h1 { overflow-wrap: anywhere; }
.add { margin-left: auto; }
@media (max-width: 560px) { .add { margin-left: 0; width: 100%; } }
.year { --gap: 16px; }
.year__title { display: flex; align-items: center; gap: 14px; font-size: 1.5rem; color: var(--gold-300); }
.year__title::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, rgb(232 184 92 / 0.4), transparent); }
.gifts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); gap: 18px; }
.span-all { grid-column: 1 / -1; }
.quote { overflow-wrap: anywhere; }
.account { justify-content: flex-end; }
</style>
