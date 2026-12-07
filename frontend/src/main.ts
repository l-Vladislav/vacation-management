import './style.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { api } from './api/client'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)
app.use(createPinia())
app.use(router)

api.interceptors.response.use(undefined, (error) => {
  const auth = useAuthStore()
  if (error.response?.status === 401 && auth.user) {
    auth.user = null
    void router.push('/login')
  }
  return Promise.reject(error)
})

app.mount('#app')
