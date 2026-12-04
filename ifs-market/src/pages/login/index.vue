<template>
  <view class="auth-page">
    <view class="auth-card">
      <view class="title">{{ register ? '创建账号' : '欢迎回来' }}</view>
      <view class="subtitle">{{ register ? '加入海运供需，发布或查找货盘' : '登录以联系业务员、管理发布' }}</view>

      <view class="field-label">账号</view>
      <view class="field-box">
        <wd-icon name="user" size="20px" color="#8b9bb0" />
        <input v-model="form.login" class="field-input" maxlength="60" placeholder="手机号或账号"
          placeholder-class="placeholder" autocomplete="username" />
      </view>

      <view class="field-label">密码</view>
      <view class="field-box">
        <wd-icon name="lock-on" size="20px" color="#8b9bb0" />
        <input v-model="form.password" class="field-input" password maxlength="72" placeholder="至少 8 位"
          placeholder-class="placeholder" autocomplete="current-password" @confirm="submit" />
      </view>

      <template v-if="register">
        <view class="field-label">确认密码</view>
        <view class="field-box"><wd-icon name="lock-on" size="20px" color="#8b9bb0" /><input
            v-model="form.confirmPassword" class="field-input" password maxlength="72" placeholder="再次输入密码"
            placeholder-class="placeholder" autocomplete="new-password" /></view>
      </template>
      <view class="field-label">验证码</view>
      <view class="captcha-row">
        <view class="field-box captcha-input"><wd-icon name="shield-check" size="20px" color="#8b9bb0" /><input
            v-model="form.captchaCode" class="field-input" maxlength="8" placeholder="输入验证码"
            placeholder-class="placeholder" /></view>
        <image v-if="captcha.img" class="captcha-image" :src="captcha.img" mode="aspectFit" @click="loadCaptcha" />
        <view v-else class="captcha-image captcha-placeholder" @click="loadCaptcha">刷新验证码</view>
      </view>
      <view class="captcha-hint" @click="loadCaptcha">看不清？点图片刷新</view>
      <view v-if="error" class="error"><wd-icon name="warn-bold" /> {{ error }}</view>
      <wd-button block size="large" :loading="busy" custom-class="auth-submit" @click="submit">{{ register ? '注册账号' :
        '登录'
        }}</wd-button>
      <!-- #ifdef MP-WEIXIN -->
      <wd-button block plain :loading="wechatBusy" custom-class="wechat-submit" @click="wechatLogin">微信自动登录</wd-button>
      <!-- #endif -->
      <view class="switch" @click="toggleMode">{{ register ? '已有账号？登录' : '还没有账号？立即注册' }}</view>
    </view>

    <view class="back-link" @click="home"><wd-icon name="arrow-left" /> 返回大厅</view>
    <view class="disclaimer"><wd-icon name="shield-check" /> 信息撮合服务 · 不参与订舱和收款</view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { marketApi } from '@/api/index'
import pinia from '@/stores/index'
import { useAuthStore } from '@/stores/auth'
import type { CaptchaResult, LoginPayload } from '@/types/market'

const auth = useAuthStore(pinia)
const register = ref(false)
const busy = ref(false), wechatBusy = ref(false)
const error = ref('')
const captcha = reactive<{id:string;img:string}>({ id: '', img: '' })
const form = reactive<{login:string;password:string;confirmPassword:string;captchaCode:string}>({ login: '', password: '', confirmPassword: '', captchaCode: '' })
async function loadCaptcha() {
  try { const result:CaptchaResult = await marketApi.captcha(); captcha.id = result.uuid; captcha.img = result.img; form.captchaCode = '' }
  catch (e:unknown) { error.value = e instanceof Error ? e.message : '验证码加载失败，请重试' }
}

async function wechatLogin() {
  if (wechatBusy.value) return
  wechatBusy.value = true
  error.value = ''
  try {
    const loginResult = await new Promise<{code:string}>((resolve, reject) => uni.login({ provider: 'weixin', success: result => resolve({code:result.code||''}), fail: reject }))
    if (!loginResult.code) throw new Error('未获取到微信登录凭证')
    const result = await marketApi.wechatLogin(loginResult.code)
    auth.setToken(result.token)
    const redirect = auth.consumeRedirectPath()
    uni.reLaunch({ url: redirect })
  } catch (e:unknown) {
    error.value = e instanceof Error ? e.message : '微信登录失败，请使用账号密码登录'
  } finally {
    wechatBusy.value = false
  }
}

// #ifdef MP-WEIXIN
onMounted(() => { loadCaptcha(); wechatLogin() })
// #endif
// #ifndef MP-WEIXIN
onMounted(loadCaptcha)
// #endif

function toggleMode() {
  register.value = !register.value
  error.value = ''
  form.password = ''
  form.confirmPassword = ''
  loadCaptcha()
}
function home() {
  uni.reLaunch({ url: '/pages/hall/index' })
}
async function submit():Promise<void> {
  if (busy.value) return
  error.value = ''
  if (form.login.trim().length < 3 || form.password.length < 8) {
    error.value = '账号至少 3 位，密码至少 8 位'
    return
  }
  if (register.value && form.password !== form.confirmPassword) { error.value = '两次输入的密码不一致'; return }
  if (!form.captchaCode.trim()) { error.value = '请输入验证码'; return }
  busy.value = true
  try {
    const payload:LoginPayload = {
      login: form.login.trim(),
      password: form.password,
      captchaId: captcha.id,
      captchaCode: form.captchaCode.trim()
    }
    const result = register.value ? await marketApi.register(payload) : await marketApi.login(payload)
    auth.setToken(result.token)
    const redirect = register.value ? '/pages/mine/index' : auth.consumeRedirectPath()
    if (register.value) auth.setRedirectPath('')
    uni.reLaunch({ url: redirect })
  } catch (e:unknown) {
    error.value = e instanceof Error ? e.message : '操作失败，请稍后重试'
    await loadCaptcha()
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.auth-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 28rpx 38rpx 50rpx;
  background: linear-gradient(155deg, #edf4ff 0, #f6f8fc 42%, #f5f7fb 100%);
}

.auth-card {
  padding: 42rpx 34rpx 32rpx;
  border: 1px solid #ffffff;
  border-radius: 32rpx;
  background: #fff;
  box-shadow: 0 22rpx 70rpx #173b6810;
}

.title {
  color: #172c45;
  font-size: 42rpx;
  font-weight: 750;
  margin: 0 0 12rpx;
}

.subtitle {
  color: #91a0b3;
  font-size: 24rpx;
  margin-bottom: 38rpx;
}

.field-label {
  color: #60748b;
  font-size: 24rpx;
  font-weight: 600;
  margin: 24rpx 0 12rpx;
}

.field-box {
  display: flex;
  align-items: center;
  gap: 18rpx;
  min-height: 100rpx;
  box-sizing: border-box;
  padding: 0 24rpx;
  border: 1px solid #e8edf4;
  border-radius: 18rpx;
  background: #f8fafd;
}

.field-box:focus-within {
  border-color: #8db7f2;
  background: #fff;
  box-shadow: 0 0 0 5rpx #246bdb0d;
}

.captcha-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.captcha-input {
  flex: 1;
  min-width: 0;
}

.captcha-image,
.captcha-placeholder {
  width: 210rpx;
  height: 98rpx;
  border-radius: 16rpx;
  border: 1px solid #e8edf4;
  background: #f8fafd;
}

.captcha-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6e829a;
  font-size: 23rpx;
}

.captcha-hint {
  text-align: right;
  color: #95a3b3;
  font-size: 21rpx;
  margin-top: 10rpx;
}

.field-input {
  flex: 1;
  min-width: 0;
  height: 98rpx;
  color: #213751;
  font-size: 28rpx;
  background: transparent;
}

.placeholder {
  color: #a8b4c3;
}

.error {
  display: flex;
  gap: 8rpx;
  align-items: center;
  color: #d9534f;
  font-size: 24rpx;
  margin-top: 18rpx;
}

.auth-submit {
  margin-top: 36rpx;
  border-radius: 18rpx;
}

.wechat-submit {
  margin-top: 18rpx;
  border-radius: 18rpx;
}

.switch {
  text-align: center;
  color: #2869ca;
  font-size: 25rpx;
  padding: 28rpx 0 4rpx;
}

.back-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  color: #72859b;
  font-size: 25rpx;
  margin: 34rpx auto;
  padding: 12rpx;
}

.disclaimer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  color: #a0adbb;
  font-size: 21rpx;
  margin-top: 42rpx;
}
</style>

