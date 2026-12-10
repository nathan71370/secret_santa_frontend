<script setup lang="ts">
import SignOutForm from '@/components/SignOutForm.vue'
</script>

<template>
  <section class="stack center">
    <p class="eyebrow">Accès réservé</p>
    <h1>Pas d'invitation pour ce Secret Santa</h1>
    <p class="muted">Ton compte existe, mais cette application ne t'est pas ouverte. Demande à Nathan de t'ajouter.</p>
    <a class="btn btn--ghost" href="https://dashboard.limperiam.com">Retour au tableau de bord</a>
    <SignOutForm />
  </section>
</template>

<style scoped>
.center { align-items: center; text-align: center; padding-top: 12vh; --gap: 20px; }
</style>
