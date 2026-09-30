import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from './stores/session'
import { clearChunkReloadFlag, reloadOnChunkError } from './utils/chunkReload'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/joueurs', name: 'players', component: () => import('./views/PlayersView.vue') },
    {
      path: '/joueurs/:id(\\d+)',
      name: 'profile',
      component: () => import('./views/ProfileView.vue'),
      props: (route) => ({ id: Number(route.params.id) }),
    },
    { path: '/admin', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { admin: true } },
    { path: '/pas-d-acces', name: 'no-access', component: () => import('./views/NoAccessView.vue'), meta: { public: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

router.beforeEach(async (to) => {
  if (to.meta.public) return true
  const session = useSession()
  await session.load()
  if (session.status === 'forbidden') return { name: 'no-access' }
  if (session.status === 'redirecting') return false
  // En panne (`error`), on laisse passer : App.vue affiche le message.
  if (to.meta.admin && !session.me?.isAdmin) return { name: 'home' }
  return true
})

// Après un déploiement, les anciens chunks disparaissent : on recharge la page visée une fois.
router.onError((err, to) => {
  reloadOnChunkError(err, to.fullPath)
})
router.afterEach((_to, _from, failure) => {
  if (!failure) clearChunkReloadFlag()
})
