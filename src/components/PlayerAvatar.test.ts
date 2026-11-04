import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, reactive } from 'vue'
import PlayerAvatar from './PlayerAvatar.vue'

let host: HTMLElement | null = null
let unmount: (() => void) | null = null

function mount(props: { pseudo: string; photo?: string | null }) {
  const state = reactive({ ...props })
  host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(PlayerAvatar, state) })
  app.mount(host)
  unmount = () => app.unmount()
  return { el: host.firstElementChild as HTMLElement, state }
}

afterEach(() => {
  unmount?.()
  host?.remove()
  host = null
  unmount = null
})

describe('PlayerAvatar', () => {
  it('initiales sans photo', () => {
    const { el } = mount({ pseudo: 'Alice', photo: null })
    expect(el.querySelector('img')).toBeNull()
    expect(el.textContent).toBe('AL')
  })

  it('photo quand une URL est donnée', () => {
    const { el } = mount({ pseudo: 'Alice', photo: 'https://auth.test/avatars/1.jpg' })
    const img = el.querySelector('img')
    expect(img?.getAttribute('src')).toBe('https://auth.test/avatars/1.jpg')
    expect(el.textContent).toBe('')
  })

  it("retombe sur les initiales si l'image ne charge pas, et retente une nouvelle photo", async () => {
    const { el, state } = mount({ pseudo: 'Bob Martin', photo: 'https://auth.test/avatars/2.jpg' })
    el.querySelector('img')!.dispatchEvent(new Event('error'))
    await nextTick()
    expect(el.querySelector('img')).toBeNull()
    expect(el.textContent).toBe('BM')

    state.photo = 'https://auth.test/avatars/2.webp'
    await nextTick()
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://auth.test/avatars/2.webp')
  })
})
