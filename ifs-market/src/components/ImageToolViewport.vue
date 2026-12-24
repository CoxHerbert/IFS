<template>
  <view class="image-tool-viewport">
    <view v-if="selectable" class="sample-bar">
      <view class="lens"><canvas canvas-id="image-tool-lens" class="lens-canvas" /><view class="lens-cross horizontal" /><view class="lens-cross vertical" /></view>
      <view class="readout"><slot name="readout" /></view>
    </view>
    <view class="viewport-hint">{{ selectable ? '单指取色 · 双指拖动 / 缩放' : '拖动图片选择范围 · 双指缩放' }}<text>电脑可滚轮缩放</text></view>
    <view class="viewport-stage" :style="{height: side + 'px'}" @wheel.prevent="wheel">
      <canvas canvas-id="image-tool-view" class="image-tool-canvas" :style="{width:side+'px',height:side+'px'}"
        @touchstart.stop.prevent="touchStart" @touchmove.stop.prevent="touchMove" @touchend="touchEnd" @touchcancel="touchEnd"
        @mousedown="mouseDown" @mousemove="mouseMove" @mouseup="mouseEnd" @mouseleave="mouseEnd" />
      <view v-if="selectable && selection" class="cross horizontal" :style="{top:crossY+'px'}" />
      <view v-if="selectable && selection" class="cross vertical" :style="{left:crossX+'px'}" />
      <view v-if="selectable && selection" class="cross-dot" :style="{left:crossX+'px',top:crossY+'px'}" />
      <view v-if="!selectable" class="crop-guide"><view class="third one" /><view class="third two" /><view class="third three" /><view class="third four" /></view>
      <view v-if="loading" class="loading">正在加载图片…</view>
      <view v-if="error" class="loading">{{ error }}</view>
    </view>
    <view class="viewport-controls"><button :disabled="!ready" @click="zoom(.8)">− 缩小</button><button :disabled="!ready" @click="reset">居中 / 重置</button><button :disabled="!ready" @click="zoom(1.25)">＋ 放大</button></view>
    <canvas canvas-id="image-tool-export" class="export-canvas" :style="{width:exportSide+'px',height:exportSide+'px'}" />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { fitImage, zoomImage, imagePoint, rgbHex, type ImageTransform, type RGB } from '@/utils/image-tools'
const props = withDefaults(defineProps<{ source: string; selectable?: boolean; pan?: boolean }>(), { selectable: false, pan: false })
const emit = defineEmits<{ pick: [value: { x: number; y: number; rgb: RGB; hex: string }]; ready: []; error: [] }>()
const instance = getCurrentInstance()!.proxy!
const side = ref(300), exportSide = ref(1400), loading = ref(false), ready = ref(false), error = ref('')
const view = ref<ImageTransform>({ x: 0, y: 0, scale: 1 }), selection = ref<{x:number;y:number}>()
const crossX = computed(() => view.value.x + ((selection.value?.x || 0) + .5) * view.value.scale)
const crossY = computed(() => view.value.y + ((selection.value?.y || 0) + .5) * view.value.scale)
let image = { path: '', width: 1, height: 1 }, baseScale = 1, bounds = { left: 0, top: 0 }
let version = 0, alive = true, rendering = false, queued = false, renderWaiters: (() => void)[] = []
let sampleBusy = false, pendingSample: {x:number;y:number} | undefined, mouse = false, touchActive = false, gesture = false
type Position = {x:number;y:number}
let previous: Position[] = []
function draw() {
  if (!ready.value || !alive) return
  if (rendering) { queued = true; return }
  rendering = true
  const ctx = uni.createCanvasContext('image-tool-view', instance)
  ctx.setFillStyle('#e9e9eb'); ctx.fillRect(0, 0, side.value, side.value)
  ctx.drawImage(image.path, view.value.x, view.value.y, image.width * view.value.scale, image.height * view.value.scale)
  ctx.draw(false, () => {
    rendering = false
    if (!alive) return
    if (queued) { queued = false; draw() } else { renderWaiters.splice(0).forEach(resolve => resolve()) }
  })
}
function reset() { view.value = fitImage(image.width, image.height, side.value, side.value, !props.selectable); baseScale = view.value.scale; draw() }
function zoom(factor: number, x = side.value / 2, y = side.value / 2) {
  const scale = Math.max(baseScale * .25, Math.min(baseScale * 16, view.value.scale * factor))
  view.value = zoomImage(view.value, scale / view.value.scale, x, y); draw()
}
async function load() {
  const request = ++version; ready.value = false; selection.value = undefined; error.value = ''; pendingSample = undefined
  if (!props.source) return
  loading.value = true
  try {
    const info = await new Promise<UniApp.GetImageInfoSuccessData>((resolve, reject) => uni.getImageInfo({src: props.source, success: resolve, fail: reject}))
    if (!alive || request !== version) return
    image = { path: info.path, width: info.width, height: info.height }; ready.value = true; reset(); emit('ready')
    if (props.selectable) sample({ x: Math.floor(image.width / 2), y: Math.floor(image.height / 2) })
  } catch { if (request === version && alive) { error.value = '图片无法读取，请更换 JPG、PNG 或 WebP 图片'; emit('error') } }
  finally { if (request === version) loading.value = false }
}
function sample(point: Position) {
  selection.value = point; pendingSample = point
  if (sampleBusy || !ready.value) return
  sampleBusy = true; pendingSample = undefined
  const request = version, ctx = uni.createCanvasContext('image-tool-lens', instance)
  const sx = Math.max(0, point.x - 7), sy = Math.max(0, point.y - 7)
  const width = Math.min(14, image.width - sx), height = Math.min(14, image.height - sy)
  ctx.setFillStyle('#fff'); ctx.fillRect(0, 0, 112, 112)
  ctx.drawImage(image.path, sx, sy, width, height, 56 + (sx - point.x) * 8, 56 + (sy - point.y) * 8, width * 8, height * 8)
  // Read the original selected pixel, independent of the zoomed display interpolation.
  ctx.drawImage(image.path, point.x, point.y, 1, 1, 56, 56, 8, 8)
  ctx.draw(false, () => {
    if (!alive) return
    uni.canvasGetImageData({ canvasId: 'image-tool-lens', x: 60, y: 60, width: 1, height: 1,
      success: result => { if (request !== version) return; const rgb = Array.from(result.data.slice(0, 3)) as RGB; emit('pick', {...point, rgb, hex: rgbHex(rgb)}) },
      fail: () => { if (request === version) { error.value = '取色失败，请重新选择图片'; emit('error') } },
      complete: () => { sampleBusy = false; if (alive && pendingSample) sample(pendingSample) },
    }, instance)
  })
}
function pick(point: Position) {
  const selected = imagePoint(view.value, point.x, point.y, image.width, image.height)
  if (selected) sample(selected)
}
function measure(callback: () => void) {
  uni.createSelectorQuery().in(instance).select('.viewport-stage').boundingClientRect((rect: any) => {
    if (rect) bounds = { left: rect.left, top: rect.top }; callback()
  }).exec()
}
function positions(event: any): Position[] { return Array.from(event.touches || []).slice(0, 2).map((touch: any) => ({x:touch.clientX - bounds.left,y:touch.clientY - bounds.top})) }
function touchStart(event: any) {
  touchActive = true; mouse = false
  measure(() => { if (!touchActive) return; previous = positions(event); gesture = previous.length > 1; if (!gesture && props.selectable && !props.pan && previous[0]) pick(previous[0]) })
}
function move(points: Position[]) {
  if (!ready.value) return
  if (points.length > 1 && previous.length > 1) {
    gesture = true
    const distance = (p: Position[]) => Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)
    const mid = (p: Position[]) => ({x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2})
    const before = mid(previous), after = mid(points), oldDistance = distance(previous)
    if (oldDistance > 1) zoom(distance(points) / oldDistance, before.x, before.y)
    view.value.x += after.x - before.x; view.value.y += after.y - before.y; draw()
  } else if (points[0] && previous[0] && !gesture) {
    if (props.selectable && !props.pan) pick(points[0])
    else { view.value.x += points[0].x - previous[0].x; view.value.y += points[0].y - previous[0].y; draw() }
  }
  previous = points
}
function touchMove(event: any) { move(positions(event)) }
function touchEnd(event: any) { previous = positions(event); if (!previous.length) { touchActive = false; gesture = false } }
function mouseDown(event: any) {
  if (touchActive || (typeof event.button === 'number' && event.button !== 0)) return
  mouse = true; gesture = false
  const request = version
  measure(() => { if (request !== version || !alive) return; const p={x:event.clientX-bounds.left,y:event.clientY-bounds.top}; if (props.selectable && !props.pan) pick(p); if (mouse) previous = [p] })
}
function mouseMove(event: any) { if (mouse) move([{x:event.clientX-bounds.left,y:event.clientY-bounds.top}]) }
function mouseEnd() { mouse = false; if (!touchActive) previous = [] }
function wheel(event: any) { if (ready.value) measure(() => zoom(event.deltaY < 0 ? 1.12 : 1/1.12, event.clientX-bounds.left, event.clientY-bounds.top)) }
async function exportImage() {
  if (!ready.value) throw new Error('图片尚未就绪')
  if (rendering) await new Promise<void>(resolve => renderWaiters.push(resolve))
  const ctx = uni.createCanvasContext('image-tool-export', instance), ratio = exportSide.value / side.value
  ctx.setFillStyle('#fff'); ctx.fillRect(0, 0, exportSide.value, exportSide.value)
  ctx.drawImage(image.path, view.value.x * ratio, view.value.y * ratio, image.width * view.value.scale * ratio, image.height * view.value.scale * ratio)
  await new Promise<void>(resolve => ctx.draw(false, resolve))
  return new Promise<string>((resolve, reject) => uni.canvasToTempFilePath({canvasId:'image-tool-export',width:exportSide.value,height:exportSide.value,destWidth:exportSide.value,destHeight:exportSide.value,fileType:'png',success:r=>resolve(r.tempFilePath),fail:reject},instance))
}
function onResize() {
  uni.createSelectorQuery().in(instance).select('.image-tool-viewport').boundingClientRect(async (rect: any) => {
    if (!alive || !rect?.width) return
    const nextSide = Math.floor(rect.width), ratio = nextSide / side.value
    side.value = nextSide; baseScale *= ratio
    view.value = {x:view.value.x*ratio,y:view.value.y*ratio,scale:view.value.scale*ratio}
    await nextTick(); draw()
  }).exec()
}
onMounted(() => { uni.createSelectorQuery().in(instance).select('.image-tool-viewport').boundingClientRect(async (rect: any) => { if(rect?.width) side.value = Math.floor(rect.width); await nextTick(); await load() }).exec(); uni.onWindowResize(onResize) })
watch(() => props.source, () => { void nextTick().then(load) })
onBeforeUnmount(() => { alive = false; ++version; uni.offWindowResize(onResize) })
defineExpose({ exportImage, reset })
</script>

<style scoped>
.image-tool-viewport{width:100%}.sample-bar{display:flex;align-items:center;gap:16px;margin-bottom:24px}.lens{width:112px;height:112px;flex:none;position:relative;border-radius:16px;overflow:hidden;background:#eee}.lens-canvas{width:112px;height:112px}.readout{min-width:0;flex:1}.lens-cross,.cross{position:absolute;background:#ed7979;pointer-events:none}.horizontal{height:1px;left:0;right:0}.vertical{width:1px;top:0;bottom:0}.lens-cross.horizontal{top:60px}.lens-cross.vertical{left:60px}.viewport-stage{position:relative;width:100%;overflow:hidden;background:#e9e9eb;border-radius:14px;touch-action:none;user-select:none}.image-tool-canvas{display:block}.cross-dot{position:absolute;width:12px;height:12px;border:2px solid white;border-radius:50%;background:#ed7979;transform:translate(-50%,-50%);pointer-events:none}.viewport-hint{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#8b8491;margin:14px 0}.viewport-hint text{font-size:11px}.viewport-controls{display:flex;gap:10px;margin-top:14px}.viewport-controls button{flex:1;margin:0;padding:8px 2px;background:white;font-size:13px;line-height:1.6;border-radius:24px;color:#62586d}.crop-guide{position:absolute;inset:2px;border:3px solid #efbd39;pointer-events:none}.third{position:absolute;background:#efbd3977}.one,.two{top:0;bottom:0;width:1px}.one{left:33.333%}.two{left:66.666%}.three,.four{left:0;right:0;height:1px}.three{top:33.333%}.four{top:66.666%}.loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#eeeeeedd;color:#777;font-size:13px}.export-canvas{position:fixed;left:-10000px;top:0;pointer-events:none}
</style>
