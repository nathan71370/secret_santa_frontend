<script setup lang="ts">
import { ref } from 'vue'
import type { Gift } from '@/api/types'

defineProps<{ gift: Gift; editable: boolean }>()
const emit = defineEmits<{ edit: []; remove: [] }>()
const viewer = ref<HTMLDialogElement | null>(null)
</script>

<template>
  <article class="gift">
    <button
      v-if="gift.photoUrl"
      type="button"
      class="thumb"
      :aria-label="`Agrandir la photo : ${gift.description}`"
      @click="viewer?.showModal()"
    >
      <img :src="gift.photoUrl" :alt="`Photo : ${gift.description}`" loading="lazy" />
    </button>
    <div v-else class="thumb thumb--empty" aria-hidden="true">🎁</div>
    <p class="desc">{{ gift.description }}</p>
    <div v-if="editable" class="row actions">
      <button type="button" class="btn btn--ghost btn--sm" @click="emit('edit')">Modifier</button>
      <button type="button" class="btn btn--danger btn--sm" @click="emit('remove')">Supprimer</button>
    </div>
    <dialog
      v-if="gift.photoUrl"
      ref="viewer"
      class="viewer"
      :aria-label="`Photo : ${gift.description}`"
      @click="viewer?.close()"
    >
      <img :src="gift.photoUrl" :alt="`Photo : ${gift.description}`" />
      <p>{{ gift.description }}</p>
      <button type="button" class="btn btn--ghost btn--sm close">Fermer</button>
    </dialog>
  </article>
</template>

<style scoped>
.gift {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 12px 16px;
  border-radius: var(--radius-md);
  background: linear-gradient(180deg, var(--cream-50), var(--cream-100));
  color: var(--ink-900);
  box-shadow: var(--shadow-paper);
}
.gift:nth-child(odd) { transform: rotate(-0.8deg); }
.gift:nth-child(even) { transform: rotate(0.7deg); }
.thumb {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
  aspect-ratio: 4 / 3;
  background: var(--cream-200);
  cursor: zoom-in;
}
.thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform 300ms var(--ease-out); }
.thumb:hover img { transform: scale(1.03); }
.thumb:focus-visible { outline-offset: 2px; outline-color: var(--berry-600); }
.thumb--empty { display: grid; place-items: center; font-size: 2.4rem; cursor: default; }
.desc { font-weight: 500; overflow-wrap: anywhere; white-space: pre-line; }
.actions { --gap: 8px; margin-top: auto; }
.actions .btn--ghost { color: var(--ink-900); border-color: rgb(27 31 42 / 0.25); }
.actions .btn--ghost:hover:not(:disabled) { background: rgb(27 31 42 / 0.06); border-color: rgb(27 31 42 / 0.4); }
.actions .btn--danger { color: var(--berry-600); border-color: rgb(165 42 33 / 0.4); }
.actions .btn--danger:hover:not(:disabled) { background: rgb(165 42 33 / 0.08); color: var(--berry-600); border-color: var(--berry-600); }
.actions .btn:focus-visible { outline-color: var(--berry-600); }
.viewer {
  max-width: min(900px, 100% - 32px);
  max-height: calc(100dvh - 32px);
  padding: 12px;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--cream-50);
  color: var(--ink-900);
  cursor: zoom-out;
}
.viewer[open] { animation: pop 220ms var(--ease-out); }
.viewer::backdrop { background: rgb(3 6 14 / 0.85); }
.viewer img { max-height: min(72dvh, 100dvh - 170px); margin-inline: auto; border-radius: 10px; }
.viewer p { padding: 10px 4px 2px; overflow-wrap: anywhere; white-space: pre-line; }
.close { display: flex; margin: 8px 0 0 auto; color: var(--ink-900); border-color: rgb(27 31 42 / 0.25); }
.close:focus-visible { outline-color: var(--berry-600); }
@keyframes pop { from { opacity: 0; transform: scale(0.97); } }
</style>
