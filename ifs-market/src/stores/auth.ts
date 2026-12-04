import { defineStore } from 'pinia'

const TOKEN_KEY = 'market-token'
const REDIRECT_KEY = 'market-login-redirect'

export const useAuthStore = defineStore('market-auth', {
  state: () => ({
    token: uni.getStorageSync(TOKEN_KEY) || '',
    redirectPath: uni.getStorageSync(REDIRECT_KEY) || ''
  }),
  getters: {
    isLoggedIn: state => Boolean(state.token)
  },
  actions: {
    setToken(token: string) {
      this.token = token || ''
      if (this.token) uni.setStorageSync(TOKEN_KEY, this.token)
      else uni.removeStorageSync(TOKEN_KEY)
    },
    clearToken() {
      this.setToken('')
    },
    setRedirectPath(path: string) {
      this.redirectPath = path || ''
      if (this.redirectPath) uni.setStorageSync(REDIRECT_KEY, this.redirectPath)
      else uni.removeStorageSync(REDIRECT_KEY)
    },
    consumeRedirectPath(fallback = '/pages/hall/index'): string {
      const path = this.redirectPath || uni.getStorageSync(REDIRECT_KEY) || fallback
      this.redirectPath = ''
      uni.removeStorageSync(REDIRECT_KEY)
      return path
    }
  }
})
