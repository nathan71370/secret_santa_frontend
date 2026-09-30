<script setup lang="ts">
import type { MailRow, MailStatus } from '@/api/types'

defineProps<{ rows: MailRow[] }>()
const emit = defineEmits<{ resend: [playerId: number] }>()

const labels: Record<MailStatus, string> = {
  pending: 'En attente',
  sending: 'Envoi…',
  sent: 'Envoyé',
  failed: 'Échec',
  none: '—',
}
const inFlight = (s: MailStatus) => s === 'pending' || s === 'sending'
</script>

<template>
  <ul class="list">
    <li v-for="r in rows" :key="r.playerId" class="item">
      <span class="pseudo">{{ r.pseudo }}</span>
      <span class="status" :class="`status--${r.mailStatus}`">{{ labels[r.mailStatus] }}</span>
      <span v-if="r.mailError" class="error" :title="r.mailError">{{ r.mailError }}</span>
      <button type="button" class="btn btn--ghost btn--sm resend" :disabled="inFlight(r.mailStatus)" @click="emit('resend', r.playerId)">
        Renvoyer
      </button>
    </li>
  </ul>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; }
.item { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 0; border-bottom: 1px solid var(--line); }
.pseudo { font-weight: 600; flex: 1 1 140px; }
.status { font-size: 0.8rem; font-weight: 700; padding: 3px 10px; border-radius: var(--radius-pill); }
.status--sent { background: rgb(88 176 138 / 0.15); color: var(--pine-300); }
.status--pending,
.status--sending { background: rgb(232 184 92 / 0.15); color: var(--gold-300); }
.status--failed { background: rgb(200 55 44 / 0.18); color: #ffb4ab; }
.status--none { color: var(--text-faint); }
.error { flex-basis: 100%; font-size: 0.8rem; color: #ffb4ab; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.resend { margin-left: auto; }
</style>
