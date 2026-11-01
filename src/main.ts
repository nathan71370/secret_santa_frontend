import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
// Polices auto-hébergées (aucune requête vers Google) : Fraunces avec les axes opsz, wght, SOFT et WONK.
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/figtree'
import './styles/tokens.css'
import './styles/base.css'

createApp(App).use(createPinia()).use(router).mount('#app')

// PWA : service worker prudent (assets hashés + page hors-ligne), prod uniquement.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
