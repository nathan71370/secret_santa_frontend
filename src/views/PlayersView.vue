<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { ApiError } from '@/api/client'
import { listPlayers } from '@/api/endpoints'
import type { PlayerRef } from '@/api/types'

const players = ref<PlayerRef[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    players.value = await listPlayers()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Impossible de charger les participants.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="stack" style="--gap: 28px">
    <header class="stack" style="--gap: 10px">
      <p class="eyebrow">La bande</p>
      <h1>Les lutins</h1>
      <p class="muted">Tous ceux qui ont déjà joué. Clique sur quelqu'un pour voir les cadeaux qu'il a reçus.</p>
    </header>

    <p v-if="loading" class="muted">Chargement…</p>
    <p v-else-if="error" class="notice notice--error" role="alert">{{ error }}</p>
    <p v-else-if="!players.length" class="notice">Personne n'a encore joué. Ça viendra&nbsp;!</p>

    <ul v-else class="grid">
      <li v-for="(p, i) in players" :key="p.playerId" :style="{ '--i': i }">
        <RouterLink :to="`/joueurs/${p.playerId}`" class="player">
          <PlayerAvatar :pseudo="p.pseudo" :photo="p.avatarUrl" size="lg" />
          <span class="name">{{ p.pseudo }}</span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
}
.grid li { animation: rise 500ms var(--ease-out) both; animation-delay: calc(min(var(--i), 20) * 40ms); }
.player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  height: 100%;
  padding: 22px 12px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: rgb(19 32 58 / 0.55);
  color: var(--text);
  text-decoration: none;
  transition: transform 180ms var(--ease-out), border-color 180ms, background-color 180ms;
}
.player:hover { transform: translateY(-3px) rotate(-0.6deg); border-color: rgb(232 184 92 / 0.45); background: rgb(28 45 77 / 0.7); }
.player:focus-visible { border-radius: var(--radius-lg); }
.name { font-weight: 600; text-align: center; overflow-wrap: anywhere; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
</style>
