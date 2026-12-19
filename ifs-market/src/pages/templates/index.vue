<template>
  <view class="templates-page">
    <view class="gallery-heading">
      <view>
        <text class="eyebrow">拼豆灵感模板</text>
        <text class="gallery-title">拼豆图</text>
        <text class="gallery-subtitle">选个喜欢的图案，开始制作图纸</text>
      </view>
      <button class="share-button" open-type="share">分享</button>
    </view>
    <scroll-view scroll-x class="template-filters" :show-scrollbar="false">
      <button v-for="category in templateCategories" :key="category" class="filter-chip" :class="{ chosen: selectedCategory === category }" @click="selectedCategory = category">{{ category }}</button>
    </scroll-view>
    <view class="template-grid">
      <button v-for="item in visibleTemplates" :key="item.id" class="template-card" @click="openTemplate(item)">
        <view class="template-art" :style="{ gridTemplateColumns: `repeat(${item.width}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${item.height}, minmax(0, 1fr))` }">
          <view v-for="(pixel, index) in item.cells" :key="index" class="template-pixel" :class="{ bead: pixel }" :style="{ backgroundColor: pixel ? templateColors[pixel] : 'transparent', backgroundSize: (100 / templateScale) + '% ' + (100 / templateScale) + '%' }" />
        </view>
        <view class="template-caption"><text>{{ item.name }}</text><text class="template-size">{{ item.width * templateScale }} × {{ item.height * templateScale }} 格</text></view>
      </button>
    </view>
    <text class="gallery-footnote">模板会在本机生成图纸，可继续编辑并下载。</text>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { patternTemplates, templateCategories, templateColors, templateScale, type PatternTemplate } from '@/utils/templates'
import { pendingTemplateId } from '@/stores/studio'
import { recordShareIntent } from '@/utils/share'

const selectedCategory = ref('全部')
const visibleTemplates = computed(() => selectedCategory.value === '全部'
  ? patternTemplates
  : patternTemplates.filter(item => item.category === selectedCategory.value))

function openTemplate(item: PatternTemplate) {
  pendingTemplateId.value = item.id
  uni.switchTab({ url: '/pages/studio/index' })
}

onShareAppMessage(() => {
  void recordShareIntent('templates')
  return { title: '来看看这些拼豆图案模板', path: '/pages/templates/index' }
})
</script>

<style scoped>
.templates-page { max-width: 720px; min-height: 100vh; margin: auto; padding: 22px 18px 24px; box-sizing: border-box; }
.gallery-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 7px 0 18px; }
.gallery-heading > view { display: flex; min-width: 0; flex-direction: column; }
.eyebrow { color: #947b67; font-size: 12px; font-weight: 650; }
.gallery-title { margin-top: 3px; font-size: 34px; font-weight: 850; line-height: 1.12; }
.gallery-subtitle { margin-top: 7px; color: #796e7c; font-size: 14px; }
.share-button { flex: none; width: auto; margin: 0; padding: 8px 17px; color: #7651b3; background: white; border-radius: 12px; box-shadow: 0 5px 16px rgba(45, 34, 58, .08); font-size: 13px; }
.template-filters { width: 100%; white-space: nowrap; margin-bottom: 14px; }
.filter-chip { display: inline-block; width: auto; margin: 0 7px 0 0; padding: 7px 15px; color: #624d3f; background: #fff; border-radius: 22px; font-size: 13px; line-height: 1.4; }
.filter-chip.chosen { color: white; background: #211f20; font-weight: 700; }
.template-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
@media (min-width: 600px) {
  .template-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.template-card { width: auto; min-width: 0; margin: 0; padding: 0; overflow: hidden; color: #29213c; background: white; border-radius: 15px; box-shadow: 0 4px 15px rgba(45, 34, 58, .06); }
.template-art { display: grid; width: 100%; aspect-ratio: 1; padding: 3%; box-sizing: border-box; background: white; }
.template-pixel { min-width: 0; min-height: 0; }
.template-pixel.bead { background-image: linear-gradient(to right, rgba(32, 33, 39, .17) 1px, transparent 1px), linear-gradient(to bottom, rgba(32, 33, 39, .17) 1px, transparent 1px); }
.template-caption { display: flex; justify-content: space-between; align-items: center; gap: 5px; padding: 9px 10px 10px; border-top: 1px solid #f4f1f2; font-size: 13px; text-align: left; }
.template-size { color: #a0979e; font-size: 10px; }
.gallery-footnote { display: block; margin: 15px 0; color: #8d8290; font-size: 12px; text-align: center; }
</style>
