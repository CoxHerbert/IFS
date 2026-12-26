<template>
  <header v-if="!isSky" class="site-header">
    <router-link to="/" class="brand"
      ><img class="brand-mark" src="/ifs-mark.svg" alt="IFS 海运供需" />
      ><span>海运供需<small>连接航线与商机</small></span></router-link
    ><a-menu mode="horizontal" :selected-keys="[route.path]" class="site-menu"
      ><a-menu-item v-for="item in items" :key="item.path"
        ><router-link :to="item.path"
          ><component :is="item.icon" /><span>{{
            item.label
          }}</span></router-link
        ></a-menu-item
      ></a-menu
    >
  </header>
</template>
<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import {
  HomeOutlined,
  HighlightOutlined,
  PlusCircleOutlined,
  ProfileOutlined,
  UserOutlined,
  MessageOutlined,
} from "@ant-design/icons-vue";
const route = useRoute(),
  isSky = computed(() => route.path === '/sky' || route.path.startsWith('/sky/')),
  items = [
    { path: "/pages/hall/index", label: "大厅", icon: HomeOutlined },
    { path: "/sky", label: "天空岛", icon: HighlightOutlined },
    { path: "/pages/publish/index", label: "发布", icon: PlusCircleOutlined },
    { path: "/pages/contact-requests/index", label: "联系记录", icon: MessageOutlined },
    {
      path: "/pages/my-listings/index",
      label: "我的发布",
      icon: ProfileOutlined,
    },
    { path: "/pages/mine/index", label: "我的", icon: UserOutlined },
  ];
</script>
