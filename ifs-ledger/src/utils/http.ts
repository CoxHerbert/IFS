import axios from 'axios'
import { uniAdapter } from './uni-adapter'
interface ApiEnvelope<T> { code: number; msg?: string; data: T }
let baseURL = import.meta.env.VITE_LEDGER_API_BASE || '/ledger-api'
// #ifndef H5
baseURL = import.meta.env.VITE_LEDGER_API_BASE || 'https://ledger.baozenan.online/ledger-api'
// #endif
export const http = axios.create({ baseURL, timeout: 15000, adapter: uniAdapter })
export async function request<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', data?: unknown, token?: string): Promise<T> {
  try {
    const response = await http.request<ApiEnvelope<T>>({ url: path, method, ...(method === 'GET' ? { params: data } : { data }), headers: token ? { Authorization: 'Bearer ' + token } : {} })
    const body = response.data
    if (!body || typeof body !== 'object' || typeof body.code !== 'number') throw new Error('服务器返回无效数据')
    if (body.code !== 200) throw new Error(body.msg || '请求失败')
    return body.data
  } catch (error) {
    if (axios.isCancel(error)) throw error
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') throw new Error('请求超时，请重试')
      throw new Error(error.response?.data?.msg || (error.response ? '请求失败 (' + error.response.status + ')' : '网络连接失败'))
    }
    throw error
  }
}
