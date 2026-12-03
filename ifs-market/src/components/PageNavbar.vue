<template>
  <wd-navbar :title="brand ? undefined : title" :left-arrow="back" fixed placeholder safe-area-inset-top @click-left="goBack">
    <template v-if="brand" #title>
      <view class="brand">
        <image class="brand-icon" src="/static/ifs-mark.svg" mode="aspectFit" />
        <view class="brand-copy"><text class="brand-ifs">IFS</text><text class="brand-name">海运供需 <text class="brand-slogan">连接航线与商机</text></text></view>
      </view>
    </template>
  </wd-navbar>
</template>

<script setup>
const props = defineProps({ title: { type: String, default: '' }, back: { type: Boolean, default: false }, brand: { type: Boolean, default: false }, fallback: { type: String, default: '/pages/hall/index' } })
function goBack() {
  if (!props.back) return
  uni.navigateBack({ delta: 1, fail: () => uni.reLaunch({ url: props.fallback }) })
}
</script>

<style scoped>
.brand{display:flex;align-items:center;justify-content:center;gap:14rpx}.brand-icon{width:62rpx;height:62rpx;flex:none}.brand-copy{display:flex;align-items:baseline;gap:10rpx}.brand-ifs{font-size:23rpx;font-weight:800;letter-spacing:2rpx;color:#183f6d}.brand-name{font-size:25rpx;font-weight:700;color:#243b56}.brand-slogan{font-size:17rpx;font-weight:400;color:#91a0b3;margin-left:5rpx}
</style>
