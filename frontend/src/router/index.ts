import { createRouter, createWebHistory } from 'vue-router'
import { roles, type RoleId } from '@/api/types'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    role?: RoleId
  }
}

export const homeFor = (roleId: RoleId) => (roleId === roles.validator ? '/review' : '/my-requests')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  linkActiveClass: 'font-semibold underline',
  routes: [
    { path: '/login', component: () => import('@/views/LoginView.vue'), meta: { public: true } },
    {
      path: '/my-requests',
      component: () => import('@/views/MyRequestsView.vue'),
      meta: { role: roles.requester },
    },
    {
      path: '/review',
      component: () => import('@/views/ReviewView.vue'),
      meta: { role: roles.validator },
    },
    { path: '/calendar', component: () => import('@/views/CalendarView.vue') },
    { path: '/', redirect: '/login' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  const user = auth.user
  if (!user) return to.meta.public ? true : '/login'
  if (to.meta.public) return homeFor(user.roleId)
  if (to.meta.role && to.meta.role !== user.roleId) return homeFor(user.roleId)
  return true
})

export default router
