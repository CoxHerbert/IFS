import { request } from './http'

export function recordShareIntent(page: string) {
  // #ifdef MP-WEIXIN
  void (async () => {
    const tokenKey = 'bead-market-token'
    let token = uni.getStorageSync(tokenKey) as string
    if (!token) {
      const code = await new Promise<string>((resolve, reject) => uni.login({ provider: 'weixin', success: result => resolve(result.code), fail: reject }))
      if (!code) return
      const result = await request<{ token: string }>('/market/auth/wechat', { method: 'POST', data: { code } })
      if (!result.token) return
      token = result.token
      uni.setStorageSync(tokenKey, token)
    }
    await request('/market/shares', { method: 'POST', data: { page }, headers: { Authorization: 'Bearer ' + token } })
  })().catch(() => { /* Share telemetry must not interrupt the native share flow. */ })
  // #endif
}
