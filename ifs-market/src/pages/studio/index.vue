<template>
  <view class="studio">
    <view class="create-page">
    <view v-if="!result" class="card controls">
      <text class="section-title">原图</text>
      <button class="upload" :class="{ 'has-photo': photo }" :disabled="busy || exporting" @click="choosePhoto">
        <view v-if="photo" class="source-frame" :style="{ aspectRatio: photo.width + ' / ' + photo.height }">
          <image class="source-thumbnail" :src="photo.path" mode="aspectFit" />
        </view>
        <view v-else class="upload-icon">＋</view>
        <view class="upload-copy">
          <text class="upload-title">{{ photo ? '更换图片' : '选择图片' }}</text>
          <text v-if="!photo" class="hint">从相册选择或拍照</text>
          <text v-else class="arrow" aria-hidden="true">›</text>
        </view>
        <text v-if="!photo" class="arrow" aria-hidden="true">›</text>
      </button>

      <view class="parameter-title">参数设置</view>
      <view class="card parameter-card">
        <view class="ratio-switch">
          <button :class="{ active: sizingMode === 'image' }" @click="setSizingMode('image')">按图片比例</button>
          <button :class="{ active: sizingMode === 'board' }" @click="setSizingMode('board')">按豆板比例</button>
        </view>
        <button class="parameter-row" @click="openSheet('size')"><text>尺寸</text><text class="parameter-value">{{ selectedDimensionText }} ›</text></button>
        <view class="parameter-grid">
          <button class="parameter-row" @click="openSheet('palette')"><text>色号标准</text><text class="parameter-value">{{ paletteName }} ›</text></button>
          <button class="parameter-row" @click="openSheet('spec')"><text>色号规格</text><text class="parameter-value">{{ colorLimit }} 色 ›</text></button>
        </view>
        <button class="parameter-row merge-row" @click="openSheet('merge')"><text>颜色合并阈值</text><text class="parameter-value">{{ mergeLabel }} ›</text></button>
      </view>
      <button class="primary generate-button" :disabled="!photo || busy || exporting" @click="generate">
        {{ busy ? '正在生成…' : '✨ 生成拼豆图' }}
      </button>
      <text v-if="error" class="error" role="alert">{{ error }}</text>
    </view>
    </view>

    <view v-if="result" class="result-page">
      <view class="result-topbar">
        <button class="back" @click="backToStudio">‹ 返回</button>
        <view class="result-heading"><text class="result-title">{{ sourceTemplate?.name ?? '生成结果' }}</text><text class="result-subtitle">{{ result.columns }} × {{ result.rows }} 格 · {{ result.total }} 颗</text></view>
        <button class="share result-share" open-type="share">分享</button>
      </view>
      <view class="result-stage" :class="{ 'template-stage': sourceTemplate && activeTab === 0 }" @touchstart="startSelection" @touchend="finishSelection" @click="activeTab === 2 ? previewPattern() : selectCell($event)">
        <view v-if="activeTab === 0 && sourceTemplate" class="template-original"
          :style="{ width: (sourceTemplate.width / Math.max(sourceTemplate.width, sourceTemplate.height) * 100) + '%', aspectRatio: sourceTemplate.width + ' / ' + sourceTemplate.height, gridTemplateColumns: 'repeat(' + sourceTemplate.width + ', minmax(0, 1fr))', gridTemplateRows: 'repeat(' + sourceTemplate.height + ', minmax(0, 1fr))' }">
          <view v-for="(pixel, index) in sourceTemplate.cells" :key="index" :style="{ backgroundColor: templateColors[pixel] || 'transparent' }" />
        </view>
        <image v-else-if="activeTab === 0" class="source-image" :src="photo?.path" mode="aspectFit" />
        <view v-else class="preview">
          <image :src="activePreview" mode="aspectFit" class="pattern-image" />
        </view>
        <text v-if="activeTab === 2" class="zoom-hint">点按图纸可放大查看</text>
      </view>
      <view class="result-tabs">
        <button v-for="(tab, index) in tabs" :key="tab" class="tab" :class="{ selected: activeTab === index }" @click="selectTab(index)">{{ tab }}</button>
      </view>
      <view v-if="activeTab === 1" class="edit-panel">
        <view class="edit-heading"><text>编辑图案</text><text class="hint">选择工具后点按图纸</text></view>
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
      <text v-if="error" class="error" role="alert">{{ error }}</text>
      <button v-if="activeTab === 2" class="primary download" :disabled="exporting || !preview" @click="savePattern">{{ exporting ? '正在保存…' : '下载图纸' }}</button>
      <button v-else class="primary download" @click="selectTab(2)">查看图纸</button>
      <view v-if="activeTab !== 0" class="result-details">
        <view class="ad-banner"><text class="ad-icon">AI</text><text class="ad-title">图纸不满意？</text><text class="ad-copy">试试高级版 AI 生成</text><text class="ad-action">敬请期待</text></view>
        <text class="details-title">{{ usedColors.length }} 种颜色 <text class="hint">(工坊配色)</text></text>
        <text class="hint">尺寸 {{ result.columns }} × {{ result.rows }}　总计 {{ result.total }} 颗拼豆</text>
        <scroll-view scroll-x class="materials">
          <view v-for="color in usedColors" :key="color.code" class="material">
            <text class="swatch" :style="{ backgroundColor: color.hex, color: color.ink }">{{ color.code }}</text>
            <text class="color-name">{{ color.name }}</text><text class="count">{{ color.count }} 颗</text>
          </view>
        </scroll-view>
      </view>
      <text class="privacy">图片仅在当前设备处理</text>
    </view>

    <view v-if="activeSheet" class="sheet-mask" @click="closeSheet">
      <view class="sheet-panel" @click.stop>
        <view class="sheet-handle"></view>
        <view class="sheet-heading"><text>{{ sheetTitle }}</text><button class="sheet-close" @click="closeSheet">×</button></view>

        <template v-if="activeSheet === 'size'">
          <view class="size-options">
            <button v-for="size in sizePresets" :key="size" class="size-option" :class="{ active: Number(widthDraft) === size }" @click="choosePreset(size)">{{ size }}×{{ size }}</button>
          </view>
          <view class="custom-size-heading"><text>自定义尺寸</text><text class="hint">{{ sizingMode === 'image' ? '高度按图片比例自动适配' : '宽高按豆板比例生成' }}</text></view>
          <view class="custom-size-inputs">
            <view class="dimension-input"><text>宽</text><input type="number" :value="widthDraft" @input="onWidthInput" /><text>豆</text></view>
            <text class="dimension-times">×</text>
            <view class="dimension-input" :class="{ readonly: sizingMode === 'image' }"><text>高</text><input type="number" :value="heightDraft" :disabled="sizingMode === 'image'" @input="onHeightInput" /><text>豆</text></view>
          </view>
          <button class="sheet-confirm" @click="confirmSize">确定</button>
        </template>

        <scroll-view v-else class="sheet-options-scroll" scroll-y>
          <template v-if="activeSheet === 'palette'">
            <button class="choice-card selected-choice" @click="closeSheet"><text class="choice-title">工坊配色</text><text class="choice-description">当前内置色号体系（33色）</text></button>
            <view class="sheet-note">目前只内置工坊配色。其他品牌色号表尚未加入，避免生成不匹配的色号。</view>
          </template>
          <template v-else-if="activeSheet === 'spec'">
            <button v-for="option in colorSpecs" :key="option.value" class="choice-card" :class="{ 'selected-choice': colorLimit === option.value }" @click="colorLimit = option.value; closeSheet()">
              <text class="choice-title">{{ option.value }}色 <text v-if="option.value === 33" class="choice-badge">当前完整色库</text></text><text class="choice-description">{{ option.description }}</text>
            </button>
          </template>
          <template v-else>
            <button v-for="option in mergeOptions" :key="option.value" class="choice-card" :class="{ 'selected-choice': mergeLevel === option.value }" @click="mergeLevel = option.value; closeSheet()">
              <text class="choice-title">{{ option.label }}</text><text class="choice-description">{{ option.description }}</text>
            </button>
          </template>
        </scroll-view>
      </view>
    </view>

    <view class="canvas-area" aria-hidden="true">
      <canvas canvas-id="sample" id="sample" :style="{ width: sampleSize.columns + 'px', height: sampleSize.rows + 'px' }" />
      <canvas canvas-id="pattern" id="pattern" :style="{ width: output.width + 'px', height: output.height + 'px' }" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import { convertPixels } from '@/utils/pattern'
import { patternTemplates, templateColors, templateScale, type PatternTemplate } from '@/utils/templates'
import { activeTab, boardHeight, boardWidth, colorLimit, longest, mergeLevel, mirrored, pendingTemplateId, photo, recolorMode, removeWhite, repairMode, redoStack, result, selectedCells, selectionMode, sizingMode, undoStack, preview } from '@/stores/studio'
import { recordShareIntent } from '@/utils/share'
import { sourceTemplateId } from '@/stores/studio'

type Pattern = ReturnType<typeof convertPixels> & { columns: number; rows: number }

const sizePresets = [16, 26, 52, 78, 104, 128]
const widthDraft = ref(String(longest.value))
const heightDraft = ref(String(boardHeight.value))
const activeSheet = ref<'size' | 'palette' | 'spec' | 'merge' | ''>('')
const paletteName = '工坊配色'
const colorSpecs = [
  { value: 16, description: '基础色系，图案更简洁' },
  { value: 24, description: '常用色系，颜色适中' },
  { value: 33, description: '使用全部内置色号' },
]
const mergeOptions = [
  { value: 'none', label: '不合并', description: '保留所有原始色号', threshold: 0 },
  { value: 'light', label: '轻度合并', description: '仅合并极相近颜色', threshold: 0.025 },
  { value: 'medium', label: '中度合并', description: '适度减少相近色号', threshold: 0.05 },
  { value: 'strong', label: '较强合并', description: '颜色种类较少', threshold: 0.085 },
  { value: 'strongest', label: '强力合并', description: '大幅减少颜色数量', threshold: 0.13 },
]
const mergeLabel = computed(() => mergeOptions.find(option => option.value === mergeLevel.value)?.label ?? '中度合并')
const sheetTitle = computed(() => ({ size: '选择豆板尺寸', palette: '选择色号标准', spec: '选择色号规格', merge: '选择颜色合并阈值' }[activeSheet.value as 'size' | 'palette' | 'spec' | 'merge'] ?? ''))
const selectedDimensionText = computed(() => {
  const width = sizingMode.value === 'image' ? longest.value : boardWidth.value
  const height = sizingMode.value === 'image' ? imageHeightFor(width) : boardHeight.value
  return `${width}×${height}`
})
const redrawing = ref(false)
const busy = ref(false)
const exporting = ref(false)
const error = ref('')
const sampleSize = ref({ columns: 1, rows: 1 })
const output = ref({ width: 1, height: 1 })
const usedColors = computed(() => result.value?.colors.filter(color => color.count > 0) ?? [])
const tabs = ['原图', '效果图', '图纸']
const sourceTemplate = computed(() => patternTemplates.find(template => template.id === sourceTemplateId.value))
const activePreview = computed(() => preview.value)
const canUndo = computed(() => undoStack.value.length > 0)
const canRedo = computed(() => redoStack.value.length > 0)
function clearPattern() {
  sourceTemplateId.value = ''
  result.value = undefined
  preview.value = ''
  error.value = ''
  undoStack.value = []
  redoStack.value = []
  selectedCells.value = []
  activeTab.value = 1
}

function useTemplate(template: PatternTemplate) {
  const rgba: number[] = []
  const columns = template.width * templateScale
  const rows = template.height * templateScale
  for (let offset = 0; offset < columns * rows; offset++) {
    const sourceRow = Math.floor(Math.floor(offset / columns) / templateScale)
    const sourceColumn = Math.floor((offset % columns) / templateScale)
    const pixel = template.cells[sourceRow * template.width + sourceColumn]
    if (!pixel) {
      rgba.push(0, 0, 0, 0)
      continue
    }
    const hex = templateColors[pixel]
    rgba.push(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255)
  }
  const converted = convertPixels(new Uint8ClampedArray(rgba), conversionOptions())
  const dimensions = { columns, rows }
  photo.value = undefined
  clearPattern()
  result.value = { ...dimensions, ...converted }
  sourceTemplateId.value = template.id
  activeTab.value = 0
}

onShow(() => {
  if (!pendingTemplateId.value) return
  const template = patternTemplates.find(item => item.id === pendingTemplateId.value)
  pendingTemplateId.value = ''
  if (template) void useTemplate(template)
})

watch([result, () => result.value?.cells.join(',')], async ([pattern]) => {
  if (!pattern || redrawing.value) return
  try { preview.value = await drawPattern(result.value) }
  catch { error.value = '更新图纸失败，请重试。' }
})

function imageHeightFor(width: number, source = photo.value) {
  if (!source?.width || !source.height) return width
  return Math.min(128, Math.max(1, Math.round(width * source.height / source.width)))
}

function openSheet(sheet: 'size' | 'palette' | 'spec' | 'merge') {
  if (sheet === 'size') {
    widthDraft.value = String(sizingMode.value === 'image' ? longest.value : boardWidth.value)
    heightDraft.value = String(sizingMode.value === 'image' ? imageHeightFor(longest.value) : boardHeight.value)
  }
  activeSheet.value = sheet
}

function closeSheet() { activeSheet.value = '' }

function setSizingMode(mode: 'image' | 'board') {
  sizingMode.value = mode
  if (mode === 'board') {
    boardWidth.value = Number(widthDraft.value) || longest.value
    boardHeight.value = Number(heightDraft.value) || boardWidth.value
  } else {
    longest.value = boardWidth.value
    widthDraft.value = String(longest.value)
    heightDraft.value = String(imageHeightFor(longest.value))
  }
}

function choosePreset(size: number) {
  widthDraft.value = String(size)
  heightDraft.value = String(sizingMode.value === 'image' ? imageHeightFor(size) : size)
}

function onWidthInput(event: { detail?: { value?: string } }) {
  const raw = event.detail?.value ?? ''
  widthDraft.value = raw
  const width = Number(raw)
  if (sizingMode.value === 'image' && Number.isFinite(width) && width > 0) heightDraft.value = String(imageHeightFor(width))
}

function onHeightInput(event: { detail?: { value?: string } }) {
  heightDraft.value = event.detail?.value ?? ''
}

function clampDimension(value?: string) {
  const parsed = Math.round(Number(value))
  return Number.isFinite(parsed) ? Math.min(128, Math.max(1, parsed)) : 1
}

function confirmSize() {
  const width = clampDimension(widthDraft.value)
  const height = sizingMode.value === 'image' ? imageHeightFor(width) : clampDimension(heightDraft.value)
  longest.value = width
  boardWidth.value = width
  boardHeight.value = height
  widthDraft.value = String(width)
  heightDraft.value = String(height)
  clearPattern()
  closeSheet()
}

function conversionOptions() {
  return {
    colorLimit: colorLimit.value,
    mergeThreshold: mergeOptions.find(option => option.value === mergeLevel.value)?.threshold ?? 0,
  }
}

function choosePhoto() {
  if (busy.value || exporting.value) return
  error.value = ''
  uni.chooseImage({
    count: 1,
    sizeType: ['original'],
    sourceType: ['album', 'camera'],
    success: ({ tempFilePaths }) => {
      const path = tempFilePaths[0]
      if (!path) return
      busy.value = true
      uni.getImageInfo({
        src: path,
        success: image => {
          photo.value = { path, width: image.width, height: image.height }
          if (sizingMode.value === 'image') heightDraft.value = String(imageHeightFor(Number(widthDraft.value) || longest.value))
          clearPattern()
        },
        fail: () => { error.value = '无法读取这张图片，请选择另一张。' },
        complete: () => { busy.value = false },
      })
    },
    fail: failure => {
      if (!failure.errMsg.includes('cancel')) error.value = '无法打开图片选择器，请检查权限后重试。'
    },
  })
}

function samplePhoto(path: string, columns: number, rows: number) {
  const ctx = uni.createCanvasContext('sample')
  ctx.clearRect(0, 0, columns, rows)
  ctx.drawImage(path, 0, 0, columns, rows)
  return new Promise<Uint8ClampedArray>((resolve, reject) => {
    ctx.draw(false, () => {
      uni.canvasGetImageData({
        canvasId: 'sample', x: 0, y: 0, width: columns, height: rows,
        success: ({ data }) => resolve(data), fail: reject,
      })
    })
  })
}

async function drawPattern(pattern: Pattern) {
  const cell = 20
  const margin = 24
  const top = 56
  const gridWidth = pattern.columns * cell
  const gridHeight = pattern.rows * cell
  const legend = pattern.colors.filter(color => color.count)
  const width = Math.max(288, gridWidth + margin * 2)
  const legendColumns = Math.floor((width - margin * 2) / 120)
  const legendTop = top + gridHeight + 20
  const height = legendTop + Math.ceil(legend.length / legendColumns) * 26 + margin
  output.value = { width, height }
  await nextTick()

  const ctx = uni.createCanvasContext('pattern')
  ctx.setFillStyle('#FFFFFF')
  ctx.fillRect(0, 0, width, height)
  ctx.setFillStyle('#29213C')
  ctx.setFontSize(15)
  ctx.setTextBaseline('middle')
  ctx.fillText(pattern.columns + ' × ' + pattern.rows + ' 格 / ' + pattern.total + ' 颗', margin, 29)
  ctx.setTextAlign('center')
  ctx.setFontSize(10)

  pattern.cells.forEach((index, offset) => {
    const x = margin + (offset % pattern.columns) * cell
    const y = top + Math.floor(offset / pattern.columns) * cell
    const color = pattern.colors[index]
    ctx.setFillStyle(color?.hex ?? '#F4F2F6')
    ctx.fillRect(x, y, cell, cell)
    if (color) {
      ctx.setFillStyle(color.ink)
      ctx.fillText(color.code, x + cell / 2, y + cell / 2)
    }
  })

  for (let col = 0; col <= pattern.columns; col++) {
    const x = margin + col * cell
    ctx.setFillStyle(col % 5 === 0 || col === pattern.columns ? '#504361' : 'rgba(43, 33, 60, 0.24)')
    ctx.fillRect(x, top, 1, gridHeight + 1)
  }
  for (let row = 0; row <= pattern.rows; row++) {
    const y = top + row * cell
    ctx.setFillStyle(row % 5 === 0 || row === pattern.rows ? '#504361' : 'rgba(43, 33, 60, 0.24)')
    ctx.fillRect(margin, y, gridWidth + 1, 1)
  }

  ctx.setTextAlign('left')
  ctx.setFontSize(12)
  legend.forEach((color, index) => {
    const x = margin + (index % legendColumns) * 120
    const y = legendTop + Math.floor(index / legendColumns) * 26
    ctx.setFillStyle(color.hex)
    ctx.fillRect(x, y, 18, 18)
    ctx.setFillStyle('#29213C')
    ctx.fillText(color.code + ' ' + color.name + ' ×' + color.count, x + 24, y + 9)
  })

  return new Promise<string>((resolve, reject) => {
    ctx.draw(false, () => {
      uni.canvasToTempFilePath({
        canvasId: 'pattern', width, height, destWidth: width, destHeight: height, fileType: 'png',
        success: ({ tempFilePath }) => resolve(tempFilePath), fail: reject,
      })
    })
  })
}

async function generate() {
  const input = photo.value
  if (!input || busy.value || exporting.value) return
  busy.value = true
  clearPattern()
  try {
    const width = sizingMode.value === 'image' ? longest.value : boardWidth.value
    const dimensions = sizingMode.value === 'image'
      ? { columns: width, rows: imageHeightFor(width, input) }
      : { columns: width, rows: boardHeight.value }
    sampleSize.value = dimensions
    await nextTick()
    const pixels = await samplePhoto(input.path, dimensions.columns, dimensions.rows)
    const converted = convertPixels(pixels, conversionOptions())
    if (converted.total === 0) {
      error.value = '图片没有可转换的内容，请换一张图片。'
      return
    }
    const pattern = { ...dimensions, ...converted }
    result.value = pattern
    preview.value = await drawPattern(pattern)
  } catch {
    error.value = '生成图纸失败，请重试或更换图片。'
  } finally {
    busy.value = false
  }
}

function previewPattern() {
  if (preview.value) uni.previewImage({ urls: [preview.value] })
}

function backToStudio() {
  clearPattern()
}

function selectTab(index: number) {
  activeTab.value = index
  selectedCells.value = []
}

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
  const { cells, columns, rows } = result.value
  setCells(Array.from({ length: cells.length }, (_, offset) => cells[Math.floor(offset / columns) * columns + (mirrored.value ? columns - 1 - offset % columns : offset % columns)]))
}

function toggleWhite() {
  if (!result.value) return
  removeWhite.value = !removeWhite.value
  const cells = [...result.value.cells]
  cells.forEach((index, offset) => {
    if (index >= 0 && (result.value?.colors[index].name === '白' || result.value?.colors[index].name === '象牙白')) cells[offset] = removeWhite.value ? -1 : index
    else if (index === -1 && removeWhite.value === false) cells[offset] = 0
  })
  setCells(cells)
}

function toggleRepair() {
  repairMode.value = !repairMode.value
  recolorMode.value = false
}

function toggleRecolor() {
  recolorMode.value = !recolorMode.value
  repairMode.value = false
}

function toggleSelection() {
  selectionMode.value = !selectionMode.value
  if (!selectionMode.value) selectedCells.value = []
}

function startSelection(event: { touches?: Array<{ clientX: number; clientY: number }> }) {
  if (!selectionMode.value || !event.touches?.length) return
  const { clientX, clientY } = event.touches[0]
  touchStart.value = { x: clientX, y: clientY }
}

const touchStart = ref({ x: 0, y: 0 })
function finishSelection(event: { changedTouches?: Array<{ clientX: number; clientY: number }> }) {
  if (!selectionMode.value || !event.changedTouches?.length) return
  const end = event.changedTouches[0]
  const start = touchStart.value
  if (Math.hypot(end.clientX - start.x, end.clientY - start.y) < 12) return
  selectedCells.value = result.value?.cells.map((_, index) => index) ?? []
}

function selectCell(event: { detail?: { x?: number; y?: number } }) {
  if (activeTab.value !== 1 || !result.value || (!repairMode.value && !recolorMode.value)) return
  const point = event.detail
  if (!point?.x || !point.y) return
  const query = uni.createSelectorQuery()
  query.select('.preview').boundingClientRect(rect => {
    if (!rect || !result.value) return
    const cellX = Math.floor((point.x! - rect.left) / rect.width * result.value.columns)
    const cellY = Math.floor((point.y! - rect.top) / rect.height * result.value.rows)
    if (cellX < 0 || cellY < 0 || cellX >= result.value.columns || cellY >= result.value.rows) return
    const cells = [...result.value.cells]
    const offset = cellY * result.value.columns + cellX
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

onShareAppMessage(() => {
  // A share callback means the user opened the native share flow. We record
  // that intent for analytics; WeChat does not expose reliable share success.
  void recordShareIntent('studio')
  return { title: '我用拼豆工坊做了一张拼豆图纸，来看看吧', path: '/pages/studio/index' }
})

function savePattern() {
  const path = preview.value
  if (!path || exporting.value) return
  // #ifdef H5
  const link = document.createElement('a')
  link.href = path
  link.download = '拼豆图纸.png'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // #endif
  // #ifdef MP-WEIXIN
  exporting.value = true
  uni.saveImageToPhotosAlbum({
    filePath: path,
    success: () => uni.showToast({ title: '已保存到相册' }),
    fail: () => uni.showModal({
      title: '保存失败',
      content: '请在小程序设置中允许保存到相册，也可以打开图纸后长按保存。',
      confirmText: '查看图纸',
      success: ({ confirm }) => { if (confirm) previewPattern() },
    }),
    complete: () => { exporting.value = false },
  })
  // #endif
}
</script>

<style scoped>
.studio { max-width: 720px; padding: 20px 20px 24px; margin: auto; min-height: 100vh; box-sizing: border-box; }
.headline { display: block; font-size: clamp(24px, 5.9vw, 42px); font-weight: 800; line-height: 1.24; }
.period { color: #7651b3; }
.subtitle, .hint { display: block; color: #685d76; font-size: 12px; line-height: 1.55; }
.subtitle { margin-top: 10px; }
.card { padding: 18px; border: 1px solid #e9e2d8; border-radius: 20px; background: white; }
.section-title { display: block; font-size: 17px; font-weight: 750; }
.upload { display: flex; align-items: center; gap: 11px; width: 100%; margin: 11px 0 17px; padding: 11px; min-height: 72px; border: 1px dashed #b79ad8; border-radius: 13px; text-align: left; color: #29213c; background: #fbf7ff; box-sizing: border-box; }
.upload:not(.has-photo) { min-height: 142px; justify-content: center; }
.upload-icon { display: grid; flex: none; place-items: center; width: 68px; height: 68px; border-radius: 18px; background: #ede1f8; line-height: 1; font-size: 38px; color: #7954b7; }
.upload.has-photo { display: flex; flex-direction: column; align-items: stretch; gap: 10px; padding: 10px; }
.source-frame { position: relative; width: 100%; max-height: 230px; overflow: hidden; border-radius: 9px; background: #f2eef5; }
.source-thumbnail { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.upload.has-photo .upload-copy { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
.upload.has-photo .arrow { line-height: 1; }
.upload-title { display: block; font-size: 14px; font-weight: 700; }
.upload-copy { flex: 1; }
.arrow { color: #7954b7; font-size: 25px; }
.setting-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 14px; font-weight: 700; }
.setting-label .hint { font-weight: 400; }
.options { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 8px 0 16px; }
.option, .save { margin: 0; padding: 8px 4px; font-size: 13px; line-height: 1.5; color: #513972; background: #f4eff8; border: 1px solid transparent; border-radius: 9px; white-space: nowrap; }
.option.active { border-color: #7954b7; color: #54327e; background: #ede0ff; font-weight: 700; }
.primary { width: 100%; padding: 11px; border-radius: 11px; background: #7350b0; color: white; font-size: 15px; font-weight: 700; }
.primary[disabled] { background: #e9e3ee; color: #6c6275; }
.error { display: block; margin-top: 10px; color: #a33048; font-size: 13px; }
.result { margin-top: 15px; }
.result-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.save { padding-inline: 10px; }
.result-page { padding-bottom: 12px; }
.result-topbar { display: flex; align-items: center; gap: 9px; min-height: 52px; margin-bottom: 10px; }
.back { flex: none; width: auto; margin: 0; padding: 7px 10px; color: #5c4c69; background: #f2edf5; border-radius: 10px; font-size: 13px; }
.result-heading { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
.result-title { font-size: 18px; font-weight: 750; }
.result-subtitle { color: #827688; font-size: 11px; }
.result-share { flex: none; width: auto; margin: 0; padding: 8px 13px; color: #5f3c91; background: #f2eafa; border-radius: 10px; font-size: 13px; }
.result-stage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 44vh; min-height: 280px; max-height: 520px; overflow: hidden; background: #fff; border: 1px solid #e9e2ef; border-radius: 15px; box-sizing: border-box; }
.source-image, .preview { display: block; width: 100%; height: 100%; }
.result-stage.template-stage { height: auto; min-height: 0; aspect-ratio: 1; background: radial-gradient(ellipse at 50% 40%, #fff 26%, #f0e5fd 100%); }
.template-original { display: grid; max-width: min(76%, 290px); filter: drop-shadow(0 8px 8px rgba(82, 43, 113, .14)); }
.preview { display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; }
.pattern-image { display: block; width: 100%; height: 100%; }
.zoom-hint { position: absolute; right: 9px; bottom: 8px; padding: 5px 8px; color: #64566d; background: rgba(255,255,255,.88); border-radius: 10px; font-size: 10px; }
.result-tabs { display: flex; gap: 5px; margin: 10px 0; padding: 4px; background: #f1edf3; border-radius: 12px; }
.result-tabs .tab { flex: 1; width: auto; min-width: 0; margin: 0; padding: 8px 4px; color: #71667a; background: transparent; border-radius: 9px; font-size: 13px; }
.result-tabs .tab.selected { color: #5d398f; background: white; box-shadow: 0 2px 7px rgba(48, 36, 60, .1); font-weight: 700; }
.edit-panel { margin: 8px 0 12px; padding: 13px; background: white; border: 1px solid #eee8f1; border-radius: 14px; }
.edit-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; font-size: 14px; font-weight: 700; }
.edit-heading .hint { font-size: 11px; font-weight: 400; }
.edit-tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.tool { display: flex; width: auto; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-height: 62px; margin: 0; padding: 7px 3px; color: #564965; background: #f7f4f8; border: 1px solid transparent; border-radius: 10px; font-size: 11px; }
.tool.selected { color: #5d398f; background: #efe5fa; border-color: #bca0d8; font-weight: 700; }
.tool-icon { font-size: 18px; line-height: 1; }
.history-tools { display: flex; gap: 8px; margin-top: 9px; }
.history-button { flex: 1; margin: 0; padding: 8px; color: #5c4c69; background: #fff; border: 1px solid #e9e2ec; border-radius: 9px; font-size: 12px; }
.history-button[disabled] { color: #b4abb8; background: #faf9fb; }
.download { margin-top: 4px; }
.parameter-title { margin: 25px 4px 10px; font-size: 18px; font-weight: 800; }
.parameter-card { padding: 15px; }
.ratio-switch { display: flex; gap: 4px; padding: 4px; margin-bottom: 8px; background: #f1eff2; border-radius: 10px; }
.ratio-switch button { flex: 1; width: auto; margin: 0; padding: 8px 4px; color: #6f6476; background: transparent; border-radius: 8px; font-size: 13px; }
.ratio-switch button.active { color: #ff696e; background: white; box-shadow: 0 2px 7px rgba(40, 30, 50, .1); font-weight: 700; }
.parameter-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; margin: 7px 0 0; padding: 12px; color: #392c42; background: #f7f6f8; border-radius: 10px; font-size: 13px; text-align: left; }
.parameter-value { color: #ff6d72; font-weight: 650; white-space: nowrap; }
.parameter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
.parameter-grid .parameter-row { gap: 4px; padding-inline: 8px; white-space: nowrap; font-size: 12px; box-sizing: border-box; }
.generate-button { margin-top: 14px; padding: 14px 10px; border-radius: 14px; box-shadow: 0 7px 15px rgba(226, 97, 108, .22); background: linear-gradient(100deg, #ff666b, #ff8b8d); font-size: 16px; }
.sheet-mask { position: fixed; z-index: 50; inset: 0; display: flex; align-items: flex-end; justify-content: center; background: rgba(20, 17, 23, .48); }
.sheet-panel { width: 100%; max-width: 720px; max-height: 88vh; padding: 8px 20px calc(18px + env(safe-area-inset-bottom)); overflow: hidden; background: white; border-radius: 20px 20px 0 0; box-sizing: border-box; }
.sheet-handle { width: 34px; height: 4px; margin: 0 auto 13px; border-radius: 4px; background: #dedbe0; }
.sheet-heading { display: flex; align-items: center; justify-content: space-between; min-height: 38px; margin-bottom: 12px; font-size: 17px; font-weight: 750; }
.sheet-close { width: auto; margin: 0; padding: 0 4px; color: #95899b; background: transparent; font-size: 27px; font-weight: 300; line-height: 1; }
.size-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding-bottom: 13px; }
.size-option { width: auto; margin: 0; padding: 18px 3px; color: #39343d; background: #f6f7f8; border: 1px solid transparent; border-radius: 11px; font-size: 14px; }
.size-option.active { color: #ff686d; background: #fff5f5; border-color: #ff7377; }
.custom-size-heading { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 -20px; padding: 13px 20px 9px; border-top: 1px solid #f0edf1; font-size: 14px; font-weight: 700; }
.custom-size-heading .hint { color: #a39ba7; font-size: 11px; font-weight: 400; }
.custom-size-inputs { display: flex; align-items: center; gap: 8px; }
.dimension-input { display: flex; flex: 1; align-items: center; gap: 7px; min-width: 0; padding: 9px 10px; color: #908994; background: #f7f7f8; border: 1px solid #e3e0e5; border-radius: 9px; font-size: 12px; }
.dimension-input input { width: 40px; flex: 1; min-width: 0; padding: 0; color: #343039; font-size: 17px; font-weight: 700; text-align: center; }
.dimension-input.readonly input { color: #aaa5ac; }
.dimension-times { color: #a59da8; }
.sheet-confirm { width: 100%; margin: 16px 0 0; padding: 13px; color: white; background: linear-gradient(100deg, #ff666b, #ff8b8d); border-radius: 10px; font-size: 16px; font-weight: 700; }
.sheet-options-scroll { max-height: 64vh; }
.choice-card { display: flex; flex-direction: column; gap: 6px; width: 100%; margin: 0 0 8px; padding: 15px; color: #39343d; background: #f6f7f8; border: 1px solid transparent; border-radius: 11px; text-align: left; }
.choice-card.selected-choice { background: #fff5f5; border-color: #ff7377; }
.choice-title { font-size: 14px; font-weight: 650; }
.choice-description { color: #a39ba7; font-size: 12px; }
.choice-badge { margin-left: 5px; padding: 2px 5px; color: #ff696e; background: #ffeded; border-radius: 4px; font-size: 9px; font-weight: 500; }
.sheet-note { margin: 5px 2px 12px; color: #88808d; font-size: 12px; line-height: 1.6; }
.preview-hint { text-align: center; margin-top: 5px; }
.materials-title { margin-top: 14px; }
.material { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid #f1edf3; font-size: 13px; }
.swatch { width: 28px; height: 23px; border: 1px solid #ece6ed; border-radius: 6px; line-height: 23px; text-align: center; }
.color-name { flex: 1; }
.count { color: #685d76; }
.privacy { display: block; text-align: center; color: #6e6174; font-size: 12px; margin-top: 17px; }
.canvas-area { position: fixed; left: -10000px; top: 0; pointer-events: none; }
</style>
