<script setup lang="ts">
import { ref } from 'vue'
import { ApiError } from '@/api/client'
import { importLegacy } from '@/api/endpoints'
import type { ImportReport, SkippedLine } from '@/api/types'

// Le backend n'accepte que les années strictement antérieures à l'année en cours.
const maxYear = new Date().getFullYear() - 1
const year = ref(maxYear)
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
    // Un 413 renvoyé par le proxy (sans corps JSON) garde un message lisible.
    error.value =
      e instanceof ApiError && e.status === 413 && e.code === 'HTTP_ERROR'
        ? 'Fichier trop lourd.'
        : e instanceof ApiError
          ? e.message
          : 'Import impossible.'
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
        <input v-model.number="year" type="number" min="2000" :max="maxYear" required />
      </label>
      <label class="field" style="width: 140px">
        <span>Budget (€)</span>
        <input v-model.number="budget" type="number" min="1" max="1000" required />
      </label>
      <label class="field" style="flex: 1 1 220px; min-width: 0">
        <span>Fichier</span>
        <input type="file" accept=".txt,text/plain" required @change="file = ($event.target as HTMLInputElement).files?.[0] ?? null" />
      </label>
      <button type="submit" class="btn btn--ghost" :disabled="busy || !file">{{ busy ? 'Import…' : 'Importer' }}</button>
    </div>
    <p v-if="report" class="notice notice--success" role="status">{{ report.imported }} paires importées pour {{ report.year }}.</p>
    <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>
    <ul v-if="skipped.length" class="skipped">
      <li v-for="s in skipped" :key="s.line">Ligne {{ s.line }} ignorée : {{ s.reason }}</li>
    </ul>
  </form>
</template>

<style scoped>
.skipped { margin: 0; padding-left: 20px; color: var(--text-muted); font-size: 0.9rem; }
code { font-size: 0.9em; color: var(--gold-300); }
</style>
