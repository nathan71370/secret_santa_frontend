<script setup lang="ts">
import { ref } from 'vue'
import { endOfYearLocalInput, parseLocalInput, toLocalInput } from '@/utils/datetime'

type Fields = { budgetEur: number; deadline: string; revealAt: string }

const props = defineProps<{
  initial?: { budgetEur: number; deadline: string; revealAt: string | null }
  submitLabel: string
  busy?: boolean
  /** After the draw only the reveal date can still move. */
  revealOnly?: boolean
}>()
const emit = defineEmits<{ submit: [Fields] }>()

// Le backend refuse une deadline passée ou au-delà du 31 décembre de l'année en cours.
const maxDeadline = endOfYearLocalInput()

function defaultDeadline(): string {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  d.setHours(20, 0, 0, 0)
  const lastDay = new Date(new Date().getFullYear(), 11, 31, 20, 0, 0, 0)
  return (d > lastDay ? lastDay : d).toISOString()
}

/** Christmas Eve at 20:00, or New Year's Eve once Christmas Eve is too close. */
function defaultReveal(deadlineIso: string): string {
  const year = new Date().getFullYear()
  const eve = new Date(year, 11, 24, 20, 0, 0, 0)
  return (eve > new Date(deadlineIso) ? eve : new Date(year, 11, 31, 20, 0, 0, 0)).toISOString()
}

const initialDeadline = props.initial?.deadline ?? defaultDeadline()
const budget = ref(props.initial?.budgetEur ?? 30)
const deadline = ref(toLocalInput(initialDeadline))
const reveal = ref(toLocalInput(props.initial?.revealAt ?? defaultReveal(initialDeadline)))
const invalid = ref('')

function submit() {
  const iso = parseLocalInput(deadline.value)
  if (!iso) {
    invalid.value = 'Choisis une date et une heure de fin valides.'
    return
  }
  const revealIso = parseLocalInput(reveal.value)
  if (!revealIso) {
    invalid.value = 'Choisis une date et une heure de révélation valides.'
    return
  }
  if (new Date(revealIso) <= new Date(iso)) {
    invalid.value = 'La révélation doit tomber après la fin des inscriptions.'
    return
  }
  invalid.value = ''
  emit('submit', { budgetEur: budget.value, deadline: iso, revealAt: revealIso })
}
</script>

<template>
  <form class="stack" style="--gap: 10px" @submit.prevent="submit">
    <div class="row form">
      <label v-if="!revealOnly" class="field budget">
        <span>Budget max (€)</span>
        <input v-model.number="budget" type="number" min="1" max="1000" required />
      </label>
      <label v-if="!revealOnly" class="field date">
        <span>Fin des inscriptions</span>
        <input v-model="deadline" type="datetime-local" :max="maxDeadline" required @input="invalid = ''" />
      </label>
      <label class="field date">
        <span>Révélation des cadeaux</span>
        <input v-model="reveal" type="datetime-local" required @input="invalid = ''" />
      </label>
      <button type="submit" class="btn btn--primary" :disabled="busy">{{ busy ? 'Un instant…' : submitLabel }}</button>
    </div>
    <p v-if="invalid" class="notice notice--error" role="alert">{{ invalid }}</p>
  </form>
</template>

<style scoped>
.form { align-items: flex-end; --gap: 14px; }
.budget { width: 150px; }
.date { flex: 1 1 220px; min-width: 0; }
</style>
