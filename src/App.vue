<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import SnowFall from '@/components/SnowFall.vue'
import { useSession } from '@/stores/session'

const session = useSession()
</script>

<template>
  <SnowFall />
  <AppHeader v-if="session.status === 'ready'" />
  <main class="page">
    <p v-if="session.status === 'error'" class="notice notice--error">
      Le serveur ne répond pas. Réessaie dans un instant.
    </p>
    <RouterView v-else />
  </main>
</template>
