<template>
  <view class="templates-page">
    <FloatingShare />
    <view class="gallery-guide"><text class="guide-mark">›</text><text>点击图案，查看效果图与图纸</text></view>
    <scroll-view scroll-x class="template-filters" :show-scrollbar="false">
      <button v-for="category in templateCategories" :key="category" class="filter-chip" :class="{ chosen: selectedCategory === category }" @click="selectedCategory = category">{{ category }}</button>
    </scroll-view>
    <view class="template-grid">
      <button v-for="item in visibleTemplates" :key="item.id" class="template-card" @click="openTemplate(item)">
        <view class="template-art" :style="{ gridTemplateColumns: `repeat(${item.width}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${item.height}, minmax(0, 1fr))` }">
          <image v-if="item.sourceImage" class="template-illustration" :src="item.sourceImage" mode="aspectFit" />
          <view v-else v-for="(pixel, index) in item.cells" :key="index" class="template-pixel" :class="{ bead: pixel }" :style="{ backgroundColor: pixel ? templateColors[pixel] : 'transparent', backgroundSize: (100 / templateScale) + '% ' + (100 / templateScale) + '%' }" />
        </view>
        <view class="template-caption"><text>{{ item.name }}</text><text class="template-size">{{ item.width * templateScale }} × {{ item.height * templateScale }} 格</text></view>
      </button>
    </view>
    <view v-if="!visibleTemplates.length" class="empty-state">该分类下暂无图案，看看其他分类吧。</view>
    <text class="gallery-footnote">模板会在本机生成图纸，可继续编辑并下载。</text>
  </view>
</template>

<script setup lang="ts">
import FloatingShare from '@/components/FloatingShare.vue'
import { computed, ref } from 'vue'
import { onShareAppMessage } from '@dcloudio/uni-app'
import { patternTemplates, templateCategories, templateColors, templateScale, type PatternTemplate } from '@/utils/templates'
import { pendingTemplateId } from '@/stores/studio'
import { recordShareIntent } from '@/utils/share'

const selectedCategory = ref('全部')
const visibleTemplates = computed(() => {
  return patternTemplates.filter(item => selectedCategory.value === '全部' || item.category === selectedCategory.value)
})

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
.gallery-heading { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin: 0 0 10px; }
.gallery-actions { display: flex; flex: none; align-items: center; gap: 7px; }
.eyebrow { color: #7f7f7f; font-size: 12px; font-weight: 650; }
.gallery-title { margin-top: 3px; font-size: 34px; font-weight: 850; line-height: 1.12; }
.gallery-subtitle { margin-top: 7px; color: #717171; font-size: 14px; }
.share-button { flex: none; width: auto; margin: 0; padding: 8px 17px; color: #111111; background: white; border-radius: 12px; box-shadow: 0 5px 16px rgba(38, 38, 38, .08); font-size: 13px; }
.gallery-guide { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; padding: 10px 12px; color: #111111; background: #efefef; border-radius: 10px; font-size: 13px; }
.guide-mark { display: grid; flex: none; place-items: center; width: 20px; height: 20px; color: white; background: #111111; border-radius: 50%; font-weight: 700; }
.template-filters { width: 100%; white-space: nowrap; margin-bottom: 14px; }
.filter-chip { display: inline-block; width: auto; margin: 0 7px 0 0; padding: 7px 15px; color: #505050; background: #ffffff; border-radius: 22px; font-size: 13px; line-height: 1.4; }
.filter-chip.chosen { color: white; background: #111111; font-weight: 700; }
.template-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
.template-card { width: auto; min-width: 0; margin: 0; padding: 0; overflow: hidden; color: #252525; background: white; border-radius: 15px; box-shadow: 0 4px 15px rgba(38, 38, 38, .06); }
.template-card:active { transform: scale(.985); }
.template-art { display: grid; width: 100%; aspect-ratio: 1; padding: 7%; box-sizing: border-box; background: linear-gradient(145deg, #fdfdfd, #f5f5f5); }
.template-illustration { width: 100%; height: 100%; grid-column: 1 / -1; grid-row: 1 / -1; image-rendering: pixelated; }
.template-pixel { min-width: 0; min-height: 0; }
.template-pixel.bead { background-image: linear-gradient(to right, rgba(33, 33, 33, .08) 1px, transparent 1px), linear-gradient(to bottom, rgba(33, 33, 33, .08) 1px, transparent 1px); }
.template-caption { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 9px 10px 10px; border-top: 1px solid #f2f2f2; font-size: 13px; font-weight: 600; text-align: left; }
.template-size { color: #7a7a7a; font-size: 12px; font-weight: 400; }
.empty-state { margin: 22px 0; padding: 24px 14px; color: #656565; background: white; border-radius: 12px; font-size: 14px; text-align: center; }
.gallery-footnote { display: block; margin: 15px 0; color: #6d6d6d; font-size: 13px; text-align: center; }
.share-button { color: #7651b3; }
.gallery-guide { color: #5d398f; background: #f3edf9; }
.guide-mark { background: #7954b7; }
.filter-chip.chosen { background: #7954b7; }
.template-art { background: linear-gradient(145deg, #fffdfb, #f8f3fb); }
</style>
