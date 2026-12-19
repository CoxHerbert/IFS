import { useAuthStore } from '@/stores/auth'
import { notifyUnauthorized } from '@/api/client'
import { usePreferencesStore } from '@/stores/preferences'
export { request, queryString, setUnauthorizedHandler } from '@/api/client'
export { loadKindDict, loadDialCodeDict } from '@/api/dictionaries'

export const statusLabel: Record<string, string> = {
  pending: '待审核',
  active: '展示中',
  withdrawn: '已下架',
  rejected: '已驳回',
  expired: '已过期',
}

export function signedIn(): boolean {
  const auth = useAuthStore()
  if (auth.isAuthenticated) return true
  notifyUnauthorized()
  return false
}

export function getKindOptions() {
  return usePreferencesStore().kindOptions
}

export function getKindLabel(value: unknown) {
  return usePreferencesStore().kindLabel(value)
}

export function getDialCodeOptions() {
  return usePreferencesStore().dialCodes
}
