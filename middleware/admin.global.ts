import { ADMIN_API_TOKEN_STORAGE_KEY } from '~/composables/useAdminAuth'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server || to.path === '/') return

  if (!window.localStorage.getItem(ADMIN_API_TOKEN_STORAGE_KEY)) {
    return navigateTo('/')
  }

  try {
    await apiFetch('/api/admin/check')
  } catch {
    useAdminAuth().clearToken()
    return navigateTo('/')
  }
})
