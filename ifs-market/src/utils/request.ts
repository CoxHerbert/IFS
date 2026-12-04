import pinia from '@/stores/index'
import { useAuthStore } from '@/stores/auth'
import type { RequestMethod } from '@/types/market'

const configuredBase = import.meta.env.VITE_API_BASE || '/api'
let base: string = configuredBase

// #ifdef H5
if (import.meta.env.DEV) base = '/api'
// #endif

interface ApiEnvelope<T> {
  code: number
  data: T
  msg?: string
}

export function request<T = unknown>(path: string, method: RequestMethod = 'GET', data?: unknown): Promise<T> {
  const auth = useAuthStore(pinia)
  const url = `${base}/market${path}`
  return new Promise<T>((resolve, reject) => uni.request({
    url,
    method,
    data: data as UniNamespace.RequestOptions['data'],
    header: { Authorization: `Bearer ${auth.token || ''}` },
    success: ({ statusCode, data: rawResponse }: UniNamespace.RequestSuccessCallbackResult) => {
      const response = rawResponse as ApiEnvelope<T>
      if (statusCode === 200 && response.code === 200) return resolve(response.data)
      if (response.code === 401) {
        auth.clearToken()
        uni.navigateTo({ url: '/pages/login/index' })
      }
      const error = new Error(response?.msg || '请求失败')
      uni.showToast({ title: error.message, icon: 'none' })
      reject(error)
    },
    fail: (cause: UniNamespace.GeneralCallbackResult) => {
      const detail = cause?.errMsg || ''
      console.error('[market request failed]', url, detail, cause)
      const message = /domain list/i.test(detail)
        ? '请求域名未配置，请将 api.baozenan.online 加入小程序 request 合法域名'
        : detail || '网络连接失败，请检查网络和服务地址'
      const error = new Error(message)
      uni.showToast({ title: message, icon: 'none', duration: 3500 })
      reject(error)
    }
  }))
}

