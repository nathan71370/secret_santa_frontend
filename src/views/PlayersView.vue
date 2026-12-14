<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { ApiError } from '@/api/client'
import { listPlayers } from '@/api/endpoints'
import type { Participant } from '@/api/types'

const players = ref<Participant[]>([])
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
      <p class="muted">Ceux qui jouent cette édition. Clique sur quelqu'un pour voir les cadeaux qu'il a reçus. Une coche sur la photo&nbsp;: son cadeau est acheté.</p>
    </header>

    <p v-if="loading" class="muted">Chargement…</p>
    <p v-else-if="error" class="notice notice--error" role="alert">{{ error }}</p>
    <p v-else-if="!players.length" class="notice">Personne n'est encore inscrit. Ça viendra&nbsp;!</p>

    <ul v-else class="grid">
      <li v-for="(p, i) in players" :key="p.playerId" :style="{ '--i': i }">
        <RouterLink :to="`/joueurs/${p.playerId}`" class="player">
          <span class="portrait">
            <PlayerAvatar :pseudo="p.pseudo" :photo="p.avatarUrl" size="lg" />
            <span v-if="p.giftBought" class="bought" title="Cadeau acheté">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
              <span class="visually-hidden">Cadeau acheté</span>
            </span>
          </span>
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
.portrait { position: relative; display: inline-flex; }
.bought {
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--pine-600);
  box-shadow: 0 0 0 3px var(--night-900);
}
.bought svg { width: 14px; height: 14px; fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.name { font-weight: 600; text-align: center; overflow-wrap: anywhere; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
</style>
