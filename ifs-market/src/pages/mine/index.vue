<template>
  <view class="mine-page">
    <view class="page-heading">我的</view>
    <view class="profile-card"><view class="profile-avatar">豆</view><view><text class="profile-name">拼豆工坊</text><text class="hint">无需注册 · 本机使用</text></view></view>
    <view class="card mine-card">
      <view class="mine-row"><text>本次生成</text><text class="mine-value">{{ studioState.result ? '1 张图纸' : '暂无' }}</text></view>
      <view class="mine-row"><text>图片处理</text><text class="mine-value">仅在当前设备</text></view>
      <view class="mine-row"><text>图纸保存</text><text class="mine-value">可下载到相册</text></view>
    </view>
    <text class="mine-footnote">当前图纸在本次使用期间保留。离开后请先下载保存。</text>
  </view>
</template>

<script setup lang="ts">
import { studioState } from '@/stores/studio'
</script>

<style scoped>
.mine-page { max-width: 720px; min-height: 100vh; margin: auto; padding: 25px 20px 24px; box-sizing: border-box; }
.page-heading { min-height: 38px; font-size: 21px; font-weight: 800; }
.profile-card { display: flex; align-items: center; gap: 13px; margin: 20px 0 14px; padding: 20px; background: white; border-radius: 17px; }
.profile-avatar { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; color: white; background: #8056ba; font-size: 24px; font-weight: 800; }
.profile-name { display: block; margin-bottom: 4px; font-size: 15px; font-weight: 700; }
.hint { display: block; color: #796e7c; font-size: 12px; }
.card { padding: 5px 18px; background: white; border: 1px solid #e9e2d8; border-radius: 18px; }
.mine-row { display: flex; justify-content: space-between; gap: 15px; padding: 15px 0; border-bottom: 1px solid #f0edf1; font-size: 14px; }
.mine-row:last-child { border-bottom: 0; }
.mine-value { color: #786b7e; }
.mine-footnote { display: block; margin: 15px 4px; color: #877b8c; font-size: 12px; line-height: 1.6; }
</style>
