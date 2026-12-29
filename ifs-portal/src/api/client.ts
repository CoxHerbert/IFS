import axios, { type AxiosRequestConfig } from 'axios'
import { message } from 'ant-design-vue'
import type { ApiEnvelope } from '@/types/market'
import { useAuthStore } from '@/stores/auth'

let unauthorizedHandler: (() => void) | undefined
export function setUnauthorizedHandler(handler: () => void) { unauthorizedHandler = handler }
export function notifyUnauthorized() { unauthorizedHandler?.() }
const base = (import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_BASE || '/api')).replace(/\/$/, '')
export const http = axios.create({ baseURL: base + '/market', timeout: 15000, validateStatus: () => true })

async function send<T>(path: string, config: AxiosRequestConfig = {}, authenticated = true): Promise<T> {
  try {
    const auth = authenticated ? useAuthStore() : undefined
    const response = await http.request<ApiEnvelope<T>>({
      ...config, url: path,
      headers: { Accept: 'application/json', ...(auth?.token ? { Authorization: 'Bearer ' + auth.token } : {}), ...config.headers },
    })
    const result = response.data
    if (response.status === 401 || result?.code === 401) {
      if (authenticated) { auth?.logout(); notifyUnauthorized() }
    }
    if (!result || typeof result !== 'object' || typeof result.code !== 'number') throw new Error('服务器返回无效数据，请稍后重试')
    if (response.status < 200 || response.status >= 300 || result.code !== 200) throw new Error(result.msg || '请求失败')
    return result.data
  } catch (error) {
    if (axios.isCancel(error)) throw error
    const failure = axios.isAxiosError(error)
      ? new Error(error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' ? '请求超时，请重试' : '网络连接失败，请重试')
      : error instanceof Error ? error : new Error('请求失败')
    message.error(failure.message)
    throw failure
  }
}
export function request<T = unknown>(path: string, method = 'GET', data?: unknown): Promise<T> { return send<T>(path, { method, data }) }
export function requestMultipart<T = unknown>(path: string, data: FormData): Promise<T> { return send<T>(path, { method: 'POST', data }) }
export function requestPublic<T = unknown>(path: string): Promise<T> { return send<T>(path, {}, false) }
export const queryString = (query: object) => Object.entries(query).filter(([, value]) => value !== '' && value != null).map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(String(value))).join('&')
export const statusLabel: Record<string, string> = { pending: '待审核', active: '展示中', withdrawn: '已下架', rejected: '已驳回', expired: '已过期' }
export function signedIn(): boolean {
  if (useAuthStore().isAuthenticated) return true
  notifyUnauthorized()
  return false
}
