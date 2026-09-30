<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  confirmDisabled?: boolean
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  (open) => {
    if (!dialog.value) return
    if (open && !dialog.value.open) dialog.value.showModal()
    if (!open && dialog.value.open) dialog.value.close()
  },
  { flush: 'post' },
)
</script>

<template>
  <dialog ref="dialog" class="dialog" @cancel.prevent="emit('cancel')">
    <form method="dialog" class="stack" @submit.prevent="emit('confirm')">
      <h2>{{ title }}</h2>
      <div class="stack body"><slot /></div>
      <div class="row actions">
        <button type="button" class="btn btn--ghost" :disabled="busy" @click="emit('cancel')">Annuler</button>
        <button type="submit" class="btn" :class="danger ? 'btn--danger' : 'btn--primary'" :disabled="busy || confirmDisabled">
          {{ busy ? 'Un instant…' : confirmLabel }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(480px, 100% - 32px);
  max-height: calc(100dvh - 32px);
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(420px 200px at 100% 0%, rgb(232 184 92 / 0.08), transparent 70%),
    var(--night-900);
  color: var(--text);
  box-shadow: var(--shadow-lift), 0 40px 80px -30px rgb(0 0 0 / 0.9);
}
.dialog[open] { animation: rise 220ms var(--ease-out); }
.dialog::backdrop { background: rgb(3 6 14 / 0.7); backdrop-filter: blur(3px); }
.dialog[open]::backdrop { animation: fade 220ms ease-out; }
.body { color: var(--text-muted); }
.actions { justify-content: flex-end; margin-top: 8px; }
@keyframes rise {
  from { opacity: 0; transform: translateY(12px) scale(0.98); }
}
@keyframes fade {
  from { opacity: 0; }
}
</style>
