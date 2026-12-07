import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/api/client'
import { statuses, type Page, type VacationRequest } from '@/api/types'

export const usePendingStore = defineStore('pending', () => {
  const count = ref(0)

  async function refresh() {
    const params = { statusId: statuses.pending }
    try {
      count.value = (await api.get<Page<VacationRequest>>('/requests', { params })).data.total
    } catch {
      // Keep the last known count; the next navigation or decision refreshes it.
    }
  }

  return { count, refresh }
})
