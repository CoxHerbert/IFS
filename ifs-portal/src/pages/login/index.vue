<template>
  <div>
    <section class="auth-page">
      <a-card class="auth-card"
        ><h1>{{ register ? "创建账号" : "欢迎回来" }}</h1>
        <p class="muted">
          {{
            register
              ? "加入海运供需，发布或查找货盘"
              : "登录以联系业务员、管理发布"
          }}
        </p>
        <a-form layout="vertical" :model="form" @finish="submit"
          ><a-form-item label="手机号"
            ><a-input
              v-model:value="form.login"
              type="tel"
              inputmode="tel"
              :maxlength="11"
              autocomplete="tel"
              placeholder="请输入11位手机号"
              size="large"
              @input="validatePhone()"
              @blur="validatePhone(true)" />
            <div v-if="phoneError" class="field-error">{{ phoneError }}</div></a-form-item
          ><a-form-item label="密码"
            ><a-input-password
              v-model:value="form.password"
              :maxlength="72"
              :autocomplete="register ? 'new-password' : 'current-password'"
              placeholder="8-72位密码"
              size="large"
              @input="validatePassword()"
              @blur="validatePassword(true)" />
            <div v-if="passwordError" class="field-error">{{ passwordError }}</div></a-form-item
          ><a-form-item v-if="register" label="确认密码"
            ><a-input-password
              v-model:value="form.confirmPassword"
              :maxlength="72"
              autocomplete="new-password"
              placeholder="再次输入密码"
              size="large" /></a-form-item
          ><a-form-item label="验证码"
            ><div class="captcha-row">
              <a-input
                v-model:value="form.captchaCode"
                :maxlength="8"
                placeholder="输入验证码"
                size="large"
              /><button
                type="button"
                class="captcha-button"
                aria-label="刷新验证码"
                @click="loadCaptcha"
              >
                <img v-if="captcha.img" :src="captcha.img" alt="验证码" /><span
                  v-else
                  >刷新验证码</span
                >
              </button>
            </div>
            <div class="captcha-hint">看不清？点图片刷新</div></a-form-item
          ><a-alert
            v-if="error"
            type="error"
            show-icon
            :message="error"
            class="form-alert"
          /><a-button
            type="primary"
            html-type="submit"
            block
            size="large"
            :loading="busy"
            >{{ register ? "注册账号" : "登录" }}</a-button
          ></a-form
        ><a-button type="link" block class="mode-switch" @click="toggleMode">{{
          register ? "已有账号？登录" : "还没有账号？立即注册"
        }}</a-button></a-card
      ><a-button type="link" @click="home">返回大厅</a-button>
      <p class="disclaimer">信息撮合服务 · 不参与订舱和收款</p>
    </section>
  </div>
</template>
<script setup lang="ts">

import { message } from "ant-design-vue";
import router from "@/router/index";
import { useAuthStore } from "@/stores/auth";

import { ref, reactive, onMounted } from "vue";
import { request } from "@/utils/api";

const register = ref(false);
const auth = useAuthStore();
const busy = ref(false);
const error = ref("");
const phoneError = ref("");
const passwordError = ref("");
const captcha = reactive({ id: "", img: "" });
const form = reactive({
  login: "",
  password: "",
  confirmPassword: "",
  captchaCode: "",
});
const phonePattern = /^1[3-9]\d{9}$/;
function validatePhone(showEmpty = false) {
  const phone = form.login.trim();
  phoneError.value = !phone ? (showEmpty ? "手机号格式不正确" : "") : (phonePattern.test(phone) ? "" : "手机号格式不正确");
  return Boolean(phone) && !phoneError.value;
}
function validatePassword(showEmpty = false) {
  const password = form.password;
  passwordError.value = !password
    ? (showEmpty ? "密码格式不正确（8-72位）" : "")
    : (password.length < 8 || password.length > 72 ? "密码格式不正确（8-72位）" : "");
  return Boolean(password) && !passwordError.value;
}
async function loadCaptcha() {
  try {
    const result = await request<{uuid:string;img:string}>("/auth/captcha");
    captcha.id = result.uuid;
    captcha.img = result.img;
    form.captchaCode = "";
  } catch (e) {
    error.value = (e as Error).message || "验证码加载失败，请重试";
  }
}

function toggleMode() {
  register.value = !register.value;
  error.value = "";
  form.password = "";
  form.confirmPassword = "";
  phoneError.value = "";
  passwordError.value = "";
  loadCaptcha();
}
function home() {
  router.replace("/pages/hall/index");
}
async function submit() {
  if (busy.value) return;
  error.value = "";
  const phone = form.login.trim();
  const validPhone = validatePhone(true);
  const validPassword = validatePassword(true);
  if (!validPhone || !validPassword) return;
  if (register.value && form.password !== form.confirmPassword) {
    error.value = "两次输入的密码不一致";
    return;
  }
  if (!form.captchaCode.trim()) {
    error.value = "请输入验证码";
    return;
  }
  busy.value = true;
  try {
    const result = await request<{token:string}>(
      `/auth/${register.value ? "register" : "login"}`,
      "POST",
      {
        login: phone,
        password: form.password,
        captchaId: captcha.id,
        captchaCode: form.captchaCode.trim(),
      },
    );
    auth.setToken(result.token);
    const redirect = router.currentRoute.value.query.redirect;
    const destination = typeof redirect === "string" && redirect.startsWith("/")
      ? redirect
      : register.value ? "/pages/mine/index" : "/pages/hall/index";
    await router.replace(destination);
  } catch (e) {
    error.value = (e as Error).message || "操作失败，请稍后重试";
    await loadCaptcha();
  } finally {
    busy.value = false;
  }
}
onMounted(loadCaptcha);

</script>

<style scoped>
.field-error {
  margin-top: 4px;
  color: #d9534f;
  font-size: 12px;
  line-height: 20px;
}
</style>

