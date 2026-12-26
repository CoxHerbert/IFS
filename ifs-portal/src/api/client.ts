import { message } from 'ant-design-vue'
import type { ApiEnvelope } from '@/types/market'
import { useAuthStore } from '@/stores/auth'
let unauthorizedHandler: (() => void) | undefined
export function setUnauthorizedHandler(handler: () => void) { unauthorizedHandler = handler }
export function notifyUnauthorized() { unauthorizedHandler?.() }
const base = (import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_BASE || '/api')).replace(/\/$/, '')
export async function request<T = unknown>(path: string, method = 'GET', data?: unknown): Promise<T> { try { const auth = useAuthStore(); const headers: Record<string, string> = { Authorization: 'Bearer ' + auth.token }; if (data !== undefined) headers['Content-Type'] = 'application/json'; const response = await fetch(base + '/market' + path, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) }); let result: ApiEnvelope<T>; try { result = await response.json() } catch { throw new Error('服务器返回无效数据，请稍后重试') } if (response.status === 401 || result.code === 401) { auth.logout(); unauthorizedHandler?.() } if (!response.ok || result.code !== 200) throw new Error(result.msg || '请求失败'); return result.data } catch (error) { const failure = error instanceof TypeError ? new Error('网络连接失败，请重试') : error as Error; message.error(failure.message); throw failure } }
export const queryString = (query: object) => Object.entries(query).filter(([, value]) => value !== '' && value != null).map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(String(value))).join('&')
export async function requestMultipart<T = unknown>(path: string, data: FormData): Promise<T> {
  try {
    const auth = useAuthStore()
    const response = await fetch(base + '/market' + path, { method:'POST', headers:{ Authorization:'Bearer ' + auth.token }, body:data })
    const result: ApiEnvelope<T> = await response.json()
    if (response.status === 401 || result.code === 401) { auth.logout(); unauthorizedHandler?.() }
    if (!response.ok || result.code !== 200) throw new Error(result.msg || '请求失败')
    return result.data
  } catch (error) { const failure=error instanceof TypeError?new Error('网络连接失败，请重试'):error as Error; message.error(failure.message); throw failure }
}
export async function requestPublic<T = unknown>(path: string): Promise<T> {
  try {
    const response = await fetch(base + '/market' + path, { headers: { Accept: 'application/json' } })
    const result: ApiEnvelope<T> = await response.json()
    if (!response.ok || result.code !== 200) throw new Error(result.msg || '请求失败')
    return result.data
  } catch (error) { const failure=error instanceof TypeError?new Error('网络连接失败，请重试'):error as Error; message.error(failure.message); throw failure }
}
export const statusLabel: Record<string, string> = { pending: '待审核', active: '展示中', withdrawn: '已下架', rejected: '已驳回', expired: '已过期' }

export function signedIn(): boolean { const auth = useAuthStore(); if (auth.isAuthenticated) return true; unauthorizedHandler?.(); return false }



