<script setup lang="ts">
import { LOGOUT_PATH } from '@/api/client'

// A real form POST, not a fetch: the backend answers with a redirect to the
// identity provider, which ends its own session, and the browser must follow.
const action = LOGOUT_PATH
</script>

<template>
  <form method="post" :action="action" class="sign-out">
    <button type="submit" class="btn btn--ghost">Se déconnecter</button>
  </form>
</template>

<style scoped>
.sign-out { display: inline-flex; margin: 0; }
</style>
