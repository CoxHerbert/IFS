<template>
  <view class="mine-page">
    <FloatingShare />
    <view class="profile-card"><view class="profile-avatar">豆</view><view><text class="profile-name">拼豆工坊</text><text class="hint">无需注册 · 本机使用</text></view></view>
    <view class="card mine-card">
      <view class="mine-row"><text>本次生成</text><text class="mine-value">{{ studioState.result ? '1 张图纸' : '暂无' }}</text></view>
      <view class="mine-row"><text>图纸生成</text><text class="mine-value">在当前设备完成</text></view>
      <view class="mine-row"><text>图纸保存</text><text class="mine-value">可下载到相册</text></view>
    </view>
    <text class="mine-footnote">当前图纸在本次使用期间保留。离开后请先下载保存。</text>
  </view>
</template>

<script setup lang="ts">
import { onShareAppMessage } from '@dcloudio/uni-app'
import { recordShareIntent } from '@/utils/share'
onShareAppMessage(() => {
  void recordShareIntent('mine')
  return { title: '来拼豆工坊，制作你的拼豆图纸', path: '/pages/studio/index' }
})
import FloatingShare from '@/components/FloatingShare.vue'
import { studioState } from '@/stores/studio'
</script>

<style scoped>
.mine-page { max-width: 720px; min-height: 100vh; margin: auto; padding: 25px 20px 24px; box-sizing: border-box; }
.profile-card { display: flex; align-items: center; gap: 13px; margin: 12px 0 14px; padding: 20px; background: white; border-radius: 17px; }
.profile-avatar { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; color: white; background: #111111; font-size: 24px; font-weight: 800; }
.profile-name { display: block; margin-bottom: 4px; font-size: 15px; font-weight: 700; }
.hint { display: block; color: #717171; font-size: 12px; }
.card { padding: 5px 18px; background: white; border: 1px solid #e3e3e3; border-radius: 18px; }
.mine-row { display: flex; justify-content: space-between; gap: 15px; padding: 15px 0; border-bottom: 1px solid #eeeeee; font-size: 14px; }
.mine-row:last-child { border-bottom: 0; }
.mine-value { color: #6f6f6f; }
.mine-footnote { display: block; margin: 15px 4px; color: #7f7f7f; font-size: 12px; line-height: 1.6; }
.profile-avatar { background: #8056ba; }
</style>
