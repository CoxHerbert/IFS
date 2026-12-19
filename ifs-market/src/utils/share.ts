export function recordShareIntent(page: string) {
  // #ifdef MP-WEIXIN
  const apiBase = 'https://market.baozenan.online/admin-api'
  const tokenKey = 'bead-market-token'
  const send = (token: string) => uni.request({
    url: `${apiBase}/market/shares`, method: 'POST',
    header: { Authorization: `Bearer ${token}` },
    data: { page },
  })
  const token = uni.getStorageSync(tokenKey) as string
  if (token) {
    send(token)
    return
  }
  uni.login({
    provider: 'weixin',
    success: ({ code }) => {
      if (!code) return
      uni.request({
        url: `${apiBase}/market/auth/wechat`, method: 'POST', data: { code },
        success: response => {
          const body = response.data as { data?: { token?: string } }
          const nextToken = body?.data?.token
          if (nextToken) {
            uni.setStorageSync(tokenKey, nextToken)
            send(nextToken)
          }
        },
      })
    },
  })
  // #endif
}
