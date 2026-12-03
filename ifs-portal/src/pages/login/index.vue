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
          ><a-form-item label="账号"
            ><a-input
              v-model:value="form.login"
              :maxlength="60"
              autocomplete="username"
              placeholder="手机号或账号"
              size="large" /></a-form-item
          ><a-form-item label="密码"
            ><a-input-password
              v-model:value="form.password"
              :maxlength="72"
              :autocomplete="register ? 'new-password' : 'current-password'"
              placeholder="至少 8 位"
              size="large" /></a-form-item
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
import { storage } from "../../utils/storage";
import router from "../../router/index";

import { ref, reactive, onMounted } from "vue";
import { request } from "../../utils/api";

const register = ref(false);
const busy = ref(false);
const error = ref("");
const captcha = reactive({ id: "", img: "" });
const form = reactive({
  login: "",
  password: "",
  confirmPassword: "",
  captchaCode: "",
});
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
  loadCaptcha();
}
function home() {
  router.replace("/pages/hall/index");
}
async function submit() {
  if (busy.value) return;
  error.value = "";
  if (form.login.trim().length < 3 || form.password.length < 8) {
    error.value = "账号至少 3 位，密码至少 8 位";
    return;
  }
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
        login: form.login.trim(),
        password: form.password,
        captchaId: captcha.id,
        captchaCode: form.captchaCode.trim(),
      },
    );
    storage.set("market-token", result.token);
    router.replace(register.value ? "/pages/mine/index" : "/pages/hall/index");
  } catch (e) {
    error.value = (e as Error).message || "操作失败，请稍后重试";
    await loadCaptcha();
  } finally {
    busy.value = false;
  }
}
onMounted(loadCaptcha);

</script>
