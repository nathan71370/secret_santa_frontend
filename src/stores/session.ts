import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ApiError } from '@/api/client'
import { getMe } from '@/api/endpoints'
import type { Me } from '@/api/types'

export type SessionStatus = 'idle' | 'loading' | 'ready' | 'forbidden' | 'redirecting' | 'error'

export const useSession = defineStore('session', () => {
  const me = ref<Me | null>(null)
  const status = ref<SessionStatus>('idle')
  let pending: Promise<void> | null = null

  function load(): Promise<void> {
    if (status.value === 'ready') return Promise.resolve()
    pending ??= (async () => {
      status.value = 'loading'
      try {
        me.value = await getMe()
        status.value = 'ready'
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) status.value = 'forbidden'
        else if (e instanceof ApiError && e.status === 401) status.value = 'redirecting'
        else status.value = 'error'
      } finally {
        pending = null
      }
    })()
    return pending
  }

  return { me, status, load }
})
