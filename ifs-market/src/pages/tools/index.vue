<template>
 <view class="tools">
    <FloatingShare />
  <view class="tabs"><button v-for="(name,i) in names" :key="name" :class="{active:mode===i}" @click="mode=i">{{name}}</button></view>
  <view v-if="mode===0" class="card">
   <input v-model="text" maxlength="20" placeholder="输入要生成的文字（最多20字）" />
   <view class="row"><text>字体</text><picker :range="['黑体','宋体']" @change="serif=Number($event.detail.value)===1"><text>{{serif?'宋体':'黑体'}} ›</text></picker><switch :checked="bold" @change="bold=$event.detail.value" /><text>加粗</text></view>
   <button @click="makeText">生成文字拼豆图</button>
  </view>
  <view v-if="mode===1" class="card">
   <input v-model="title" placeholder="作品名称" />
   <view class="row"><button @click="tool='pen'">画笔</button><button @click="tool='erase'">擦除</button><button @click="tool='fill'">填充</button><button @click="tool='pick'">取色</button></view>
   <view class="grid" :style="{gridTemplateColumns:`repeat(${size},1fr)`}"><view v-for="(cell,i) in cells" :key="i" :style="{background:cell<0?'#fff':colors[cell].hex}" @click="paint(i)" /></view>
   <view class="row"><button @click="cells=Array(size*size).fill(-1)">清空</button><button @click="saveWork">保存作品</button><button @click="exportWork">导出图纸</button></view>
   <text>作品历史</text><view v-for="work in history" :key="work.id" class="row"><button @click="loadWork(work)">{{work.title}}</button><button @click="deleteWork(work.id)">删除</button></view>
  </view>
  <ColorRecognitionTool v-if="mode===2" />
  <PatternPrintTool v-if="mode===3" />
  <view v-if="mode<2" class="card">
   <view class="row">豆板尺寸<picker :range="sizes" @change="resize(Number(sizes[Number($event.detail.value)]))"><text>{{size}} × {{size}} ›</text></picker></view>
   <text>选择颜色</text><view class="palette"><view v-for="(color,i) in colors" :key="color.code" :class="{selected:ink===i}" :style="{background:color.hex}" @click="ink=i" /></view>
  </view>
  <canvas canvas-id="work-tools" class="hidden" :style="{width:canvasWidth+'px',height:canvasHeight+'px'}" />
 </view>
</template>
<script setup lang="ts">
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { recordShareIntent } from '@/utils/share'
onShareAppMessage(() => {
  void recordShareIntent('tools')
  return { title: '来拼豆工坊，制作你的拼豆图纸', path: '/pages/studio/index' }
})
import FloatingShare from '@/components/FloatingShare.vue'
import ColorRecognitionTool from '@/components/ColorRecognitionTool.vue'
import PatternPrintTool from '@/components/PatternPrintTool.vue'
import { ref, nextTick, watch } from 'vue'
import {convertPixels} from '@/utils/pattern'
import {result,preview,activeTab,sourceTemplateId} from '@/stores/studio'
const names=['文字拼豆','画豆图','色号识别','打印'],mode=ref(0),text=ref(''),title=ref(''),serif=ref(false),bold=ref(true),size=ref(26),sizes=['16','26','32','50','52','64'],ink=ref(5),tool=ref('pen'),cells=ref<number[]>(Array(676).fill(-1)),colors=convertPixels(new Uint8ClampedArray()).colors,canvasWidth=ref(512),canvasHeight=ref(512);
type Work={id:number,title:string,size:number,cells:number[]};const history=ref<Work[]>(uni.getStorageSync('bead-works')||[])
onLoad(options => { mode.value = Math.min(3, Math.max(0, Math.floor(Number(options?.mode) || 0))) })
watch(mode, value => uni.setNavigationBarTitle({title:names[value]}), {immediate:true})
function resize(n:number){size.value=n;cells.value=Array(n*n).fill(-1)}
function paint(i:number){if(tool.value==='pick'){if(cells.value[i]>=0)ink.value=cells.value[i];return}const value=tool.value==='erase'?-1:ink.value;if(tool.value==='fill'){const old=cells.value[i];if(old===value)return;const stack=[i];while(stack.length){const p=stack.pop()!;if(cells.value[p]!==old)continue;cells.value[p]=value;const x=p%size.value,y=Math.floor(p/size.value);if(x)stack.push(p-1);if(x<size.value-1)stack.push(p+1);if(y)stack.push(p-size.value);if(y<size.value-1)stack.push(p+size.value)}}else cells.value[i]=value}
function saveWork(){const work={id:Date.now(),title:title.value||'未命名作品',size:size.value,cells:[...cells.value]};history.value.unshift(work);uni.setStorageSync('bead-works',history.value.slice(0,30));uni.showToast({title:'作品已保存'})}
function loadWork(w:Work){size.value=w.size;cells.value=[...w.cells];title.value=w.title}
function deleteWork(id:number){history.value=history.value.filter(w=>w.id!==id);uni.setStorageSync('bead-works',history.value)}
function publish(data:number[]){const counts=colors.map(()=>0);data.forEach(i=>{if(i>=0)counts[i]++});result.value={columns:size.value,rows:size.value,cells:data,colors:colors.map((c,i)=>({...c,count:counts[i]})),total:counts.reduce((a,b)=>a+b,0)};preview.value='';sourceTemplateId.value='';activeTab.value=1;uni.navigateTo({url:'/pages/result/index'})}
function exportWork(){publish([...cells.value])}
async function makeText(){if(!text.value.trim())return;canvasWidth.value=size.value;canvasHeight.value=size.value;await nextTick();const ctx=uni.createCanvasContext('work-tools');ctx.clearRect(0,0,size.value,size.value);ctx.setFillStyle(colors[ink.value].hex);ctx.font=`${bold.value?'bold ':''}${Math.max(5,Math.floor(size.value/Math.max(2,text.value.length)))}px ${serif.value?'serif':'sans-serif'}`;ctx.setTextAlign('center');ctx.setTextBaseline('middle');ctx.fillText(text.value,size.value/2,size.value/2);ctx.draw(false,()=>uni.canvasGetImageData({canvasId:'work-tools',x:0,y:0,width:size.value,height:size.value,success:r=>publish(convertPixels(r.data).cells),fail:()=>uni.showToast({title:'文字生成失败',icon:'none'})}))}
</script>
<style scoped>
.tools{padding:18px;max-width:720px;margin:auto}.tabs,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.card{background:white;padding:16px;border-radius:16px;margin-bottom:14px}button{font-size:13px;color:#7651b3;background:#f2eafa;border-radius:10px;margin:6px 0;padding:9px}input{background:#f7f5f9;padding:13px;border-radius:10px;margin-bottom:15px}.grid{display:grid;width:100%;aspect-ratio:1;border:1px solid #bbb}.grid>view{border-right:1px solid #ddd;border-bottom:1px solid #ddd;aspect-ratio:1}.palette{display:flex;flex-wrap:wrap;gap:9px;margin-top:12px}.palette>view{width:28px;height:28px;border-radius:50%;border:1px solid #ccc}.palette>.selected{outline:3px solid #7651b3}.sample{width:300px;height:300px;max-width:100%;background:#eee}.hidden{position:fixed;left:-10000px;top:0}.print-preview{width:100%;height:300px}text{font-size:13px;color:#675b70}
</style>
