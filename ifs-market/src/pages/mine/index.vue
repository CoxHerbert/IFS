<template>
  <view class="mine-page">
    <FloatingShare />
    <view class="profile-card"><view class="profile-avatar">豆</view><view><text class="profile-name">拼豆工坊</text><text class="hint">无需注册 · 本机使用</text></view></view>
    <view class="mine-heading"><text>我的作品</text><text>{{ works.length }}/30</text></view>
    <view v-if="works.length" class="works-list">
      <view v-for="work in works" :key="work.id" class="work-card">
        <view class="work-preview"><view v-for="(cell,index) in previewCells(work)" :key="index" :style="{backgroundColor: cell < 0 ? '#fff' : work.pattern.colors[cell]?.hex || '#fff'}" /></view>
        <view class="work-info"><text class="work-title">{{ work.title }}</text><text class="hint">{{ work.pattern.columns }} × {{ work.pattern.rows }} 格 · {{ work.pattern.total }} 颗</text><text class="hint">{{ formatDate(work.savedAt) }}</text></view>
        <view class="work-actions"><button @click="openWork(work)">继续编辑</button><button class="delete-work" @click="removeWork(work.id)">删除</button></view>
      </view>
    </view>
    <view v-else class="empty-works"><text class="empty-icon">▦</text><text>还没有保存的作品</text><text class="hint">生成图纸后点「保存作品」，就能在这里继续编辑</text><button @click="goCreate">去制作</button></view>
  </view>
</template>

<script setup lang="ts">
import { onShareAppMessage } from '@dcloudio/uni-app'
import { recordShareIntent } from '@/utils/share'
onShareAppMessage(() => {
  void recordShareIntent('mine')
  return { title: '来拼豆工坊，制作你的拼豆图纸', path: '/pages/index/index' }
})
import FloatingShare from '@/components/FloatingShare.vue'
import { activeTab, effectPreview, preview, result, selectedCells, sourceTemplateId, undoStack, redoStack } from '@/stores/studio'
import { deletePatternWork, readPatternWorks, type SavedPatternWork } from '@/utils/patternWorks'
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
const works = ref<SavedPatternWork[]>(readPatternWorks())
onShow(() => { works.value = readPatternWorks() })
function previewCells(work: SavedPatternWork) {
  const { cells, columns, rows } = work.pattern
  return Array.from({ length: 64 }, (_, index) => cells[Math.min(rows - 1, Math.floor(index / 8 * rows / 8)) * columns + Math.min(columns - 1, Math.floor(index % 8 * columns / 8))] ?? -1)
}
function formatDate(value: number) { return new Date(value).toLocaleDateString() }
function openWork(work: SavedPatternWork) {
  result.value = JSON.parse(JSON.stringify(work.pattern))
  preview.value = ''
  effectPreview.value = ''
  sourceTemplateId.value = ''
  selectedCells.value = []
  undoStack.value = []
  redoStack.value = []
  activeTab.value = 1
  uni.navigateTo({ url: '/pages/result/index' })
}
function removeWork(id: string) {
  uni.showModal({ title: '删除这张作品？', content: '删除后无法恢复。', confirmText: '删除', confirmColor: '#e06068', success: ({ confirm }) => {
    if (!confirm) return
    if (deletePatternWork(id)) works.value = readPatternWorks()
    else uni.showToast({ title: '删除失败，请重试', icon: 'none' })
  } })
}
function goCreate() { uni.switchTab({ url: '/pages/index/index' }) }
</script>

<style scoped>
.mine-page { max-width: 720px; min-height: 100vh; margin: auto; padding: 25px 20px 24px; box-sizing: border-box; }
.profile-card { display: flex; align-items: center; gap: 13px; margin: 12px 0 14px; padding: 20px; background: white; border-radius: 17px; }
.profile-avatar { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; color: white; background: #111111; font-size: 24px; font-weight: 800; }
.profile-name { display: block; margin-bottom: 4px; font-size: 15px; font-weight: 700; }
.hint { display: block; color: #717171; font-size: 12px; }
.mine-heading { display:flex; justify-content:space-between; margin:24px 3px 12px; font-size:17px; font-weight:750; }
.mine-heading text:last-child { color:#91869a; font-size:12px; font-weight:400; }
.works-list { display:flex; flex-direction:column; gap:10px; }
.work-card { display:grid; grid-template-columns:76px minmax(0,1fr); gap:10px; padding:12px; background:white; border:1px solid #eee7f3; border-radius:14px; }
.work-preview { display:grid; grid-template-columns:repeat(8,1fr); width:76px; height:76px; align-self:start; overflow:hidden; border:1px solid #eee; border-radius:8px; }
.work-info { display:flex; min-width:0; flex-direction:column; gap:4px; }
.work-title { overflow:hidden; color:#34283e; font-size:14px; font-weight:700; text-overflow:ellipsis; white-space:nowrap; }
.work-actions { grid-column:1 / -1; display:flex; gap:8px; }
.work-actions button, .empty-works button { flex:1; margin:0; padding:8px; color:#6b4a91; background:#f2eafa; border-radius:8px; font-size:12px; }
.work-actions .delete-work { color:#777; background:#f4f4f4; }
.empty-works { display:flex; align-items:center; flex-direction:column; gap:9px; padding:30px 18px; text-align:center; background:white; border:1px solid #eee7f3; border-radius:15px; }
.empty-icon { color:#b39bc9; font-size:34px; }
.empty-works .hint { max-width:270px; color:#827688; }
.profile-avatar { background: #8056ba; }
</style>
