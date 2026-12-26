<template>
  <view class="print-tool">
    <view class="title-row"><text class="tool-title">打印图纸</text><button v-if="step" class="back-button" :disabled="busy" @click="back">返回上一步</button></view>
    <text class="subtitle">按豆板实际尺寸生成 A4 打印图，裁剪后即可开始拼豆。</text>
    <template v-if="step===0">
      <view class="source-card"><view class="source-heading"><text>选择图纸来源</text><text class="source-status">{{source?'已选择图纸':'尚未选择'}}</text></view><view class="source-detail"><image v-if="source" :src="source" mode="aspectFit" class="source-thumb" /><view v-else class="source-placeholder">▧</view><view><text class="source-name">{{sourceTitle || '相册图纸'}}</text><text class="hint">选择下方尺寸后，进入裁剪预览</text></view></view><view class="button-row"><button class="orange" @click="choose">从相册选择</button><button class="light" @click="showHistory=!showHistory">{{showHistory?'收起图纸记录':'去看图纸记录'}}</button></view><button class="current-button" :disabled="!currentPreview" @click="useCurrent">使用当前生成的图纸</button></view>
      <view v-if="showHistory" class="source-card"><text class="section-title">本机作品记录</text><text v-if="!works.length" class="hint">暂无保存的作品，可从相册选择已下载的图纸。</text><button v-for="work in works" :key="work.id" :disabled="busy" class="work-button" @click="useWork(work)">{{work.title}} · {{work.columns}}×{{work.rows}}</button></view>
      <text class="section-title">选择豆板尺寸</text><button v-for="(item,index) in printBoards" :key="item.label" class="board-option" :class="{chosen:board===index}" :disabled="busy" @click="startCrop(index)"><text>{{item.label}}</text><text class="option-arrow">{{board===index?'✓':'›'}}</text></button>
    </template>
    <template v-else-if="step===1">
      <text class="step-title">01 / 拖动、缩放，选择图片范围</text><text class="hint">黄色方框内的内容会按正方形打印；缩小时空白区域将保留为白色。</text>
      <ImageToolViewport ref="cropper" :source="source" @ready="cropReady=true" @error="cropReady=false" />
      <view class="crop-details"><text>{{printBoards[board].label}}</text><text>原图比例保持不变</text></view><button class="next-button" :disabled="busy || !cropReady" @click="confirmCrop">{{busy?'正在裁剪…':'下一步 · A4 排版'}}</button>
    </template>
    <template v-else>
      <view class="preview-heading"><text class="step-title">{{step===2?'02 / A4 生成预览':'打印图已生成'}}</text><text class="hint">{{printBoards[board].label}}</text></view>
      <view class="paper"><image v-if="step===3" :src="generated" mode="scaleToFill" class="generated-image" /><template v-else><image :src="cropped" mode="scaleToFill" class="paper-art" :style="artStyle" /><view v-if="showGrid" class="paper-grid" :style="gridStyle" /></template></view>
      <template v-if="step===2"><view class="alignment-row"><button v-for="item in alignments" :key="item.id" :class="{active:alignment===item.id}" :disabled="busy" @click="alignment=item.id">{{item.label}}</button></view><view class="grid-setting"><text>叠加 {{printBoards[board].cells}}×{{printBoards[board].cells}} 豆格网线</text><switch :checked="showGrid" color="#e99a49" :disabled="busy" @change="toggleGrid" /></view><text class="hint">已有网格的图纸建议关闭叠加，避免重复线条。</text><button class="generate-button" :disabled="busy" @click="generate">{{busy?'正在生成高清 A4 图…':'生成打印图'}}</button></template>
      <template v-else><view class="button-row"><button class="orange" @click="saveImage">保存打印图</button><button class="light" @click="previewImage">放大查看</button></view>
        <!-- #ifdef H5 -->
        <button class="next-button" @click="browserPrint">打印 / 另存为 PDF</button>
        <!-- #endif -->
      </template>
      <view class="print-note"><text>打印设置：A4 纵向、实际大小 / 100%、关闭“适应纸张”和页眉页脚。</text><text>图案尺寸 {{printBoards[board].mm/10}}×{{printBoards[board].mm/10}}cm，单格约 {{(printBoards[board].mm/printBoards[board].cells).toFixed(2)}}mm。建议先用尺子核对尺寸。</text></view>
    </template>
    <canvas canvas-id="pattern-print-paper" class="hidden-canvas" style="width:2480px;height:3508px" />
    <canvas canvas-id="pattern-print-work" class="hidden-canvas" style="width:1400px;height:1400px" />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref } from 'vue'
import ImageToolViewport from './ImageToolViewport.vue'
import { preview as currentPreview } from '@/stores/studio'
import { convertPixels } from '@/utils/pattern'
import { printBoards, printPlacement, type PrintAlignment } from '@/utils/image-tools'
import { readPatternWorks } from '@/utils/patternWorks'
const instance=getCurrentInstance()!.proxy!
const source=ref(''),sourceTitle=ref(''),step=ref(0),board=ref(0),showHistory=ref(false),cropReady=ref(false),busy=ref(false),cropped=ref(''),generated=ref(''),showGrid=ref(false),alignment=ref<PrintAlignment>('center')
const cropper=ref<InstanceType<typeof ImageToolViewport>>()
const alignments: {id:PrintAlignment;label:string}[]=[{id:'center',label:'居中'},{id:'left',label:'靠左'},{id:'right',label:'靠右'},{id:'top',label:'靠上'},{id:'bottom',label:'靠下'}]
const placement=computed(()=>printPlacement(printBoards[board.value].mm,alignment.value))
const artStyle=computed(()=>({left:placement.value.x/210*100+'%',top:placement.value.y/297*100+'%',width:placement.value.size/210*100+'%',height:placement.value.size/297*100+'%'}))
const gridStyle=computed(()=>({...artStyle.value,backgroundSize:`${100/printBoards[board.value].cells}% ${100/printBoards[board.value].cells}%`}))
type Work={id:number|string;title:string;size?:number;columns:number;rows:number;cells:number[];colors?:{hex:string}[]}
function readWorks(): Work[]{
  let legacy:Work[]=[]
  try{const data=uni.getStorageSync('bead-works');if(Array.isArray(data))legacy=data.filter(w=>w&&Number.isInteger(w.size)&&w.size>0&&w.size<=256&&Array.isArray(w.cells)&&w.cells.length===w.size*w.size).map(w=>({...w,columns:w.size,rows:w.size}))}catch{}
  const saved:Work[]=readPatternWorks().filter(w=>Number.isInteger(w.pattern.columns)&&Number.isInteger(w.pattern.rows)&&w.pattern.columns>0&&w.pattern.rows>0&&w.pattern.cells.length===w.pattern.columns*w.pattern.rows).map(w=>({id:`pattern-${w.id}`,title:w.title,columns:w.pattern.columns,rows:w.pattern.rows,cells:w.pattern.cells,colors:w.pattern.colors}))
  return [...saved,...legacy].slice(0,50)
}
const works=ref<Work[]>(readWorks())
function toggleGrid(event: any){showGrid.value=event.detail.value}
function choose(){uni.chooseImage({count:1,sizeType:['original'],sourceType:['album'],success:r=>{source.value=r.tempFilePaths[0];sourceTitle.value='相册图纸';generated.value='';cropReady.value=false}})}
function useCurrent(){if(currentPreview.value){source.value=currentPreview.value;sourceTitle.value='当前生成的图纸';cropReady.value=false}}
function startCrop(index:number){board.value=index;if(!source.value){uni.showToast({title:'请先选择一张图纸',icon:'none'});return}cropReady.value=false;alignment.value='center';step.value=1}
async function confirmCrop(){if(busy.value||!cropReady.value)return;busy.value=true;try{cropped.value=await cropper.value!.exportImage();generated.value='';step.value=2}catch{uni.showToast({title:'裁剪失败，请重试',icon:'none'})}finally{busy.value=false}}
function back(){if(busy.value)return;if(step.value===3){step.value=2;generated.value=''}else if(step.value===2){step.value=1;cropReady.value=false}else step.value=0}
async function useWork(work:Work){
  if(busy.value)return;busy.value=true
  try{
    const palette=work.colors||convertPixels(new Uint8ClampedArray()).colors
    const columns=work.columns||work.size||1,rows=work.rows||work.size||1,ctx=uni.createCanvasContext('pattern-print-work',instance),cell=1400/Math.max(columns,rows),offsetX=(1400-columns*cell)/2,offsetY=(1400-rows*cell)/2
    ctx.setFillStyle('#fff');ctx.fillRect(0,0,1400,1400)
    work.cells.forEach((value,i)=>{const hex=palette[value]?.hex;if(value>=0&&hex&&/^#[0-9a-f]{6}$/i.test(hex)){ctx.setFillStyle(hex);ctx.fillRect(offsetX+i%columns*cell,offsetY+Math.floor(i/columns)*cell,cell+.1,cell+.1)}})
    await new Promise<void>(resolve=>ctx.draw(false,resolve))
    source.value=await new Promise<string>((resolve,reject)=>uni.canvasToTempFilePath({canvasId:'pattern-print-work',width:1400,height:1400,destWidth:1400,destHeight:1400,fileType:'png',success:r=>resolve(r.tempFilePath),fail:reject},instance))
    sourceTitle.value=work.title||'本机作品';showHistory.value=false
  }catch{uni.showToast({title:'作品读取失败，请更换图纸',icon:'none'})}finally{busy.value=false}
}
async function generate(){
  if(busy.value)return;busy.value=true
  try{
    await nextTick();const ctx=uni.createCanvasContext('pattern-print-paper',instance),p=placement.value
    const x=p.x/210*2480,y=p.y/297*3508,w=p.size/210*2480,h=p.size/297*3508
    ctx.setFillStyle('#fff');ctx.fillRect(0,0,2480,3508);ctx.drawImage(cropped.value,x,y,w,h)
    if(showGrid.value){const count=printBoards[board.value].cells;ctx.setStrokeStyle('rgba(50,50,50,0.35)');ctx.setLineWidth(1);ctx.beginPath();for(let i=0;i<=count;i++){ctx.moveTo(x+i/count*w,y);ctx.lineTo(x+i/count*w,y+h);ctx.moveTo(x,y+i/count*h);ctx.lineTo(x+w,y+i/count*h)}ctx.stroke()}
    await new Promise<void>(resolve=>ctx.draw(false,resolve))
    generated.value=await new Promise<string>((resolve,reject)=>uni.canvasToTempFilePath({canvasId:'pattern-print-paper',width:2480,height:3508,destWidth:2480,destHeight:3508,fileType:'png',success:r=>resolve(r.tempFilePath),fail:reject},instance))
    step.value=3
  }catch{uni.showToast({title:'生成失败，请重试',icon:'none'})}finally{busy.value=false}
}
function previewImage(){uni.previewImage({urls:[generated.value]})}
function saveImage(){
  // #ifdef H5
  const link=document.createElement('a');link.href=generated.value;link.download=`拼豆-A4-${printBoards[board.value].cells}格-${printBoards[board.value].mm}mm.png`;link.click()
  return
  // #endif
  // #ifndef H5
  uni.saveImageToPhotosAlbum({filePath:generated.value,success:()=>uni.showToast({title:'已保存到相册'}),fail:()=>uni.showModal({title:'未能保存图片',content:'请允许保存到相册，或在预览中长按保存。',showCancel:false,success:previewImage})})
  // #endif
}
// #ifdef H5
let printFrame: HTMLIFrameElement | undefined
function browserPrint(){
  if(!generated.value)return
  printFrame?.remove();const frame=document.createElement('iframe');printFrame=frame
  frame.style.cssText='position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0'
  frame.title='拼豆 A4 打印';document.body.appendChild(frame)
  const doc=frame.contentDocument;if(!doc){uni.showToast({title:'请保存图片后打印',icon:'none'});return}
  const style=doc.createElement('style');style.textContent='@page{size:A4 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;width:210mm;height:297mm}img{display:block;width:210mm;height:297mm;max-width:none;break-inside:avoid;print-color-adjust:exact;-webkit-print-color-adjust:exact}'
  doc.head.appendChild(style);doc.title='拼豆 A4 打印'
  const img=doc.createElement('img');img.alt='A4 拼豆打印图';img.onload=()=>{frame.contentWindow?.focus();frame.contentWindow?.print()};img.onerror=()=>uni.showToast({title:'打印加载失败，请下载后打印',icon:'none'});img.src=generated.value;doc.body.appendChild(img)
}
onBeforeUnmount(()=>printFrame?.remove())
// #endif
</script>

<style scoped>
.print-tool{padding:6px 0 25px}.title-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.tool-title{font-size:25px;font-weight:750;color:#302b34}.subtitle{display:block;font-size:13px;color:#8e858c;line-height:1.8;margin:12px 0 24px}.back-button{margin:0;padding:5px 12px;color:#a78b69;background:#fff;font-size:12px;line-height:1.8;border-radius:18px}.source-card{background:white;border-radius:18px;padding:18px;margin-bottom:24px}.source-heading{display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:700;gap:12px}.source-status{font-size:12px;color:#c69b5e;font-weight:400}.source-detail{display:flex;align-items:center;gap:14px;margin:18px 0}.source-thumb,.source-placeholder{width:68px;height:68px;border-radius:10px;background:#f6f4f1;flex:none}.source-placeholder{display:flex;align-items:center;justify-content:center;color:#dda051;font-size:33px}.source-name{display:block;font-size:17px;font-weight:650;margin-bottom:7px}.hint{display:block;color:#9e9694;font-size:12px;line-height:1.8}.button-row{display:flex;gap:12px;margin-top:18px}.button-row button{flex:1;margin:0;font-size:14px;padding:9px 5px;border-radius:30px;line-height:1.8}.orange{background:#e79a42;color:white}.light{color:#b38a4b;background:#fcf6ec}.current-button{font-size:12px;background:transparent;color:#b38a4b;padding:6px;line-height:1.8;margin:8px 0 0}.section-title{display:block;font-size:19px;font-weight:700;margin:22px 0 18px}.board-option{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;font-size:16px;padding:20px 17px;margin:14px 0;border:1px solid transparent;border-radius:15px;background:white;color:#706a65;line-height:1.8}.board-option.chosen{border-color:#e9c58a;background:#fffcf6}.option-arrow{color:#cfaa6a}.step-title{display:block;font-size:18px;font-weight:700;color:#39333a;margin-bottom:12px}.crop-details{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:15px 0;color:#a1958e;font-size:12px}.next-button{background:#27232c;color:#f5cd65;font-size:16px;border-radius:30px;padding:12px;margin:22px 0 10px}.preview-heading{margin:20px 0}.paper{width:100%;position:relative;aspect-ratio:210/297;background:white;box-shadow:0 10px 25px #58473518;overflow:hidden}.paper-art,.paper-grid{position:absolute}.paper-grid{background-image:linear-gradient(to right,#3335 1px,transparent 1px),linear-gradient(to bottom,#3335 1px,transparent 1px);box-sizing:border-box;border-right:1px solid #3335;border-bottom:1px solid #3335;pointer-events:none}.generated-image{width:100%;height:100%;position:absolute;inset:0}.alignment-row{display:flex;gap:7px;margin:20px 0}.alignment-row button{flex:1;line-height:1.8;font-size:13px;margin:0;padding:8px 2px;border-radius:20px;background:#fff;color:#8f8580;border:1px solid transparent}.alignment-row button.active{border-color:#e9b16c;color:#d0934a;background:#fff9ef}.grid-setting{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:#8f8580;margin:12px 0}.generate-button{border-radius:30px;background:linear-gradient(110deg,#efa35e,#ed7d7c);color:white;font-size:16px;padding:12px;margin-top:20px}.print-note{padding:15px;background:#fffaf2;border:1px solid #f4e9d9;border-radius:12px;margin-top:20px}.print-note text{display:block;font-size:12px;line-height:1.9;color:#b29877}.work-button{background:#f9f6f0;color:#a88960;font-size:13px;padding:10px;border-radius:10px;line-height:1.8}.hidden-canvas{position:fixed;left:-10000px;top:0;pointer-events:none}button[disabled]{opacity:.45}
</style>
