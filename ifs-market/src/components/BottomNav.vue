<template>
  <wd-tabbar
    v-model="selected"
    fixed
    safe-area-inset-bottom
    placeholder
    active-color="#246bdb"
    inactive-color="#8b9bad"
    :z-index="50"
    @change="open"
  >
    <wd-tabbar-item v-for="item in items" :key="item.key" :name="item.key" :title="item.label" :icon="item.icon" />
  </wd-tabbar>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({ active: { type: String, required: true } })
const selected = ref(props.active)
const items = [
  { key: 'hall', label: '大厅', icon: 'home' },
  { key: 'my-listings', label: '我的发布', icon: 'layers' },
  { key: 'publish', label: '发布', icon: 'add' },
  { key: 'contact-requests', label: '联系记录', icon: 'chat' },
  { key: 'mine', label: '我的', icon: 'user' }
]

function open({ value }) {
  if (value && value !== props.active) uni.reLaunch({ url: `/pages/${value}/index` })
}
</script>
