import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/api/client'
import { roles } from '@/api/types'
import router from '@/router'

// The guard is under test, not the pages; loading the real ones can outlast the test timeout.
vi.mock('@/views/LoginView.vue', () => ({ default: {} }))
vi.mock('@/views/MyRequestsView.vue', () => ({ default: {} }))
vi.mock('@/views/ReviewView.vue', () => ({ default: {} }))
vi.mock('@/views/CalendarView.vue', () => ({ default: {} }))

describe('router guard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('sends a visitor without a session to the login page', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('401'))
    await router.push('/review')
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('keeps a requester out of the validator page', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { id: 1, name: 'Alice', roleId: roles.requester },
    })
    await router.push('/review')
    expect(router.currentRoute.value.path).toBe('/my-requests')
  })

  it('sends a logged-in validator from the login page to the review page', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { id: 7, name: 'Victor', roleId: roles.validator },
    })
    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/review')
  })
})
