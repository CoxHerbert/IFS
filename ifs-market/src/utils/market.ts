import pinia from '@/stores/index'
import { useAuthStore } from '@/stores/auth'
import { usePreferencesStore } from '@/stores/preferences'

export const statusLabel = { pending: '待审核', active: '展示中', withdrawn: '已下架', rejected: '已驳回', expired: '已过期' }

export function signedIn() {
  if (useAuthStore(pinia).isLoggedIn) return true
  uni.navigateTo({ url: '/pages/login/index' })
  return false
}

export function loadKindDict(force = false) { return usePreferencesStore(pinia).loadKindDict(force) }
export function getKindLabel(value: unknown): string { return usePreferencesStore(pinia).kindLabel(value) }
export function getKindOptions() { return usePreferencesStore(pinia).kindOptions }
export function loadDialCodeDict(force = false) { return usePreferencesStore(pinia).loadDialCodeDict(force) }
export function getDialCodeOptions() { return usePreferencesStore(pinia).dialCodes }

