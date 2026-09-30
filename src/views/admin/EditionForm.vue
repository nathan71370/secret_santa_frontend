<script setup lang="ts">
import { ref } from 'vue'
import { endOfYearLocalInput, parseLocalInput, toLocalInput } from '@/utils/datetime'

const props = defineProps<{ initial?: { budgetEur: number; deadline: string }; submitLabel: string; busy?: boolean }>()
const emit = defineEmits<{ submit: [{ budgetEur: number; deadline: string }] }>()

// Le backend refuse une deadline passée ou au-delà du 31 décembre de l'année en cours.
const maxDeadline = endOfYearLocalInput()

function defaultDeadline(): string {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  d.setHours(20, 0, 0, 0)
  const lastDay = new Date(new Date().getFullYear(), 11, 31, 20, 0, 0, 0)
  return (d > lastDay ? lastDay : d).toISOString()
}

const budget = ref(props.initial?.budgetEur ?? 30)
const deadline = ref(toLocalInput(props.initial?.deadline ?? defaultDeadline()))
const invalid = ref('')

function submit() {
  const iso = parseLocalInput(deadline.value)
  if (!iso) {
    invalid.value = 'Choisis une date et une heure de fin valides.'
    return
  }
  invalid.value = ''
  emit('submit', { budgetEur: budget.value, deadline: iso })
}
</script>

<template>
  <form class="stack" style="--gap: 10px" @submit.prevent="submit">
    <div class="row form">
      <label class="field budget">
        <span>Budget max (€)</span>
        <input v-model.number="budget" type="number" min="1" max="1000" required />
      </label>
      <label class="field deadline">
        <span>Fin des inscriptions</span>
        <input v-model="deadline" type="datetime-local" :max="maxDeadline" required @input="invalid = ''" />
      </label>
      <button type="submit" class="btn btn--primary" :disabled="busy">{{ busy ? 'Un instant…' : submitLabel }}</button>
    </div>
    <p v-if="invalid" class="notice notice--error" role="alert">{{ invalid }}</p>
  </form>
</template>

<style scoped>
.form { align-items: flex-end; --gap: 14px; }
.budget { width: 150px; }
.deadline { flex: 1 1 220px; min-width: 0; }
</style>
