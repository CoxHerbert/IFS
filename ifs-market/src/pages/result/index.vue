<template>
  <view class="result-page">
    <FloatingShare />
    <view v-if="result" class="result-content">
      <view class="result-topbar">
        <view class="result-heading">
          <text class="result-subtitle">{{ result.columns }} × {{ result.rows }} 格 · {{ result.total }} 颗</text>
        </view>
      </view>

      <view class="result-stage" :class="{ 'template-stage': sourceTemplate && activeTab === 0 }" @touchstart="startSelection" @touchend="finishSelection" @click="selectCell($event)">
        <image v-if="activeTab === 0 && sourceTemplate?.sourceImage" class="template-original-image" :src="sourceTemplate.sourceImage" mode="aspectFit" />
        <view v-else-if="activeTab === 0 && sourceTemplate" class="template-original"
          :style="{ width: (sourceTemplate.width / Math.max(sourceTemplate.width, sourceTemplate.height) * 100) + '%', aspectRatio: sourceTemplate.width + ' / ' + sourceTemplate.height, gridTemplateColumns: 'repeat(' + sourceTemplate.width + ', minmax(0, 1fr))', gridTemplateRows: 'repeat(' + sourceTemplate.height + ', minmax(0, 1fr))' }">
          <view v-for="(pixel, index) in sourceTemplate.cells" :key="index" :style="{ backgroundColor: templateColors[pixel] || 'transparent' }" />
        </view>
        <image v-else-if="activeTab === 0" class="source-image" :src="photo?.path" mode="aspectFit" />
        <view v-else class="preview">
          <image v-if="effectPreview" :src="effectPreview" mode="aspectFit" class="pattern-image" />
          <text v-else class="preview-loading">正在生成效果图…</text>
        </view>
      </view>

      <view class="result-tabs">
        <button v-for="(tab, index) in tabs" :key="tab" class="tab" :class="{ selected: activeTab === index }" @click="selectTab(index)">{{ tab }}</button>
      </view>
      <view v-if="activeTab === 1" class="edit-panel">
        <view class="edit-heading"><text>编辑图案</text><text class="hint">选择工具后点按图案</text></view>
        <view class="edit-tools">
          <button class="tool" :class="{ selected: mirrored }" @click="toggleMirror"><text class="tool-icon">↔</text><text>镜像</text></button>
          <button class="tool" :class="{ selected: removeWhite }" @click="toggleWhite"><text class="tool-icon">□</text><text>去除白底</text></button>
          <button class="tool" :class="{ selected: repairMode }" @click="toggleRepair"><text class="tool-icon">✎</text><text>修复空格</text></button>
          <button class="tool" :class="{ selected: recolorMode }" @click="toggleRecolor"><text class="tool-icon">▧</text><text>区域换色</text></button>
          <button class="tool" :class="{ selected: selectionMode }" @click="toggleSelection"><text class="tool-icon">☑</text><text>多选</text></button>
        </view>
        <view class="history-tools">
          <button class="history-button" :disabled="!canUndo" @click="undo">↶ 撤销</button>
          <button class="history-button" :disabled="!canRedo" @click="redo">↷ 重做</button>
        </view>
      </view>

      <button class="primary view-blueprint" :disabled="!preview || redrawing" @click="openBlueprint">{{ redrawing ? '正在更新图纸…' : '查看图纸' }}</button>
      <text v-if="previewError" class="render-error">{{ previewError }}</text>
      <view class="result-details">
        <text class="details-title">{{ usedColors.length }} 种颜色 <text class="hint">(工坊配色)</text></text>
        <text class="hint">尺寸 {{ result.columns }} × {{ result.rows }}　总计 {{ result.total }} 颗拼豆</text>
        <scroll-view scroll-x class="materials">
          <view v-for="color in usedColors" :key="color.code" class="material">
            <text class="swatch" :style="{ backgroundColor: color.hex, color: color.ink }"></text>
            <text class="color-name">{{ color.name }}</text><text class="count">{{ color.count }} 颗</text>
          </view>
        </scroll-view>
      </view>
      <text class="privacy">图纸在当前设备生成</text>
    </view>

    <view v-else class="empty-state">
      <text>没有可显示的生成结果</text>
    </view>

    <view class="canvas-area" aria-hidden="true">
      <canvas canvas-id="result-pattern" :style="{ width: output.width + 'px', height: output.height + 'px' }" />
      <canvas canvas-id="result-effect" :style="{ width: effectOutput.width + 'px', height: effectOutput.height + 'px' }" />
    </view>
  </view>
</template>

<script setup lang="ts">
import FloatingShare from '@/components/FloatingShare.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { onBackPress, onShareAppMessage } from '@dcloudio/uni-app'
import { patternTemplates, templateColors } from '@/utils/templates'
import { activeTab, effectPreview, mirrored, photo, preview, recolorMode, removeWhite, repairMode, redoStack, result, selectedCells, selectionMode, sourceTemplateId, undoStack } from '@/stores/studio'
import { recordShareIntent } from '@/utils/share'

const tabs = ['原图', '效果图']
const output = ref({ width: 1, height: 1 })
const effectOutput = ref({ width: 1, height: 1 })
const redrawing = ref(false)
const previewError = ref('')
const touchStart = ref({ x: 0, y: 0 })
const sourceTemplate = computed(() => patternTemplates.find(template => template.id === sourceTemplateId.value))
const usedColors = computed(() => result.value?.colors.filter(color => color.count > 0) ?? [])
const canUndo = computed(() => undoStack.value.length > 0)
const canRedo = computed(() => redoStack.value.length > 0)

watch(() => result.value?.cells.join(','), async () => {
  const pattern = result.value
  if (!pattern) return
  try { await renderPreviews(pattern); previewError.value = '' }
  catch { previewError.value = '图纸预览更新失败，请返回重试。' }
}, { immediate: true })

async function drawEffectPreview(pattern: NonNullable<typeof result.value>) {
  const cell = 20
  const margin = 18
  const width = Math.max(288, pattern.columns * cell + margin * 2)
  const height = pattern.rows * cell + margin * 2
  effectOutput.value = { width, height }
  await nextTick()
  const ctx = uni.createCanvasContext('result-effect')
  ctx.setFillStyle('#FFFFFF')
  ctx.fillRect(0, 0, width, height)
  pattern.cells.forEach((index, offset) => {
    ctx.setFillStyle(pattern.colors[index]?.hex ?? '#F6F3F7')
    ctx.fillRect(margin + (offset % pattern.columns) * cell, margin + Math.floor(offset / pattern.columns) * cell, cell, cell)
  })
  return new Promise<string>((resolve, reject) => ctx.draw(false, () => uni.canvasToTempFilePath({
    canvasId: 'result-effect', width, height, destWidth: width, destHeight: height, fileType: 'png',
    success: ({ tempFilePath }) => resolve(tempFilePath), fail: reject,
  })))
}

async function drawPattern(pattern: NonNullable<typeof result.value>) {
  const cell = 20
  const margin = 24
  const top = 56
  const width = Math.max(288, pattern.columns * cell + margin * 2)
  const legend = pattern.colors.filter(color => color.count)
  const legendColumns = Math.max(1, Math.floor((width - margin * 2) / 120))
  const legendTop = top + pattern.rows * cell + 20
  const height = legendTop + Math.ceil(legend.length / legendColumns) * 26 + margin
  output.value = { width, height }
  await nextTick()
  const ctx = uni.createCanvasContext('result-pattern')
  ctx.setFillStyle('#FFFFFF')
  ctx.fillRect(0, 0, width, height)
  ctx.setFillStyle('#222222')
  ctx.setFontSize(15)
  ctx.setTextBaseline('middle')
  ctx.fillText(`${pattern.columns} × ${pattern.rows} 格 / ${pattern.total} 颗`, margin, 29)
  ctx.setTextAlign('center')
  ctx.setFontSize(10)
  pattern.cells.forEach((index, offset) => {
    const x = margin + (offset % pattern.columns) * cell
    const y = top + Math.floor(offset / pattern.columns) * cell
    const color = pattern.colors[index]
    ctx.setFillStyle(color?.hex ?? '#F4F2F6')
    ctx.fillRect(x, y, cell, cell)
    if (color) { ctx.setFillStyle(color.ink);  }
  })
  for (let column = 0; column <= pattern.columns; column++) {
    ctx.setFillStyle(column % 5 === 0 || column === pattern.columns ? '#555555' : 'rgba(0, 0, 0, 0.24)')
    ctx.fillRect(margin + column * cell, top, 1, pattern.rows * cell + 1)
  }
  for (let row = 0; row <= pattern.rows; row++) {
    ctx.setFillStyle(row % 5 === 0 || row === pattern.rows ? '#555555' : 'rgba(0, 0, 0, 0.24)')
    ctx.fillRect(margin, top + row * cell, pattern.columns * cell + 1, 1)
  }
  ctx.setTextAlign('left')
  ctx.setFontSize(12)
  legend.forEach((color, index) => {
    const x = margin + (index % legendColumns) * 120
    const y = legendTop + Math.floor(index / legendColumns) * 26
    ctx.setFillStyle(color.hex)
    ctx.fillRect(x, y, 18, 18)
    ctx.setFillStyle('#222222')
    ctx.fillText(`${color.name} ×${color.count}`, x + 24, y + 9)
  })
  return new Promise<string>((resolve, reject) => ctx.draw(false, () => uni.canvasToTempFilePath({
    canvasId: 'result-pattern', width, height, destWidth: width, destHeight: height, fileType: 'png',
    success: ({ tempFilePath }) => resolve(tempFilePath), fail: reject,
  })))
}

async function renderPreviews(pattern: NonNullable<typeof result.value>) {
  redrawing.value = true
  try {
    const effect = await drawEffectPreview(pattern)
    const chart = await drawPattern(pattern)
    effectPreview.value = effect
    preview.value = chart
  } finally { redrawing.value = false }
}

function selectTab(index: number) { activeTab.value = index; selectedCells.value = [] }
function openBlueprint() { if (preview.value) uni.navigateTo({ url: '/pages/blueprint/index' }) }
function setCells(cells: number[]) {
  if (!result.value) return
  undoStack.value.push([...result.value.cells])
  if (undoStack.value.length > 20) undoStack.value.shift()
  redoStack.value = []
  result.value.cells = cells
  recount()
}
function recount() {
  if (!result.value) return
  result.value.colors.forEach(color => { color.count = 0 })
  result.value.cells.forEach(index => { if (index >= 0 && result.value) result.value.colors[index].count++ })
  result.value.total = result.value.cells.reduce((count, index) => count + (index >= 0 ? 1 : 0), 0)
}
function toggleMirror() {
  if (!result.value) return
  mirrored.value = !mirrored.value
  const { cells, columns } = result.value
  setCells(Array.from({ length: cells.length }, (_, offset) => cells[Math.floor(offset / columns) * columns + (mirrored.value ? columns - 1 - offset % columns : offset % columns)]))
}
function toggleWhite() {
  if (!result.value) return
  removeWhite.value = !removeWhite.value
  const cells = [...result.value.cells]
  cells.forEach((index, offset) => {
    if (index >= 0 && ['白', '象牙白'].includes(result.value!.colors[index].name)) cells[offset] = removeWhite.value ? -1 : index
    else if (index === -1 && !removeWhite.value) cells[offset] = 0
  })
  setCells(cells)
}
function toggleRepair() { repairMode.value = !repairMode.value; recolorMode.value = false }
function toggleRecolor() { recolorMode.value = !recolorMode.value; repairMode.value = false }
function toggleSelection() { selectionMode.value = !selectionMode.value; if (!selectionMode.value) selectedCells.value = [] }
function startSelection(event: { touches?: Array<{ clientX: number; clientY: number }> }) {
  if (!selectionMode.value || !event.touches?.length) return
  touchStart.value = { x: event.touches[0].clientX, y: event.touches[0].clientY }
}
function finishSelection(event: { changedTouches?: Array<{ clientX: number; clientY: number }> }) {
  if (!selectionMode.value || !event.changedTouches?.length) return
  const end = event.changedTouches[0]
  if (Math.hypot(end.clientX - touchStart.value.x, end.clientY - touchStart.value.y) < 12) return
  selectedCells.value = result.value?.cells.map((_, index) => index) ?? []
}
function selectCell(event: { detail?: { x?: number; y?: number } }) {
  if (activeTab.value !== 1 || !result.value || (!repairMode.value && !recolorMode.value)) return
  const point = event.detail
  if (point?.x == null || point.y == null) return
  uni.createSelectorQuery().select('.preview').boundingClientRect(rect => {
    if (!rect || !result.value) return
    const x = Math.floor((point.x! - rect.left) / rect.width * result.value.columns)
    const y = Math.floor((point.y! - rect.top) / rect.height * result.value.rows)
    if (x < 0 || y < 0 || x >= result.value.columns || y >= result.value.rows) return
    const cells = [...result.value.cells]
    const offset = y * result.value.columns + x
    const activeColor = result.value.colors.findIndex(color => color.count > 0)
    if (recolorMode.value && activeColor >= 0) cells[offset] = activeColor
    else if (repairMode.value && cells[offset] < 0) cells[offset] = activeColor >= 0 ? activeColor : 0
    setCells(cells)
  }).exec()
}
function undo() {
  if (!result.value || !canUndo.value) return
  redoStack.value.push([...result.value.cells])
  result.value.cells = undoStack.value.pop()!
  recount()
}
function redo() {
  if (!result.value || !canRedo.value) return
  undoStack.value.push([...result.value.cells])
  result.value.cells = redoStack.value.pop()!
  recount()
}
function clearResult() {
  result.value = undefined
  preview.value = ''
  effectPreview.value = ''
  sourceTemplateId.value = ''
  selectedCells.value = []
  undoStack.value = []
  redoStack.value = []
  activeTab.value = 1
}
function backToStudio() { clearResult(); uni.navigateBack() }
onBackPress(() => { clearResult(); return false })
onShareAppMessage(() => {
  void recordShareIntent('result')
  return { title: '我用拼豆工坊做了一张拼豆图纸，来看看吧', path: '/pages/studio/index' }
})
</script>

<style scoped>
.result-page { max-width: 720px; min-height: 100vh; margin: auto; padding: 14px 17px 26px; box-sizing: border-box; }
.result-topbar { display: flex; align-items: center; gap: 9px; min-height: 52px; margin-bottom: 10px; }
.back, .result-share { flex: none; width: auto; margin: 0; padding: 8px 11px; color: #5c4c69; background: #f2edf5; border-radius: 10px; font-size: 13px; }
.result-heading { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
.result-title { font-size: 18px; font-weight: 750; }
.result-subtitle { color: #827688; font-size: 11px; }
.result-share { color: #5f3c91; background: #f2eafa; }
.result-stage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 44vh; min-height: 280px; max-height: 520px; overflow: hidden; background: #fff; border: 1px solid #e9e2ef; border-radius: 15px; box-sizing: border-box; }
.result-stage.template-stage { height: auto; min-height: 0; aspect-ratio: 1; background: radial-gradient(ellipse at 50% 40%, #fff 26%, #f0e5fd 100%); }
.template-original-image { display: block; width: min(76%, 290px); height: 100%; filter: drop-shadow(0 8px 8px rgba(82, 43, 113, .14)); }
.template-original { display: grid; max-width: min(76%, 290px); filter: drop-shadow(0 8px 8px rgba(82, 43, 113, .14)); }
.source-image, .preview { display: block; width: 100%; height: 100%; }
.preview { display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; }
.pattern-image { display: block; width: 100%; height: 100%; }
.preview-loading { color: #85788d; font-size: 13px; }
.result-tabs { display: flex; gap: 5px; margin: 10px 0; padding: 4px; background: #f1edf3; border-radius: 12px; }
.result-tabs .tab { flex: 1; width: auto; min-width: 0; margin: 0; padding: 8px 4px; color: #71667a; background: transparent; border-radius: 9px; font-size: 13px; }
.result-tabs .tab.selected { color: #5d398f; background: white; box-shadow: 0 2px 7px rgba(48, 36, 60, .1); font-weight: 700; }
.edit-panel { margin: 8px 0 12px; padding: 13px; background: white; border: 1px solid #eee8f1; border-radius: 14px; }
.edit-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; font-size: 14px; font-weight: 700; }
.hint { color: #827688; font-size: 11px; font-weight: 400; }
.edit-tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.tool { display: flex; width: auto; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-height: 62px; margin: 0; padding: 7px 3px; color: #564965; background: #f7f4f8; border: 1px solid transparent; border-radius: 10px; font-size: 11px; }
.tool.selected { color: #5d398f; background: #efe5fa; border-color: #bca0d8; font-weight: 700; }
.tool-icon { font-size: 18px; line-height: 1; }
.history-tools { display: flex; gap: 8px; margin-top: 9px; }
.history-button { flex: 1; margin: 0; padding: 8px; color: #5c4c69; background: #fff; border: 1px solid #e9e2ec; border-radius: 9px; font-size: 12px; }
.history-button[disabled] { color: #b4abb8; background: #faf9fb; }
.view-blueprint { width: 100%; margin-top: 4px; padding: 12px; color: #fff; background: #7651b3; border-radius: 12px; font-size: 15px; font-weight: 700; }
.view-blueprint[disabled] { opacity: .6; }
.render-error { display: block; margin-top: 8px; color: #b84850; font-size: 12px; text-align: center; }
.result-details { margin-top: 13px; padding: 14px; background: white; border: 1px solid #eee8f1; border-radius: 14px; }
.details-title { display: block; margin-bottom: 6px; font-size: 15px; font-weight: 700; }
.materials { width: 100%; margin-top: 10px; white-space: nowrap; }
.material { display: inline-flex; align-items: center; gap: 7px; margin-right: 13px; padding: 6px 8px; background: #faf8fb; border-radius: 9px; font-size: 12px; }
.swatch { width: 28px; height: 23px; border: 1px solid #ece6ed; border-radius: 6px; line-height: 23px; text-align: center; }
.color-name { color: #4e4356; }
.count { color: #685d76; }
.privacy { display: block; text-align: center; color: #6e6174; font-size: 12px; margin-top: 14px; }
.empty-state { display: flex; min-height: 75vh; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #6e6174; }
.primary { width: 100%; padding: 12px; color: white; background: #7651b3; border-radius: 11px; }
.canvas-area { position: fixed; left: -10000px; top: 0; pointer-events: none; }
</style>
