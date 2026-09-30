<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'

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
const titleId = useId()

function sync(open: boolean) {
  if (!dialog.value) return
  if (open && !dialog.value.open) dialog.value.showModal()
  if (!open && dialog.value.open) dialog.value.close()
}

// `immediate` s'exécute avant que la ref du <dialog> existe : onMounted ouvre
// un dialogue monté directement avec open=true.
watch(() => props.open, sync, { flush: 'post', immediate: true })
onMounted(() => sync(props.open))
</script>

<template>
  <dialog ref="dialog" class="dialog" :aria-labelledby="titleId" @cancel.prevent="emit('cancel')">
    <form method="dialog" class="stack" @submit.prevent="emit('confirm')">
      <h2 :id="titleId">{{ title }}</h2>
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
  overflow-y: auto;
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
