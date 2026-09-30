<script setup lang="ts">
import { computed, onUnmounted, ref, useId } from 'vue'
import { ApiError } from '@/api/client'
import { createGift, updateGift } from '@/api/endpoints'
import type { Gift } from '@/api/types'

const props = defineProps<{ gift?: Gift }>()
const emit = defineEmits<{ saved: [Gift]; cancel: [] }>()

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const titleId = useId()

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
  const input = event.target as HTMLInputElement
  const f = input.files?.[0] ?? null
  // Permet de re-choisir le même fichier après une erreur.
  input.value = ''
  if (!f) return
  if (f.size > MAX_PHOTO_BYTES) {
    error.value = 'Photo trop lourde (5 Mo maximum).'
    return
  }
  error.value = ''
  if (preview.value) URL.revokeObjectURL(preview.value)
  file.value = f
  preview.value = URL.createObjectURL(f)
  removePhoto.value = false
}

function dropPhoto() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = null
  file.value = null
  // Seule une photo déjà enregistrée doit être supprimée côté serveur.
  removePhoto.value = Boolean(props.gift?.photoUrl)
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
  <form class="card stack form" :aria-labelledby="titleId" @submit.prevent="submit">
    <h3 :id="titleId">{{ gift ? 'Modifier ce cadeau' : 'Ajouter un cadeau reçu' }}</h3>
    <div class="row fields">
      <label class="field year">
        <span>Année</span>
        <input v-model.number="year" type="number" inputmode="numeric" min="2000" :max="thisYear + 1" required />
      </label>
      <label class="field grow">
        <span>Le cadeau</span>
        <textarea v-model="description" maxlength="500" required placeholder="Un pull avec un renne qui clignote…" />
      </label>
    </div>
    <div class="row photo">
      <img v-if="currentPhoto" :src="currentPhoto" alt="Aperçu de la photo du cadeau" class="preview" />
      <label class="btn btn--ghost btn--sm file">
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
.year { flex: 0 0 120px; }
.grow { flex: 1 1 260px; min-width: 0; }
.photo { --gap: 10px; }
.preview { width: 72px; height: 72px; object-fit: cover; border-radius: 10px; box-shadow: 0 0 0 1px var(--line); }
.file { position: relative; }
/* L'input est masqué : on reporte son focus clavier sur le bouton-étiquette. */
.file:focus-within { outline: 2px solid var(--gold-400); outline-offset: 3px; }
.hint { font-size: 0.85rem; }
.end { justify-content: flex-end; }
</style>
