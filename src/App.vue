<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import SnowFall from '@/components/SnowFall.vue'
import { useSession } from '@/stores/session'

const session = useSession()
const reload = () => window.location.reload()
</script>

<template>
  <SnowFall />
  <AppHeader v-if="session.status === 'ready'" />
  <main class="page">
    <div v-if="session.status === 'error'" class="stack">
      <p class="notice notice--error" role="alert">Le serveur ne répond pas. Réessaie dans un instant.</p>
      <div class="row">
        <button type="button" class="btn btn--primary" @click="reload">Réessayer</button>
      </div>
    </div>
    <RouterView v-else />
  </main>
</template>
