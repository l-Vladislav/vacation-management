import { ref, shallowRef } from 'vue'
import { errorMessage } from '@/api/client'

export function useLoader<T>(load: (signal: AbortSignal) => Promise<T>) {
  const data = shallowRef<T>()
  const loading = ref(false)
  const error = ref('')
  let controller: AbortController | undefined

  async function reload() {
    controller?.abort()
    const current = new AbortController()
    controller = current
    loading.value = true
    error.value = ''
    try {
      data.value = await load(current.signal)
    } catch (e) {
      if (controller === current) error.value = errorMessage(e)
    } finally {
      if (controller === current) loading.value = false
    }
  }

  return { data, loading, error, reload }
}
