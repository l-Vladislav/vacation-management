<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/client'
import { roleNames, roles } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth'
import { usePendingStore } from '@/stores/pending'

const auth = useAuthStore()
const pending = usePendingStore()
const router = useRouter()
const route = useRoute()
const loggingOut = ref(false)
const logoutError = ref('')

watch(
  () => [auth.user?.roleId, route.path],
  ([roleId]) => {
    if (roleId === roles.validator) void pending.refresh()
  },
  { immediate: true },
)

async function logout() {
  loggingOut.value = true
  logoutError.value = ''
  try {
    await auth.logout()
    await router.push('/login')
  } catch (e) {
    logoutError.value = errorMessage(e)
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <header v-if="auth.user" class="border-b">
    <nav class="mx-auto flex max-w-5xl items-center gap-4 p-4">
      <strong>Vacations</strong>
      <RouterLink v-if="auth.user.roleId === roles.requester" to="/my-requests"
        >My requests</RouterLink
      >
      <RouterLink v-else to="/review">
        Review
        <Badge v-if="pending.count" class="ml-1">{{ pending.count }}</Badge>
      </RouterLink>
      <RouterLink to="/calendar">Team calendar</RouterLink>
      <span class="ml-auto text-sm text-muted-foreground">
        {{ auth.user.name }} ({{ roleNames[auth.user.roleId] }})
      </span>
      <span v-if="logoutError" class="text-sm text-destructive">{{ logoutError }}</span>
      <Button variant="outline" size="sm" :disabled="loggingOut" @click="logout">Log out</Button>
    </nav>
  </header>
  <main class="mx-auto max-w-5xl p-4">
    <RouterView />
  </main>
</template>
