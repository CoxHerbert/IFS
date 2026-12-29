import axios, { type AxiosRequestConfig } from 'axios'
import { message } from 'ant-design-vue'
import type { ApiEnvelope } from '@/types/market'
const base = (import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_BASE || '/api')).replace(/\/$/, '')
export const http = axios.create({ baseURL: base + '/market', timeout: 15000, withCredentials: true, validateStatus: () => true })
async function send<T>(path: string, config: AxiosRequestConfig = {}): Promise<T> {
  try {
    const response = await http.request<ApiEnvelope<T>>({ ...config, url: path })
    const result = response.data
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
export function request<T = unknown>(path: string): Promise<T> { return send<T>(path) }
export function requestMultipart<T = unknown>(path: string, data: FormData): Promise<T> { return send<T>(path, { method: 'POST', data }) }
