<template>
  <view class="color-tool">
    <text class="tool-title">色号识别</text><text class="subtitle">放大图片，找到你想要的那一抹颜色。</text>
    <button v-if="!source" class="upload" @click="choose"><text class="camera">▧</text><text class="upload-title">点击上传图片</text><text>选择需要识别色号的图片</text></button>
    <template v-else>
      <view class="brand-row"><text>匹配品牌</text><picker :range="brands" range-key="name" :value="brandIndex" @change="brandIndex=Number($event.detail.value)"><view class="brand-picker">{{brands[brandIndex].name}} ▾</view></picker></view>
      <ImageToolViewport :source="source" selectable :pan="pan" @pick="selected=$event" @error="selected=undefined">
        <template #readout><template v-if="selected"><view class="hex-line"><view class="color-chip" :style="{background:selected.hex}" /><text class="hex">{{selected.hex}}</text></view><text class="rgb">RGB({{selected.rgb.join(', ')}})</text><text class="coordinates">坐标 ({{selected.x}}, {{selected.y}})</text><button class="copy-small" @click="copy(selected.hex)">复制 HEX</button></template><text v-else class="coordinates">点击图片开始取色</text></template>
      </ImageToolViewport>
      <view class="mode-row"><button :class="{active:!pan}" @click="pan=false">单指 / 鼠标取色</button><button :class="{active:pan}" @click="pan=true">单指 / 鼠标拖动</button></view>
      <template v-if="match && selected"><text class="section-title">{{brands[brandIndex].name}} 最接近色号</text><view class="match-card"><view class="match-chip" :style="{background:match.hex}" /><view class="match-detail"><text class="match-code">{{match.code}}</text><text class="coordinates">{{match.hex}}</text></view><button class="coral" @click="copy(match.code+' '+match.hex)">复制色号</button></view><text class="footnote">按图片颜色近似匹配；拍摄光线和屏幕显示可能影响结果，请以实物色卡为准。透明区域按白色背景取色。</text><button class="save-button" @click="save">保存取色记录</button></template>
      <button class="change-button" @click="choose">更换图片</button>
    </template>
    <view v-if="records.length" class="history"><view class="section-row"><text class="section-title">取色记录 · {{records.length}}</text><button class="clear-button" @click="clearRecords">清空</button></view><view v-for="item in records" :key="item.id" class="history-item"><view class="history-chip" :style="{background:item.hex}" /><view class="history-info"><text>{{item.brand}} · {{item.code}}</text><text class="coordinates">原色 {{item.hex}} · 色卡 {{item.matched}}</text></view><button class="copy-small" @click="copy(item.code+' '+item.matched)">复制</button></view></view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ImageToolViewport from './ImageToolViewport.vue'
import palettes from '@/utils/brand-palettes.json'
import { nearestColor, type RGB } from '@/utils/image-tools'
const brands = [{id:'mard',name:'MARD'},{id:'coco',name:'COCO'},{id:'manman',name:'漫漫'},{id:'panpan',name:'盼盼'}] as const
const source=ref(''), brandIndex=ref(0), pan=ref(false), selected=ref<{x:number;y:number;hex:string;rgb:RGB}>()
const match=computed(()=> selected.value ? nearestColor(selected.value.rgb, palettes[brands[brandIndex.value].id]) : undefined)
type RecordItem = {id:string;hex:string;brand:string;code:string;matched:string}
const storageKey='bead-color-records-v2'
function readRecords(): RecordItem[] { try { const data=uni.getStorageSync(storageKey); return Array.isArray(data) ? data.filter(item=>item && typeof item.id==='string' && /^#[0-9a-f]{6}$/i.test(item.hex) && /^#[0-9a-f]{6}$/i.test(item.matched) && typeof item.code==='string' && typeof item.brand==='string').slice(0,100) : [] } catch { return [] } }
const records=ref<RecordItem[]>(readRecords())
function choose(){uni.chooseImage({count:1,sizeType:['original'],sourceType:['album','camera'],success:r=>{selected.value=undefined;source.value=r.tempFilePaths[0];pan.value=false}})}
function copy(value:string){uni.setClipboardData({data:value,fail:()=>uni.showToast({title:'复制失败，请手动复制',icon:'none'})})}
function save(){if(!selected.value||!match.value)return;const next=[{id:Date.now()+'-'+Math.random().toString(36).slice(2,7),hex:selected.value.hex,brand:brands[brandIndex.value].name,code:match.value.code,matched:match.value.hex},...records.value].slice(0,100);try{uni.setStorageSync(storageKey,next);records.value=next;uni.showToast({title:'记录已保存'})}catch{uni.showToast({title:'存储空间不足，未保存',icon:'none'})}}
function clearRecords(){uni.showModal({title:'清空取色记录？',content:'此操作会删除本机保存的取色记录。',success:r=>{if(r.confirm){try{uni.removeStorageSync(storageKey);records.value=[]}catch{uni.showToast({title:'清空失败',icon:'none'})}}}})}
</script>

<style scoped>
.color-tool{padding:6px 0 24px}.tool-title{display:block;font-size:25px;font-weight:750;color:#302b34}.subtitle{display:block;font-size:13px;color:#99919b;margin:8px 0 25px}.upload{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;width:100%;min-height:250px;border:2px dashed #dedce3;border-radius:20px;background:#fff;color:#a09aa4;font-size:14px}.camera{font-size:43px;color:#ed8582}.upload-title{font-size:21px;color:#333;font-weight:700}.brand-row,.section-row{display:flex;justify-content:space-between;align-items:center;margin:20px 0;font-size:14px;color:#766d7c}.brand-picker{padding:10px 18px;border:1px solid #f0c7c7;border-radius:12px;color:#dd7a7b;background:#fff4f3;font-weight:700}.hex-line{display:flex;align-items:center;gap:8px}.color-chip{width:24px;height:24px;border:1px solid #ddd;border-radius:6px;flex:none}.hex{font-size:23px;font-weight:750;color:#29272b}.rgb{display:block;margin-top:5px;font-size:14px;color:#64616a}.coordinates{display:block;font-size:12px;color:#9a949e;line-height:1.8}.copy-small{display:inline-block;margin:5px 0 0;padding:4px 10px;font-size:12px;line-height:1.8;color:#9072b7;background:#f1eaf9;border-radius:7px}.mode-row{display:flex;gap:10px;margin-top:12px}.mode-row button{flex:1;font-size:12px;line-height:1.8;padding:8px 2px;border:1px solid #e2dce9;background:#fff;color:#908297;border-radius:10px}.mode-row .active{background:#f1eafa;border-color:#a88bd0;color:#7854ac}.section-title{display:block;margin:25px 0 14px;font-size:18px;font-weight:700;color:#333}.match-card{display:flex;align-items:center;gap:16px;padding:20px;background:white;border-radius:18px}.match-chip{width:62px;height:62px;border-radius:12px;border:2px solid #eee;flex:none}.match-detail{flex:1;min-width:0}.match-code{font-size:27px;font-weight:700;color:#302b34}.coral{font-size:13px;background:#eb8585;color:white;padding:12px;border-radius:14px;margin:0;line-height:1.8}.footnote{display:block;font-size:11px;line-height:1.8;color:#aaa0aa;margin:12px 0}.save-button{margin:18px 0;background:linear-gradient(110deg,#7285e5,#8054a5);color:white;font-size:16px;padding:10px;border-radius:13px}.change-button{background:#ed8585;color:white;border-radius:30px;font-size:14px;padding:8px}.section-row .section-title{margin:0}.clear-button{margin:0;padding:4px 12px;line-height:1.8;font-size:12px;color:#a48595;background:#fff}.history-item{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding:12px;background:#fff;border-radius:12px}.history-chip{width:34px;height:34px;border:1px solid #eee;border-radius:8px;flex:none}.history-info{flex:1;min-width:0;font-size:13px;color:#555}.history-info .coordinates{font-size:10px}
</style>
