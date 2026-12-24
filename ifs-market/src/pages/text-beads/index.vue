<template>
 <view class="text-page">
  <FloatingShare />
  <view class="card"><text class="heading">输入文字</text><view class="input-wrap"><input v-model="content" maxlength="20" placeholder="输入要生成的文字" /><text>{{Array.from(content).length}}/20</text></view></view>
  <view class="card"><text class="heading">豆板尺寸</text><view class="presets"><button v-for="item in presets" :key="item.join('x')" :class="{chosen:width===String(item[0])&&height===String(item[1])}" @click="width=String(item[0]);height=String(item[1])">{{item[0]}}×{{item[1]}}</button></view><view class="custom"><text>自定义：</text><input v-model="width" type="number" maxlength="3" /><text>×</text><input v-model="height" type="number" maxlength="3" /><text>豆</text></view></view>
  <view class="card"><text class="heading">文字样式</text>
   <view class="row"><text>文字颜色</text><view class="swatches"><button v-for="color in foregrounds" :key="color" :style="{background:color}" :class="{active:foreground===color}" :aria-label="color" @click="foreground=color" /></view></view>
   <view class="row"><text>背景颜色</text><view class="swatches"><button v-for="color in backgrounds" :key="color" :style="{background:color}" :class="{active:background===color}" :aria-label="color" @click="background=color" /></view></view>
   <view class="row"><text>字体</text><view class="choices"><button :class="{chosen:!serif}" @click="serif=false">黑体</button><button :class="{chosen:serif}" @click="serif=true">宋体</button></view></view>
   <view class="row"><text>字体粗细</text><view class="choices"><button :class="{chosen:!bold}" @click="bold=false">常规</button><button :class="{chosen:bold}" @click="bold=true">加粗</button></view></view>
  </view>
  <text v-if="error" class="error">{{error}}</text>
  <button class="generate" :disabled="!content.trim()||busy" @click="generate">{{busy?'正在生成…':'生成文字拼豆图'}}</button>
  <canvas canvas-id="text-beads" class="hidden" :style="{width:canvasWidth+'px',height:canvasHeight+'px'}" />
 </view>
</template>
<script setup lang="ts">
import {ref,nextTick} from 'vue'
import {onShareAppMessage} from '@dcloudio/uni-app'
import FloatingShare from '@/components/FloatingShare.vue'
import {convertPixels} from '@/utils/pattern'
import {result,photo,preview,effectPreview,sourceTemplateId,activeTab,undoStack,redoStack} from '@/stores/studio'
const content=ref(''),width=ref('26'),height=ref('26'),foreground=ref('#000000'),background=ref('#FFFFFF'),serif=ref(false),bold=ref(true),busy=ref(false),error=ref(''),canvasWidth=ref(26),canvasHeight=ref(26)
const presets=[[16,16],[26,26],[32,32],[50,10],[52,13],[64,16],[26,52],[32,64],[50,50]]
const foregrounds=['#000000','#D93645','#3E7DD3','#F96864'],backgrounds=['#FFFFFF','#202127','#FFFDE7','#E3F2FD','#FCE4EC']
async function generate(){
 const columns=Number(width.value),rows=Number(height.value)
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<8||rows<8||columns>128||rows>128){error.value='宽高请输入 8–128 之间的整数';return}
 if(!content.value.trim()||busy.value)return
 busy.value=true;error.value='';canvasWidth.value=columns;canvasHeight.value=rows
 try{
  await nextTick()
  const ctx=uni.createCanvasContext('text-beads'),characters=Array.from(content.value.trim())
  // Choose a wrapping layout that gives each character the largest readable cell size.
  let bestSize=0,bestColumns=characters.length
  for(let count=1;count<=characters.length;count++){
   const lineCount=Math.ceil(characters.length/count),fontSize=Math.floor(Math.min((columns-4)/count,(rows-4)/lineCount))
   if(fontSize>bestSize){bestSize=fontSize;bestColumns=count}
  }
  if(bestSize<5)throw new Error('文字较多，请增大豆板尺寸或减少文字')
  ctx.setFillStyle(background.value);ctx.fillRect(0,0,columns,rows)
  ctx.setFillStyle(foreground.value);ctx.font=`${bold.value?'bold ':''}${bestSize}px ${serif.value?'serif':'sans-serif'}`
  ctx.setTextAlign('center');ctx.setTextBaseline('middle')
  const lineCount=Math.ceil(characters.length/bestColumns)
  for(let line=0;line<lineCount;line++)ctx.fillText(characters.slice(line*bestColumns,(line+1)*bestColumns).join(''),columns/2,(rows-lineCount*bestSize)/2+(line+.5)*bestSize)
  await new Promise<void>(resolve=>ctx.draw(false,resolve))
  const pixels=await new Promise<Uint8ClampedArray>((resolve,reject)=>uni.canvasGetImageData({canvasId:'text-beads',x:0,y:0,width:columns,height:rows,success:r=>resolve(r.data),fail:reject}))
  const source=await new Promise<string>((resolve,reject)=>uni.canvasToTempFilePath({canvasId:'text-beads',width:columns,height:rows,destWidth:columns*8,destHeight:rows*8,success:r=>resolve(r.tempFilePath),fail:reject}))
  result.value={columns,rows,...convertPixels(pixels,{mergeThreshold:0})};photo.value={path:source,width:columns,height:rows};preview.value='';effectPreview.value='';sourceTemplateId.value='';activeTab.value=1;undoStack.value=[];redoStack.value=[]
  uni.navigateTo({url:'/pages/result/index'})
 }catch(failure){error.value=failure instanceof Error?failure.message:'生成失败，请重试'}finally{busy.value=false}
}
onShareAppMessage(()=>({title:'把喜欢的文字做成拼豆图',path:'/pages/text-beads/index'}))
</script>
<style scoped>
.text-page{padding:16px;max-width:720px;margin:auto;box-sizing:border-box}.card{padding:19px 16px;margin-bottom:14px;border-radius:18px;background:white}.heading{display:block;margin-bottom:17px;font-size:19px;font-weight:750;color:#29213c}.input-wrap{display:flex;align-items:center;padding:12px;background:#f7f7fa;border:1px solid #e4e1e6;border-radius:10px;gap:8px}.input-wrap input{flex:1;min-width:0;font-size:15px}.input-wrap text{color:#aaa;font-size:11px}.presets{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}button{margin:0;border-radius:10px;font-size:14px;line-height:1.5}.presets button{padding:13px 2px;color:#333;background:#f7f7f9;border:1px solid transparent;font-weight:650}.presets .chosen,.choices .chosen{color:#e7787d;background:#fff5f5;border:1px solid #e7787d}.custom{display:flex;align-items:center;gap:9px;margin-top:15px;padding-top:13px;border-top:1px dashed #eee;color:#888;font-size:13px}.custom input{width:48px;text-align:center;padding:8px;background:#f7f7f9;border:1px solid #ddd;border-radius:9px;color:#333;font-weight:700}.row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 0;border-bottom:1px solid #f2eff3;font-size:14px}.row:last-child{border:0;padding-bottom:0}.swatches,.choices{display:flex;gap:7px;align-items:center}.swatches button{width:27px;height:27px;padding:0;border-radius:50%;border:1px solid #e9e5e9}.swatches .active{outline:3px solid #f5c9ce;outline-offset:2px}.choices button{padding:7px 12px;background:#f7f7f9;color:#666;border:1px solid transparent}.generate{width:100%;padding:15px;color:white;background:linear-gradient(110deg,#ff737c,#ff9295);font-size:17px;font-weight:700;border-radius:14px}.generate[disabled]{background:#f6bfc3;color:#fff}.hidden{position:fixed;left:-10000px;top:0}.error{display:block;color:#b84850;font-size:12px;margin:8px 0}
</style>
