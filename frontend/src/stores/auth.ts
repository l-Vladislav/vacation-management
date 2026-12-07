import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api/client'
import type { User } from '@/api/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  let restoring: Promise<void> | undefined

  function restore() {
    restoring ??= api.get<User>('/auth/me').then(
      (response) => {
        user.value = response.data
      },
      () => {
        user.value = null
      },
    )
    return restoring
  }

  async function login(email: string, password: string) {
    user.value = (await api.post<User>('/auth/login', { email, password })).data
  }

  async function logout() {
    await api.post('/auth/logout')
    user.value = null
  }

  return { user, restore, login, logout }
})
