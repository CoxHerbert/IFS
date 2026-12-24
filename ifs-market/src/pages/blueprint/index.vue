<template>
  <view class="blueprint-page">
    <FloatingShare />
    <view v-if="result && preview" class="blueprint-content">
      <view class="page-heading">
        <view class="heading-copy">
          <text class="subtitle">{{ result.columns }} × {{ result.rows }} 格　·　{{ result.total }} 颗</text>
        </view>
      </view>

      <view class="chart-card" @click="zoomChart">
        <image class="chart-image" :src="preview" mode="aspectFit" />
        <text class="zoom-tip">点按图纸可放大</text>
      </view>

      <button class="save-button" :disabled="saving" @click="saveChart">{{ saving ? '正在保存…' : '保存图纸到相册' }}</button>
      <button class="edit-button" @click="goBack">返回继续编辑</button>

      <view class="materials-card">
        <view class="materials-heading">
          <text class="materials-title">用色清单</text>
          <text class="color-total">{{ usedColors.length }} 种颜色</text>
        </view>
        <view class="summary-row">
          <text>图纸尺寸</text><text>{{ result.columns }} × {{ result.rows }} 格</text>
          <text>拼豆总数</text><text>{{ result.total }} 颗</text>
        </view>
        <view class="color-list">
          <view v-for="color in usedColors" :key="color.code" class="color-item">
            <text class="swatch" :style="{ backgroundColor: color.hex, color: color.ink }"></text>
            <text class="color-name">{{ color.name }}</text>
            <text class="color-count">{{ color.count }} 颗</text>
          </view>
        </view>
      </view>

      <text class="privacy-note">图纸在当前设备生成</text>
    </view>
    <view v-else class="empty-state">
      <text class="empty-title">还没有可查看的图纸</text>
      <text class="empty-copy">先生成一张拼豆图，再从制作页打开图纸预览。</text>
      <button class="save-button" @click="goBack">返回制作</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import FloatingShare from '@/components/FloatingShare.vue'
import { computed, ref } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { preview, result } from '@/stores/studio'
import { recordShareIntent } from '@/utils/share'

const saving = ref(false)
const usedColors = computed(() => result.value?.colors.filter(color => color.count > 0) ?? [])

function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack({ delta: 1, fail: () => uni.switchTab({ url: '/pages/studio/index' }) })
    return
  }
  uni.switchTab({ url: '/pages/studio/index' })
}

function zoomChart() {
  if (preview.value) uni.previewImage({ urls: [preview.value], current: preview.value })
}

function saveChart() {
  if (saving.value) return
  if (!preview.value) {
    uni.showToast({ title: '图纸还在生成，请稍后再试', icon: 'none' })
    return
  }
  // #ifdef H5
  const link = document.createElement('a')
  link.href = preview.value
  link.download = '拼豆图纸.png'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // #endif
  // #ifdef MP-WEIXIN
  saving.value = true
  const askForPermission = () => uni.showModal({
    title: '需要相册权限',
    content: '允许拼豆工坊保存图片到相册后，即可下载图纸。',
    confirmText: '去设置',
    success: ({ confirm }) => {
      if (confirm) uni.openSetting({ fail: () => uni.showToast({ title: '无法打开设置', icon: 'none' }) })
    },
    complete: () => { saving.value = false },
  })
  const save = () => uni.saveImageToPhotosAlbum({
    filePath: preview.value,
    success: () => uni.showToast({ title: '已保存到相册' }),
    fail: askForPermission,
    complete: () => { saving.value = false },
  })
  uni.getSetting({
    success: ({ authSetting }) => {
      if (authSetting['scope.writePhotosAlbum'] === false) askForPermission()
      else uni.authorize({ scope: 'scope.writePhotosAlbum', success: save, fail: askForPermission })
    },
    fail: save,
  })
  // #endif
}

onShareAppMessage(() => {
  void recordShareIntent('blueprint')
  return { title: '来看看拼豆图制作效果', path: '/pages/studio/index' }
})
</script>

<style scoped>
.blueprint-page { min-height: 100vh; box-sizing: border-box; padding: 18px 17px 28px; background: #f7f7f7; }
.blueprint-content { width: 100%; max-width: 720px; margin: 0 auto; }
.page-heading { display: flex; align-items: center; gap: 10px; margin: 4px 0 16px; }
.back-button, .share-button { flex: none; width: auto; margin: 0; padding: 8px 11px; color: #111111; background: #ebebeb; border-radius: 11px; font-size: 13px; }
.heading-copy { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
.eyebrow { color: #838383; font-size: 11px; }
.page-title { overflow: hidden; color: #292929; font-size: 20px; font-weight: 750; text-overflow: ellipsis; white-space: nowrap; }
.subtitle { color: #727272; font-size: 12px; }
.chart-card { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 62vh; min-height: 270px; max-height: 480px; overflow: hidden; background: linear-gradient(145deg, #ededed, #fbfbfb); border: 1px solid #e8e8e8; border-radius: 17px; }
.chart-image { display: block; width: 100%; height: 100%; padding: 8px; box-sizing: border-box; }
.zoom-tip { position: absolute; right: 10px; bottom: 9px; padding: 5px 8px; color: #5f5f5f; background: rgba(255, 255, 255,.9); border-radius: 8px; font-size: 11px; }
.materials-card { margin-top: 13px; padding: 15px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 15px; }
.materials-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.materials-title { color: #2c2c2c; font-size: 16px; font-weight: 750; }
.color-total { color: #111111; font-size: 12px; }
.summary-row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 14px; padding: 10px 11px; color: #747474; background: #f9f9f9; border-radius: 10px; font-size: 12px; }
.summary-row text:nth-child(even) { color: #3c3c3c; text-align: right; font-weight: 650; }
.color-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-top: 12px; }
.color-item { display: flex; min-width: 0; align-items: center; gap: 7px; padding: 7px; background: #fbfbfb; border: 1px solid #eeeeee; border-radius: 10px; }
.swatch { display: flex; flex: none; width: 30px; height: 30px; align-items: center; justify-content: center; border: 1px solid rgba(33, 33, 33,.08); border-radius: 8px; font-size: 10px; font-weight: 700; }
.color-name { overflow: hidden; flex: 1; color: #474747; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.color-count { flex: none; color: #7e7e7e; font-size: 10px; }
.save-button { width: 100%; margin: 15px 0 0; padding: 12px 16px; color: white; background: #111111; border-radius: 12px; font-size: 14px; font-weight: 700; }
.save-button[disabled] { opacity: .55; }
.edit-button { width: 100%; margin: 8px 0 0; padding: 10px; color: #111111; background: #ebebeb; border-radius: 12px; font-size: 13px; }
.privacy-note { display: block; margin-top: 12px; color: #909090; font-size: 11px; text-align: center; }
.empty-state { display: flex; min-height: 70vh; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
.empty-title { color: #343434; font-size: 18px; font-weight: 700; }
.empty-copy { max-width: 280px; color: #7a7a7a; font-size: 13px; line-height: 1.6; }
.blueprint-page { background: #faf7ee; }
.back-button, .share-button { color: #69489b; background: #f0e8f8; }
.chart-card { background: linear-gradient(145deg, #f4eafd, #fffafd); border-color: #eee5f5; }
.save-button { background: #7651b3; }
.edit-button { color: #6b4a9a; background: #f0e8f8; }
</style>
