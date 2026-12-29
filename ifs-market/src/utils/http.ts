import axios from 'axios'
import { uniAdapter, type UniRequestConfig } from './uni-adapter'

export interface ApiEnvelope<T> { code: number; msg?: string; data: T }
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || 'https://market.baozenan.online/admin-api',
  timeout: 15000,
  adapter: uniAdapter,
})

// Image safety checks return {status} directly rather than a business envelope.
export async function requestJson<T>(path: string, config: UniRequestConfig = {}): Promise<T> {
  try {
    const response = await http.request<T>({ ...config, url: path })
    if (!response.data || typeof response.data !== 'object') throw new Error('服务器返回无效数据')
    return response.data
  } catch (error) {
    if (axios.isCancel(error)) throw error
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') throw new Error('请求超时，请重试')
      throw new Error(error.response?.data?.msg || (error.response ? `请求失败 (${error.response.status})` : '网络连接失败'))
    }
    throw error
  }
}
export async function request<T>(path: string, config: UniRequestConfig = {}): Promise<T> {
  const body = await requestJson<ApiEnvelope<T>>(path, config)
  if (body.code !== 200) throw new Error(body.msg || '请求失败')
  return body.data
}
export function uploadFile<T>(path: string, filePath: string, name = 'file'): Promise<T> {
  return requestJson<T>(path, { method: 'POST', upload: { filePath, name } })
}
