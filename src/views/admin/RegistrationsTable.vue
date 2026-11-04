<script setup lang="ts">
import { computed } from 'vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import type { DirectoryEntry } from '@/api/types'

const props = defineProps<{ rows: DirectoryEntry[]; disabled: boolean; pending?: ReadonlySet<number> }>()
const emit = defineEmits<{ change: [playerId: number, value: boolean | null] }>()

const options: { value: boolean | null; label: string }[] = [
  { value: true, label: 'Oui' },
  { value: false, label: 'Non' },
  { value: null, label: '—' },
]

const counts = computed(() => ({
  yes: props.rows.filter((r) => r.registration === true).length,
  no: props.rows.filter((r) => r.registration === false).length,
  none: props.rows.filter((r) => r.registration === null).length,
}))
</script>

<template>
  <div class="stack" style="--gap: 12px">
    <p class="row counts">
      <span class="chip">✓ {{ counts.yes }} {{ counts.yes > 1 ? 'participent' : 'participe' }}</span>
      <span class="chip chip--muted">✗ {{ counts.no }} {{ counts.no > 1 ? 'déclinent' : 'décline' }}</span>
      <span class="chip chip--muted">… {{ counts.none }} sans réponse</span>
    </p>
    <ul class="list">
      <li v-for="r in rows" :key="r.playerId" class="item">
        <PlayerAvatar :pseudo="r.pseudo" :photo="r.avatarUrl" size="sm" />
        <div class="who">
          <span class="pseudo">{{ r.pseudo }}</span>
          <span class="email">{{ r.email }}</span>
        </div>
        <span v-if="r.answeredByAdmin" class="by-admin" title="Réponse saisie par l'admin">par toi</span>
        <div class="segmented" role="group" :aria-label="`Participation de ${r.pseudo}`" :aria-busy="pending?.has(r.playerId) || undefined">
          <button
            v-for="o in options"
            :key="String(o.value)"
            type="button"
            :class="{ on: r.registration === o.value }"
            :aria-pressed="r.registration === o.value"
            :disabled="disabled || pending?.has(r.playerId)"
            @click="r.registration !== o.value && emit('change', r.playerId, o.value)"
          >
            {{ o.label }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.counts { --gap: 8px; }
.chip--muted { background: rgb(207 224 245 / 0.06); border-color: var(--line); color: var(--text-muted); }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.item { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.who { display: flex; flex-direction: column; min-width: 0; flex: 1 1 160px; }
.pseudo { font-weight: 600; }
.email { font-size: 0.82rem; color: var(--text-faint); overflow: hidden; text-overflow: ellipsis; }
.by-admin { font-size: 0.75rem; color: var(--gold-400); }
.segmented { display: inline-flex; border: 1px solid var(--line); border-radius: var(--radius-pill); overflow: hidden; }
.segmented button {
  min-width: 48px;
  min-height: 36px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font: 600 0.85rem var(--font-body);
  cursor: pointer;
}
.segmented button + button { border-left: 1px solid var(--line); }
.segmented button.on { background: var(--gold-300); color: var(--night-950); }
.segmented button:disabled { cursor: not-allowed; opacity: 0.6; }
</style>
