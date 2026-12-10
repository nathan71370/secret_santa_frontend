import { createApp } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import SignOutForm from './SignOutForm.vue'

describe('SignOutForm', () => {
  let host: HTMLElement | null = null
  afterEach(() => {
    host?.remove()
    host = null
  })

  it('est un formulaire POST vers /auth/logout, sans JavaScript', () => {
    host = document.createElement('div')
    document.body.append(host)
    createApp(SignOutForm).mount(host)
    const form = host.querySelector('form')!
    expect(form.getAttribute('method')).toBe('post')
    expect(form.getAttribute('action')).toBe('/auth/logout')
    const button = form.querySelector('button')!
    expect(button.getAttribute('type')).toBe('submit')
    expect(button.textContent).toContain('Se déconnecter')
  })
})
