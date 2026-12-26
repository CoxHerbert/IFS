<template>
  <view class="studio">
    <FloatingShare />
    <view class="create-page">
    <view class="card controls">
      <button class="upload" :class="{ 'has-photo': photo }" :aria-label="photo ? '已选择图片' : '选择图片'" :disabled="busy" @click="onUploadAreaClick">
        <view v-if="photo" class="source-frame" :style="{ aspectRatio: photo.width + ' / ' + photo.height }">
          <image class="source-thumbnail" :src="photo.path" mode="aspectFit" />
        </view>
        <view v-else class="upload-icon">＋</view>
        <view class="upload-copy">
          <text class="upload-title">{{ photo ? '已选择图片' : '点击上传图片' }}</text>
          <text class="upload-hint">{{ photo ? `${photo.width} × ${photo.height} px` : '支持 JPG、PNG 格式' }}</text>
        </view>

      </button>
      <view v-if="photo" class="image-actions">
        <button class="image-action reset-image" :disabled="busy" @click="resetPhoto">重置</button>
        <button class="image-action replace-image" :disabled="busy" @click="choosePhoto">更换图片</button>
      </view>
      <!-- #ifdef MP-WEIXIN -->
      <text v-if="photo || checkingImage" class="hint">{{ checkingImage ? '正在检测图片安全…' : '选图后进行图片安全检测' }}</text>
      <!-- #endif -->
      <text v-if="error" class="error" role="alert">{{ error }}</text>

      <template v-if="photo">
      <view class="parameter-title">参数设置</view>
      <view class="card parameter-card">
        <view class="ratio-switch">
          <button :class="{ active: sizingMode === 'image' }" @click="setSizingMode('image')">按图片比例</button>
          <button :class="{ active: sizingMode === 'board' }" @click="setSizingMode('board')">按豆板比例</button>
        </view>
        <button class="parameter-row" @click="openSheet('size')"><text>尺寸</text><text class="parameter-value">{{ selectedDimensionText }} ›</text></button>
        <view class="parameter-grid">
          <button class="parameter-row" @click="openSheet('brand')"><text>拼豆品牌</text><text class="parameter-value">{{ selectedBrandName }} ›</text></button>
          <button class="parameter-row" @click="openSheet('spec')"><text>色号规格</text><text class="parameter-value">{{ colorLimit }} 色 ›</text></button>
        </view>
        <button class="parameter-row merge-row" @click="openSheet('merge')"><text>颜色合并阈值</text><text class="parameter-value">{{ mergeLabel }} ›</text></button>
      </view>
      <button class="primary generate-button" :disabled="!photo || busy" @click="generate">
        {{ busy ? '正在生成…' : '✨ 生成拼豆图' }}
      </button>
      </template>
    </view>
    <view class="home-features">
      <text class="features-title">更多功能</text>
      <view class="feature-grid">
        <button v-for="(feature,i) in homeFeatures" :key="feature.name" class="feature-card" @click="openTool(i)">
          <text class="feature-icon" :class="'feature-icon-'+i">{{feature.icon}}</text>
          <text class="feature-name">{{feature.name}}</text>
          <text class="feature-description">{{feature.description}}</text>
        </button>
      </view>
      <text class="home-note">上传图片即可开始制作</text>
    </view>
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
          <template v-if="activeSheet === 'brand'">
            <button v-for="(brand,index) in beadBrands" :key="index" class="choice-card" :class="{'selected-choice':beadBrand === brand.id}" @click="chooseBrand(brand.id)"><text>{{brand.name}}</text><text class="choice-description">{{brandColors(brand.id).length}} 色</text></button>
          </template>
          <template v-else-if="activeSheet === 'spec'">
            <button v-for="option in colorSpecs" :key="option.value" class="choice-card" :class="{ 'selected-choice': colorLimit === option.value }" @click="colorLimit = option.value; closeSheet()">
              <text class="choice-title">{{ option.value }}色 <text v-if="option.value === brandColors(beadBrand).length" class="choice-badge">当前完整色库</text></text><text class="choice-description">{{ option.description }}</text>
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
      <!-- #ifdef MP-WEIXIN -->
      <canvas canvas-id="image-check" :style="{ width: checkSize.width + 'px', height: checkSize.height + 'px' }" />
      <!-- #endif -->
      <canvas canvas-id="sample" id="sample" :style="{ width: sampleSize.columns + 'px', height: sampleSize.rows + 'px' }" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShareAppMessage } from '@dcloudio/uni-app'
import { recordShareIntent } from '@/utils/share'
onShareAppMessage(() => {
  void recordShareIntent('studio')
  return { title: '来拼豆工坊，制作你的拼豆图纸', path: '/pages/index/index' }
})
import FloatingShare from '@/components/FloatingShare.vue'
import { computed, nextTick, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { convertPixels, beadBrands, brandColors } from '@/utils/pattern'
import { patternTemplates, templateColors, templateScale, type PatternTemplate } from '@/utils/templates'
import { activeTab, boardHeight, boardWidth, beadBrand, colorLimit, effectPreview, longest, mergeLevel, pendingTemplateId, photo, redoStack, result, selectedCells, sizingMode, undoStack, preview } from '@/stores/studio'
import { sourceTemplateId } from '@/stores/studio'

const homeFeatures = [
 {name:'文字拼豆',icon:'Aa',description:'输入文字生成图纸'},
 {name:'画豆图',icon:'✎',description:'手绘拼豆作品'},
 {name:'色号识别',icon:'⌕',description:'上传图片识别颜色'},
 {name:'打印',icon:'▤',description:'选择豆板打印尺寸'},
]
function openTool(mode: number) { uni.navigateTo({url: mode === 0 ? '/pages/text-beads/index' : mode === 1 ? '/pages/draw/index' : '/pages/tools/index?mode='+mode}) }
const sizePresets = [16, 26, 52, 78, 104, 128]
const widthDraft = ref(String(longest.value))
const heightDraft = ref(String(boardHeight.value))
const activeSheet = ref<'size' | 'spec' | 'merge' | 'brand' | ''>('')
const selectedBrandName = computed(() => beadBrands.find(item => item.id === beadBrand.value)?.name ?? 'MARD')
const colorSpecs = computed(() => {
 const total = brandColors(beadBrand.value).length
 return [total,...[264,221,144,120,96,72,48,24].filter(value => value < total)].map((value,index) => ({ value, description: index === 0 ? '完整品牌色库' : '精简色板，按完整色库抽取，不对应盒装套装' }))
})
function chooseBrand(id: string) { beadBrand.value=id; colorLimit.value=brandColors(id).length; closeSheet() }
const mergeOptions = [
  { value: 'none', label: '不合并', description: '保留所选色板，优先还原原图', threshold: 0 },
  { value: 'light', label: '轻度合并', description: '仅合并非常接近的颜色', threshold: 0.008 },
  { value: 'medium', label: '中度合并', description: '适度减少相近色号', threshold: 0.018 },
  { value: 'strong', label: '较强合并', description: '颜色种类较少', threshold: 0.035 },
  { value: 'strongest', label: '强力合并', description: '大幅减少颜色数量', threshold: 0.055 },
]
const mergeLabel = computed(() => mergeOptions.find(option => option.value === mergeLevel.value)?.label ?? '中度合并')
const sheetTitle = computed(() => ({ size: '选择豆板尺寸', spec: '选择色号规格', brand: '选择拼豆品牌', merge: '选择颜色合并阈值' }[activeSheet.value as 'size' | 'spec' | 'merge'] ?? ''))
const selectedDimensionText = computed(() => {
  const width = sizingMode.value === 'image' ? longest.value : boardWidth.value
  const height = sizingMode.value === 'image' ? imageHeightFor(width) : boardHeight.value
  return `${width}×${height}`
})
const busy = ref(false)
const checkingImage = ref(false)
const checkSize = ref({ width: 1, height: 1 })
const error = ref('')
const sampleSize = ref({ columns: 1, rows: 1 })
function clearPattern() {
  sourceTemplateId.value = ''
  result.value = undefined
  preview.value = ''
  effectPreview.value = ''
  error.value = ''
  undoStack.value = []
  redoStack.value = []
  selectedCells.value = []
  activeTab.value = 1
}

async function useTemplate(template: PatternTemplate) {
  const columns = template.width * templateScale
  const rows = template.height * templateScale
  sampleSize.value = { columns, rows }
  await nextTick()
  let pixels: Uint8ClampedArray
  try {
    pixels = await samplePhoto(template.sourceImage, columns, rows)
  } catch {
    const rgba: number[] = []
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
    pixels = new Uint8ClampedArray(rgba)
  }
  const converted = convertPixels(pixels, conversionOptions())
  const dimensions = { columns, rows }
  photo.value = undefined
  clearPattern()
  result.value = { ...dimensions, ...converted }
  sourceTemplateId.value = template.id
  activeTab.value = 0
  uni.navigateTo({ url: '/pages/result/index' })
}

onShow(() => {
  if (!pendingTemplateId.value) return
  const template = patternTemplates.find(item => item.id === pendingTemplateId.value)
  pendingTemplateId.value = ''
  if (template) void useTemplate(template)
})

function imageHeightFor(width: number, source = photo.value) {
  if (!source?.width || !source.height) return width
  return Math.min(128, Math.max(1, Math.round(width * source.height / source.width)))
}

function openSheet(sheet: 'size' | 'spec' | 'merge') {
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
    brand: beadBrand.value,
    paletteSize: colorLimit.value,
    mergeThreshold: mergeOptions.find(option => option.value === mergeLevel.value)?.threshold ?? 0,
  }
}

function choosePhoto() {
  if (busy.value) return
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
        success: async image => {
          try {
            // #ifdef MP-WEIXIN
            checkingImage.value = true
            const verdict = await checkImageSafety(path, image.width, image.height)
            if (verdict !== 'pass') {
              error.value = verdict === 'blocked' ? '图片含有违规信息，请更换图片。' : '暂时无法检测图片，请稍后重新选择。'
              return
            }
            // #endif
            photo.value = { path, width: image.width, height: image.height }
            if (sizingMode.value === 'image') heightDraft.value = String(imageHeightFor(Number(widthDraft.value) || longest.value))
            clearPattern()
          } catch {
            error.value = '暂时无法检测图片，请稍后重新选择。'
          } finally {
            checkingImage.value = false
            busy.value = false
          }
        },
        fail: () => {
          error.value = '无法读取这张图片，请选择另一张。'
          busy.value = false
        },
      })
    },
    fail: failure => {
      if (!failure.errMsg.includes('cancel')) error.value = '无法打开图片选择器，请检查权限后重试。'
    },
  })
}

function onUploadAreaClick() {
  if (!photo.value) choosePhoto()
}

function resetPhoto() {
  if (busy.value) return
  photo.value = undefined
  error.value = ''
  clearPattern()
}

// #ifdef MP-WEIXIN
async function checkImageSafety(path: string, width: number, height: number) {
  const scale = Math.min(1, 750 / Math.max(width, height))
  const dimensions = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
  checkSize.value = dimensions
  await nextTick()
  const canvasId = 'image-check'
  const ctx = uni.createCanvasContext(canvasId)
  ctx.setFillStyle('#ffffff')
  ctx.fillRect(0, 0, dimensions.width, dimensions.height)
  ctx.drawImage(path, 0, 0, dimensions.width, dimensions.height)
  const filePath = await new Promise<string>((resolve, reject) => {
    ctx.draw(false, () => uni.canvasToTempFilePath({
      canvasId, ...dimensions, destWidth: dimensions.width, destHeight: dimensions.height,
      fileType: 'jpg', quality: 0.85,
      success: image => resolve(image.tempFilePath), fail: reject,
    }))
  })
  return new Promise<string>((resolve, reject) => {
    uni.uploadFile({
      url: 'https://market.baozenan.online/admin-api/market/bead/image-check',
      filePath,
      name: 'media',
      timeout: 15000,
      success: response => {
        if (response.statusCode !== 200) {
          resolve('unavailable')
          return
        }
        try { resolve(JSON.parse(response.data).status) }
        catch (error) { reject(error) }
      },
      fail: reject,
    })
  })
}
// #endif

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

async function generate() {
  const input = photo.value
  if (!input || busy.value) return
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
    uni.navigateTo({ url: '/pages/result/index' })
  } catch {
    error.value = '生成图纸失败，请重试或更换图片。'
  } finally {
    busy.value = false
  }
}

</script>

<style scoped>
.tool-entry { display:grid; grid-template-columns:repeat(4,1fr); gap:7px; margin-bottom:14px; }.tool-entry button { font-size:12px; padding:10px 3px; color:#7651b3; background:white; border-radius:11px; }
.studio { max-width: 720px; padding: 20px 20px 24px; margin: auto; min-height: 100vh; box-sizing: border-box; }
.headline { display: block; font-size: clamp(24px, 5.9vw, 42px); font-weight: 800; line-height: 1.24; }
.period { color: #111111; }
.subtitle, .hint { display: block; color: #595959; font-size: 13px; line-height: 1.55; }
.subtitle { margin-top: 10px; }
.card { padding: 18px; border: 1px solid #e3e3e3; border-radius: 20px; background: white; }
.section-title { display: block; font-size: 17px; font-weight: 750; }
.upload { display: flex; align-items: center; gap: 11px; width: 100%; margin: 11px 0 17px; padding: 11px; min-height: 72px; border: 1px dashed #a5a5a5; border-radius: 13px; text-align: left; color: #252525; background: #f8f8f8; box-sizing: border-box; }
.upload:not(.has-photo) { min-height: 142px; justify-content: center; }
.upload-icon { display: grid; flex: none; place-items: center; width: 68px; height: 68px; border-radius: 18px; background: #e5e5e5; line-height: 1; font-size: 38px; color: #111111; }
.upload.has-photo { display: flex; flex-direction: column; align-items: stretch; gap: 10px; padding: 10px; }
.source-frame { position: relative; width: 100%; max-height: 230px; overflow: hidden; border-radius: 9px; background: #efefef; }
.source-thumbnail { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.upload.has-photo .upload-copy { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
.upload-title { display: block; font-size: 14px; font-weight: 700; }
.upload-copy { flex: 1; }
.setting-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 14px; font-weight: 700; }
.setting-label .hint { font-weight: 400; }
.options { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 8px 0 16px; }
.option, .save { margin: 0; padding: 8px 4px; font-size: 13px; line-height: 1.5; color: #111111; background: #f1f1f1; border: 1px solid transparent; border-radius: 9px; white-space: nowrap; }
.option.active { border-color: #111111; color: #111111; background: #e5e5e5; font-weight: 700; }
.primary { width: 100%; padding: 11px; border-radius: 11px; background: #111111; color: white; font-size: 15px; font-weight: 700; }
.primary[disabled] { background: #e5e5e5; color: #656565; }
.generate-hint { display: block; margin-top: 8px; color: #595959; font-size: 13px; text-align: center; }
.error { display: block; margin-top: 10px; color: #4a4a4a; font-size: 13px; }
.result { margin-top: 15px; }
.result-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.save { padding-inline: 10px; }
.result-page { padding-bottom: 12px; }
.result-topbar { display: flex; align-items: center; gap: 9px; min-height: 52px; margin-bottom: 10px; }
.back { flex: none; width: auto; margin: 0; padding: 7px 10px; color: #515151; background: #efefef; border-radius: 10px; font-size: 13px; }
.result-heading { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
.result-title { font-size: 18px; font-weight: 750; }
.result-subtitle { color: #7a7a7a; font-size: 11px; }
.result-share { flex: none; width: auto; margin: 0; padding: 8px 13px; color: #111111; background: #ededed; border-radius: 10px; font-size: 13px; }
.result-stage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 44vh; min-height: 280px; max-height: 520px; overflow: hidden; background: #ffffff; border: 1px solid #e4e4e4; border-radius: 15px; box-sizing: border-box; }
.source-image, .preview { display: block; width: 100%; height: 100%; }
.template-original-image { display: block; width: min(76%, 290px); height: 100%; filter: drop-shadow(0 8px 8px rgba(56, 56, 56, .14)); }
.result-stage.template-stage { height: auto; min-height: 0; aspect-ratio: 1; background: radial-gradient(ellipse at 50% 40%, #ffffff 26%, #e9e9e9 100%); }
.template-original { display: grid; max-width: min(76%, 290px); filter: drop-shadow(0 8px 8px rgba(56, 56, 56, .14)); }
.preview { display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; }
.pattern-image { display: block; width: 100%; height: 100%; }
.zoom-hint { position: absolute; right: 9px; bottom: 8px; padding: 6px 9px; color: #494949; background: rgba(255, 255, 255,.94); border: 1px solid rgba(71, 71, 71,.14); border-radius: 10px; font-size: 12px; }
.result-tabs { display: flex; gap: 5px; margin: 10px 0; padding: 4px; background: #eeeeee; border-radius: 12px; }
.result-tabs .tab { flex: 1; width: auto; min-width: 0; margin: 0; padding: 8px 4px; color: #6a6a6a; background: transparent; border-radius: 9px; font-size: 13px; }
.result-tabs .tab.selected { color: #111111; background: white; box-shadow: 0 2px 7px rgba(40, 40, 40, .1); font-weight: 700; }
.edit-panel { margin: 8px 0 12px; padding: 13px; background: white; border: 1px solid #eaeaea; border-radius: 14px; }
.edit-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; font-size: 14px; font-weight: 700; }
.edit-heading .hint { font-size: 11px; font-weight: 400; }
.edit-tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.tool { display: flex; width: auto; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-height: 62px; margin: 0; padding: 7px 3px; color: #4e4e4e; background: #f5f5f5; border: 1px solid transparent; border-radius: 10px; font-size: 11px; }
.tool.selected { color: #111111; background: #e9e9e9; border-color: #aaaaaa; font-weight: 700; }
.tool-icon { font-size: 18px; line-height: 1; }
.history-tools { display: flex; gap: 8px; margin-top: 9px; }
.history-button { flex: 1; margin: 0; padding: 8px; color: #515151; background: #ffffff; border: 1px solid #e4e4e4; border-radius: 9px; font-size: 12px; }
.history-button[disabled] { color: #aeaeae; background: #f9f9f9; }
.download { margin-top: 4px; }
.parameter-title { margin: 25px 4px 10px; font-size: 18px; font-weight: 800; }
.parameter-card { padding: 15px; }
.ratio-switch { display: flex; gap: 4px; padding: 4px; margin-bottom: 8px; background: #f0f0f0; border-radius: 10px; }
.ratio-switch button { flex: 1; width: auto; margin: 0; padding: 8px 4px; color: #686868; background: transparent; border-radius: 8px; font-size: 13px; }
.ratio-switch button.active { color: #111111; background: white; box-shadow: 0 2px 7px rgba(34, 34, 34, .1); font-weight: 700; }
.parameter-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; margin: 7px 0 0; padding: 12px; color: #303030; background: #f6f6f6; border-radius: 10px; font-size: 13px; text-align: left; }
.parameter-value { color: #111111; font-weight: 650; white-space: nowrap; }
.parameter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
.parameter-grid .parameter-row { gap: 4px; padding-inline: 8px; white-space: nowrap; font-size: 12px; box-sizing: border-box; }
.parameter-grid .palette-row { font-size: 11px; }
.generate-button { margin-top: 14px; padding: 14px 10px; border-radius: 14px; box-shadow: 0 7px 15px rgba(125, 125, 125, .22); background: linear-gradient(100deg, #111111, #111111); font-size: 16px; }
.sheet-mask { position: fixed; z-index: 50; inset: 0; display: flex; align-items: flex-end; justify-content: center; background: rgba(18, 18, 18, .48); }
.sheet-panel { width: 100%; max-width: 720px; max-height: 88vh; padding: 8px 20px calc(18px + env(safe-area-inset-bottom)); overflow: hidden; background: white; border-radius: 20px 20px 0 0; box-sizing: border-box; }
.sheet-handle { width: 34px; height: 4px; margin: 0 auto 13px; border-radius: 4px; background: #dcdcdc; }
.sheet-heading { display: flex; align-items: center; justify-content: space-between; min-height: 38px; margin-bottom: 12px; font-size: 17px; font-weight: 750; }
.sheet-close { width: auto; margin: 0; padding: 0 4px; color: #8d8d8d; background: transparent; font-size: 27px; font-weight: 300; line-height: 1; }
.size-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding-bottom: 13px; }
.size-option { width: auto; margin: 0; padding: 18px 3px; color: #363636; background: #f7f7f7; border: 1px solid transparent; border-radius: 11px; font-size: 14px; }
.size-option.active { color: #111111; background: #f7f7f7; border-color: #111111; }
.custom-size-heading { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 -20px; padding: 13px 20px 9px; border-top: 1px solid #eeeeee; font-size: 14px; font-weight: 700; }
.custom-size-heading .hint { color: #9e9e9e; font-size: 11px; font-weight: 400; }
.custom-size-inputs { display: flex; align-items: center; gap: 8px; }
.dimension-input { display: flex; flex: 1; align-items: center; gap: 7px; min-width: 0; padding: 9px 10px; color: #8b8b8b; background: #f7f7f7; border: 1px solid #e1e1e1; border-radius: 9px; font-size: 12px; }
.dimension-input input { width: 40px; flex: 1; min-width: 0; padding: 0; color: #323232; font-size: 17px; font-weight: 700; text-align: center; }
.dimension-input.readonly input { color: #a7a7a7; }
.dimension-times { color: #9f9f9f; }
.sheet-confirm { width: 100%; margin: 16px 0 0; padding: 13px; color: white; background: linear-gradient(100deg, #111111, #111111); border-radius: 10px; font-size: 16px; font-weight: 700; }
.sheet-options-scroll { max-height: 64vh; }
.choice-card { display: flex; flex-direction: column; gap: 6px; width: 100%; margin: 0 0 8px; padding: 15px; color: #363636; background: #f7f7f7; border: 1px solid transparent; border-radius: 11px; text-align: left; }
.choice-card.selected-choice { background: #f7f7f7; border-color: #111111; }
.choice-title { font-size: 14px; font-weight: 650; }
.choice-description { color: #9e9e9e; font-size: 12px; }
.choice-badge { margin-left: 5px; padding: 2px 5px; color: #111111; background: #f1f1f1; border-radius: 4px; font-size: 9px; font-weight: 500; }
.sheet-note { margin: 5px 2px 12px; color: #838383; font-size: 12px; line-height: 1.6; }
.preview-hint { text-align: center; margin-top: 5px; }
.materials-title { margin-top: 14px; }
.material { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid #eeeeee; font-size: 13px; }
.swatch { width: 28px; height: 23px; border: 1px solid #e8e8e8; border-radius: 6px; line-height: 23px; text-align: center; }
.color-name { flex: 1; }
.count { color: #616161; }
.privacy { display: block; text-align: center; color: #656565; font-size: 12px; margin-top: 17px; }
.canvas-area { position: fixed; left: -10000px; top: 0; pointer-events: none; }
.primary { background: #7651b3; }
.back { color: #5c4c69; background: #f2edf5; }
.result-share { color: #5f3c91; background: #f2eafa; }
.generate-button, .sheet-confirm { background: linear-gradient(100deg, #ff666b, #ff8b8d); }
.result-tabs .tab.selected { color: #5d398f; }
.tool.selected { color: #5d398f; background: #efe5fa; border-color: #bca0d8; }
.ratio-switch button.active { color: #ff696e; }
.parameter-value { color: #ff6d72; }
.size-option.active, .choice-card.selected-choice { color: #ff686d; background: #fff5f5; border-color: #ff7377; }
.choice-badge { color: #ff696e; background: #ffeded; }
.result-stage.template-stage { background: radial-gradient(ellipse at 50% 40%, #fff 26%, #f0e5fd 100%); }
.upload { gap: 14px; min-height: 112px; padding: 15px; color: #30243b; background: linear-gradient(135deg, #fffdfd, #fbf7ff); border: 1px dashed #cdbce0; border-radius: 16px; box-shadow: 0 4px 14px rgba(82, 43, 113, .06); }
.upload:not(.has-photo) { justify-content: center; }
.upload:active { transform: scale(.99); background: #f8f2fc; }
.upload[disabled] { opacity: .62; }
.upload-icon { width: 58px; height: 58px; color: #7651b3; background: #f0e8f8; border-radius: 17px; font-size: 34px; font-weight: 400; }
.upload-copy { display: flex; min-width: 0; flex-direction: column; gap: 5px; }
.upload-title { color: #34283e; font-size: 16px; font-weight: 700; }
.upload-hint { display: block; color: #85788d; font-size: 12px; line-height: 1.45; }
.upload.has-photo { gap: 11px; padding: 11px; background: #fff; border-style: solid; border-color: #e7dff0; }
.source-frame { border: 1px solid #eee7f3; border-radius: 12px; background: #f8f4fa; }
.upload.has-photo .upload-copy { align-items: center; }
.upload.has-photo .upload-hint { margin-right: auto; }
.image-actions { display: flex; gap: 10px; margin: -7px 0 16px; }
.image-action { flex: 1; margin: 0; padding: 10px 12px; border-radius: 10px; font-size: 13px; line-height: 1.4; }
.reset-image { color: #7651b3; background: #f4eef9; }
.replace-image { color: #fff; background: #ff777c; }
.image-action[disabled] { opacity: .6; }

.controls { padding: 0; border: 0; background: transparent; }
.upload:not(.has-photo) { flex-direction: column; min-height: 230px; margin: 0; padding: 28px 20px; gap: 18px; background: #fff; border: 0; border-radius: 20px; box-shadow: 0 6px 22px rgba(70,45,85,.05); text-align: center; }
.upload:not(.has-photo) .upload-icon { width: 76px; height: 76px; color: white; background: linear-gradient(135deg,#ff6b75,#ff9295); border-radius: 22px; font-size: 48px; box-shadow: 0 8px 18px rgba(255,107,117,.18); }
.upload:not(.has-photo) .upload-copy { flex: none; gap: 8px; }
.upload:not(.has-photo) .upload-title { font-size: 21px; }
.upload:not(.has-photo) .upload-hint { font-size: 13px; color: #999; }
.home-features { margin-top: 24px; }
.features-title { display: block; margin: 0 3px 14px; font-size: 20px; font-weight: 750; }
.feature-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
.feature-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 155px; margin: 0; padding: 20px 8px; background: white; border-radius: 18px; box-shadow: 0 4px 16px rgba(70,45,85,.04); line-height: 1.4; }
.feature-icon { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; color: white; font-size: 26px; background: #efb533; }
.feature-icon-1 { background: linear-gradient(135deg,#ff9867,#b7cc78); }.feature-icon-2 { background: linear-gradient(135deg,#8b8be9,#7651b3); }.feature-icon-3 { background: linear-gradient(135deg,#619ee8,#54c2c1); }
.feature-name { color: #30243b; font-size: 17px; font-weight: 700; }.feature-description { color: #999; font-size: 12px; }.home-note { display: block; margin: 26px 0 12px; color: #aaa; font-size: 12px; text-align: center; }
</style>
