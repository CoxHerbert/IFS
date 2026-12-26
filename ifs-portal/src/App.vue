<template>
  <a-config-provider
    :locale="zhCN"
    :theme="{
      token: {
        colorPrimary: '#246bdb',
        borderRadius: 8,
        fontFamily: 'system-ui, sans-serif',
      },
    }"
    ><SiteNav v-if="!isLogin" />
    <main :class="['page', { 'auth-layout': isLogin, 'sky-layout': isSky }]"><router-view /></main
  ></a-config-provider>
</template>
<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import zhCN from "ant-design-vue/es/locale/zh_CN";
import SiteNav from "@/components/SiteNav.vue";
import { useAuthStore } from "@/stores/auth";
const auth = useAuthStore(); void auth;
const route = useRoute(),
  isLogin = computed(() => route.path === "/pages/login/index"),
  isSky = computed(() => route.path === '/sky' || route.path.startsWith('/sky/'));
</script>

