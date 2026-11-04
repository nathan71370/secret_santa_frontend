<script setup lang="ts">
import PlayerAvatar from './PlayerAvatar.vue'
import { useSession } from '@/stores/session'

const session = useSession()
</script>

<template>
  <header class="header">
    <div class="header__inner">
      <RouterLink to="/" class="brand" aria-label="Secret Santa, accueil">
        <span class="brand__mark" aria-hidden="true">✦</span>
        <span class="brand__name">Secret Santa</span>
      </RouterLink>
      <nav class="nav" aria-label="Navigation principale">
        <RouterLink to="/" class="nav__link">Accueil</RouterLink>
        <RouterLink to="/joueurs" class="nav__link">Participants</RouterLink>
        <RouterLink v-if="session.me?.isAdmin" to="/admin" class="nav__link">Admin</RouterLink>
      </nav>
      <RouterLink v-if="session.me" :to="`/joueurs/${session.me.playerId}`" class="me" :title="`Mon profil (${session.me.pseudo})`">
        <PlayerAvatar :pseudo="session.me.pseudo" :photo="session.me.avatarUrl" size="sm" />
        <span class="visually-hidden">Mon profil</span>
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
/* Fond pleine largeur : le contenu qui défile passe sous un voile nuit, bords compris. */
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: linear-gradient(180deg, var(--night-950) 55%, rgb(7 13 26 / 0));
}
.header__inner {
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(1080px, 100% - 32px);
  margin-inline: auto;
  padding: 14px 0;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex: none;
  color: var(--text);
  text-decoration: none;
  font: 600 1.25rem/1 var(--font-display);
  font-variation-settings: 'SOFT' 100, 'WONK' 1;
}
/* La bougie : l'étoile dorée vacille doucement */
.brand__mark {
  color: var(--gold-400);
  font-size: 1.1rem;
  text-shadow: 0 0 12px rgb(232 184 92 / 0.8);
  animation: flicker 5s ease-in-out infinite;
}
@keyframes flicker {
  0%, 100% { text-shadow: 0 0 12px rgb(232 184 92 / 0.8); opacity: 1; }
  38% { text-shadow: 0 0 16px rgb(243 208 138 / 0.95); }
  52% { text-shadow: 0 0 8px rgb(232 184 92 / 0.6); opacity: 0.88; }
  70% { text-shadow: 0 0 14px rgb(232 184 92 / 0.85); opacity: 1; }
}
.nav { display: flex; gap: 4px; margin-left: auto; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.nav__link {
  padding: 8px 12px;
  border-radius: var(--radius-pill);
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  white-space: nowrap;
  transition: color 160ms, background-color 160ms;
}
.nav__link:hover { color: var(--text); background: rgb(207 224 245 / 0.06); }
.nav__link.router-link-exact-active {
  color: var(--night-950);
  background: var(--gold-300);
}
.me { display: inline-flex; flex: none; text-decoration: none; border-radius: 50%; transition: transform 160ms var(--ease-out); }
.me:hover { transform: scale(1.06); }
@media (max-width: 480px) {
  /* Nom masqué visuellement ; le lien garde son nom accessible (aria-label). */
  .brand__name {
    position: absolute;
    width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
  .header__inner { gap: 8px; }
  /* Les trois liens tiennent à 360 px sans défilement caché. */
  .nav { gap: 0; }
  .nav__link { padding: 8px 9px; font-size: 0.86rem; }
}
</style>
