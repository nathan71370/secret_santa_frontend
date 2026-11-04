<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PlayerAvatar from './PlayerAvatar.vue'
import type { PlayerRef } from '@/api/types'

const props = defineProps<{ target: PlayerRef; year: number; playerId: number }>()

/** Par année et par joueur : sur un navigateur partagé, chacun ouvre son propre paquet. */
const key = computed(() => `santa-revealed-${props.year}-${props.playerId}`)
function readRevealed(k: string): boolean {
  try {
    return localStorage.getItem(k) === '1'
  } catch {
    return false
  }
}
const revealed = ref(false)
watch(key, (k) => (revealed.value = readRevealed(k)), { immediate: true })

function reveal() {
  revealed.value = true
  try {
    localStorage.setItem(key.value, '1')
  } catch {
    /* navigation privée : on oublie simplement */
  }
}
</script>

<template>
  <div class="scene">
    <button
      class="card3d"
      :class="{ 'is-revealed': revealed }"
      type="button"
      :aria-pressed="revealed"
      :aria-label="revealed ? `Ta cible : ${target.pseudo}` : 'Découvrir ma cible'"
      @click="reveal"
    >
      <span class="face front" aria-hidden="true">
        <span class="ribbon ribbon--v" />
        <span class="ribbon ribbon--h" />
        <span class="bow"><span class="knot" /></span>
        <span class="hint">Touche pour ouvrir</span>
      </span>
      <span class="face back">
        <span class="eyebrow">Tu offres un cadeau à</span>
        <PlayerAvatar :pseudo="target.pseudo" :photo="target.avatarUrl" size="xl" />
        <span class="name">{{ target.pseudo }}</span>
      </span>
    </button>
    <RouterLink v-if="revealed" :to="`/joueurs/${target.playerId}`" class="btn btn--ghost profile-link">
      Voir ses cadeaux des années passées
    </RouterLink>
  </div>
</template>

<style scoped>
.scene { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 18px; perspective: 1400px; }
.card3d {
  position: relative;
  width: min(340px, 100%);
  aspect-ratio: 4 / 5;
  border: 0;
  padding: 0;
  background: none;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 900ms var(--ease-out);
}
.card3d.is-revealed { transform: rotateY(180deg); cursor: default; }
.face {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-lg);
  backface-visibility: hidden;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.front {
  background:
    repeating-linear-gradient(45deg, rgb(255 255 255 / 0.05) 0 12px, transparent 12px 24px),
    linear-gradient(160deg, var(--berry-400), var(--berry-600));
  box-shadow: var(--shadow-paper);
  animation: breathe 3.2s ease-in-out infinite;
}
.ribbon { position: absolute; background: linear-gradient(90deg, var(--gold-600), var(--gold-300), var(--gold-600)); }
.ribbon--v { top: 0; bottom: 0; left: calc(50% - 16px); width: 32px; }
.ribbon--h { left: 0; right: 0; top: calc(42% - 16px); height: 32px; background: linear-gradient(180deg, var(--gold-600), var(--gold-300), var(--gold-600)); }
/* Nœud doré en CSS, centré sur le croisement des rubans */
.bow {
  position: absolute;
  left: 50%;
  top: 42%;
  width: 124px;
  height: 64px;
  transform: translate(-50%, -58%);
  filter: drop-shadow(0 6px 10px rgb(0 0 0 / 0.35));
}
.bow::before,
.bow::after {
  content: '';
  position: absolute;
  top: 6px;
  width: 58px;
  height: 46px;
  border: 11px solid var(--gold-400);
  border-radius: 50%;
  box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.35), 0 1px 0 var(--gold-600);
}
.bow::before { left: 0; transform: rotate(-16deg); }
.bow::after { right: 0; transform: rotate(16deg); }
.knot {
  position: absolute;
  z-index: 1;
  left: calc(50% - 15px);
  top: calc(50% - 12px);
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: radial-gradient(circle at 35% 30%, var(--gold-300), var(--gold-600));
  box-shadow: 0 2px 4px rgb(0 0 0 / 0.3);
}
.hint {
  position: absolute;
  bottom: 22px;
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  background: rgb(7 13 26 / 0.55);
  color: var(--cream-50);
  font-weight: 600;
  font-size: 0.9rem;
}
.back {
  transform: rotateY(180deg);
  background: linear-gradient(180deg, var(--cream-50), var(--cream-100));
  color: var(--ink-900);
  box-shadow: var(--shadow-paper), 0 0 0 1px rgb(232 184 92 / 0.5), 0 0 70px -12px rgb(232 184 92 / 0.45);
  padding: 24px;
  text-align: center;
}
.back .eyebrow { color: var(--berry-600); }
.name {
  font: 600 clamp(2rem, 8vw, 2.8rem) / 1.05 var(--font-display);
  font-variation-settings: 'SOFT' 100, 'WONK' 1;
  word-break: break-word;
}
@keyframes breathe {
  0%, 100% { transform: translateY(0) rotate(-0.6deg); }
  50% { transform: translateY(-6px) rotate(0.6deg); }
}
</style>
