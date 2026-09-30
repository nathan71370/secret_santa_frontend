<script setup lang="ts">
import { computed, toRef, watch } from 'vue'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps<{ deadline: string }>()
const emit = defineEmits<{ done: [] }>()

const target = computed(() => new Date(toRef(props, 'deadline').value))
const left = useCountdown(target)

watch(
  () => left.value?.done,
  (done) => {
    if (done) emit('done')
  },
  { immediate: true },
)

const units = computed(() => {
  const l = left.value
  if (!l) return []
  return [
    { value: l.days, label: l.days > 1 ? 'jours' : 'jour' },
    { value: l.hours, label: 'h' },
    { value: l.minutes, label: 'min' },
    { value: l.seconds, label: 's' },
  ]
})
</script>

<template>
  <div class="clock" role="timer" aria-live="off" aria-label="Temps restant avant la fin des inscriptions">
    <div v-for="u in units" :key="u.label" class="unit">
      <span class="value">{{ String(u.value).padStart(2, '0') }}</span>
      <span class="label">{{ u.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.clock { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; max-width: 460px; }
.unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 14px 6px 10px;
  border-radius: var(--radius-md);
  background: rgb(7 13 26 / 0.6);
  border: 1px solid rgb(232 184 92 / 0.25);
  box-shadow: inset 0 0 24px rgb(232 184 92 / 0.06);
}
.value {
  font: 600 clamp(1.8rem, 7vw, 2.6rem) / 1 var(--font-display);
  font-variant-numeric: tabular-nums;
  color: var(--gold-300);
  text-shadow: 0 0 18px rgb(232 184 92 / 0.35);
}
.label { margin-top: 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--text-faint); }
</style>
