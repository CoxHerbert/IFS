<template>
  <main ref="page" class="canvas-page" @keydown.esc="paletteOpen=false;publishDialog=false;dialog=false">
    <canvas ref="drawing" class="drawing-canvas" width="1000" height="620" aria-label="全屏小鸟画板，使用鼠标或手指绘画" @pointerdown="startStroke" @pointermove="moveStroke" @pointerup="endStroke" @pointercancel="endStroke" @lostpointercapture="endStroke" />
    <header class="canvas-top">
      <router-link to="/" class="back">← 首页</router-link>
      <div class="top-actions">
        <router-link to="/fly">看飞鸟 ↗</router-link>
        <button :disabled="saving" @click="loadMyBirds">我的作品</button>
        <button v-if="fullscreenSupported" class="fullscreen-button" :aria-label="isFullscreen?'退出全屏':'进入全屏'" :title="isFullscreen?'退出全屏':'进入全屏'" @click="toggleFullscreen">⤢</button>
        <button class="publish" :disabled="saving || !strokes.length" @click="openPublish">{{saving?'放飞中…':'放飞 ↗'}}</button>
      </div>
    </header>
    <div class="tools-dock">
      <section v-if="paletteOpen" class="palette-panel" aria-label="调色盘">
        <div class="palette-heading"><strong>调色盘</strong><button aria-label="关闭调色盘" @click="paletteOpen=false">×</button></div>
        <div class="palette-grid"><button v-for="color in colors" :key="color" class="swatch" :class="{chosen:ink===color}" :style="{background:color}" :aria-label="'画笔颜色 '+color" :aria-pressed="ink===color" @click="chooseColor(color)"/></div>
        <div class="custom-color"><label class="color-picker" :style="{background:ink}"><input type="color" :value="ink" aria-label="自定义画笔颜色" @input="onColorInput"/></label><label class="hex-label">HEX<input :value="ink.toUpperCase()" maxlength="7" spellcheck="false" aria-label="十六进制颜色" @change="applyHex" @keydown.enter.prevent="applyHex"/></label></div>
        <div v-if="recentColors.length" class="recent-colors"><span>最近使用</span><button v-for="color in recentColors" :key="color" class="swatch small" :style="{background:color}" :aria-label="'最近使用颜色 '+color" @click="chooseColor(color)"/></div>
      </section>
      <section class="toolbar" aria-label="绘画工具">
        <button class="palette-toggle" :aria-expanded="paletteOpen" @click="paletteOpen=!paletteOpen"><span class="current-ink" :style="{background:ink}"/>调色盘</button>
        <label class="brush-size"><span>笔粗</span><input v-model.number="weight" type="range" min="3" max="26" aria-label="画笔粗细"/><output>{{weight}}</output></label>
        <div class="actions"><button :disabled="!strokes.length" @click="undo">撤销</button><button :disabled="!strokes.length" @click="clear">重画</button><button @click="example">示例</button></div>
      </section>
    </div>
    <p class="screen-reader-status" role="status">{{status}}</p>
    <div v-if="publishDialog" class="dialog-backdrop" @click.self="!saving&&(publishDialog=false)">
      <section class="dialog-card publish-card" role="dialog" aria-modal="true" aria-labelledby="publish-title">
        <header><h2 id="publish-title">让它飞起来</h2><button :disabled="saving" aria-label="关闭放飞窗口" @click="publishDialog=false">×</button></header>
        <form @submit.prevent="submit"><label for="bird-name">给这只鸟取个名字</label><input id="bird-name" ref="nameInput" v-model="name" maxlength="32" placeholder="小鸟的名字" autocomplete="off"/><div class="name-count">{{name.trim().length}} / 32</div><button class="publish" :disabled="saving || !strokes.length || !name.trim()">{{saving?'正在放飞…':'保存并放飞 ↗'}}</button><p class="submit-status" role="status">{{status}}</p></form>
      </section>
    </div>
    <div v-if="dialog" class="dialog-backdrop" @click.self="dialog=false"><section class="dialog-card" role="dialog" aria-modal="true" aria-labelledby="works-title"><header><h2 id="works-title">我的小鸟</h2><button aria-label="关闭作品窗口" @click="dialog=false">×</button></header><div v-if="!myBirds.length" class="dialog-empty">这里还没有作品，画好后保存并放飞吧。</div><article v-for="bird in myBirds" :key="bird.id" class="mine-row"><img :src="assetUrl(bird.imageUrl)" alt=""/><div><strong>{{bird.name}}</strong><p>♥ {{bird.likes}} 次喜欢</p></div><button @click="openBird(bird.id)">去天空</button></article></section></div>
  </main>
</template>
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { skyApi, type SkyBird } from '@/api/birds'
type Point={x:number;y:number};type Stroke={color:string;width:number;points:Point[]}
const router=useRouter(),drawing=ref<HTMLCanvasElement>(),page=ref<HTMLElement>(),nameInput=ref<HTMLInputElement>(),paletteOpen=ref(false),publishDialog=ref(false),isFullscreen=ref(false),recentColors=ref<string[]>([]),colors=['#315f7e','#4387c0','#79b9df','#bddfea','#439986','#79bd94','#d2dba4','#e0a94d','#f4cd70','#f2b18b','#e38c6c','#d67896','#edb7cd','#7e76b7','#b8a7d6','#784f69','#593f37','#a47d63','#171d26','#687382','#b6bdc7','#e2e6eb','#f6eee0','#ffffff'],ink=ref(colors[0]),weight=ref(10),name=ref(''),strokes=ref<Stroke[]>([]),myBirds=ref<SkyBird[]>([]),saving=ref(false),dialog=ref(false),status=ref('用鼠标或手指画一只鸟，也可以从示例开始。')
const fullscreenSupported=typeof document.documentElement.requestFullscreen==='function'
function chooseColor(color:string){ink.value=color.toLowerCase();recentColors.value=[ink.value,...recentColors.value.filter(value=>value!==ink.value)].slice(0,6)}
function onColorInput(event:Event){chooseColor((event.target as HTMLInputElement).value)}
function applyHex(event:Event){const input=event.target as HTMLInputElement;let value=input.value.trim();if(!value.startsWith('#'))value='#'+value;if(/^#[0-9a-f]{3}$/i.test(value))value='#'+value.slice(1).split('').map(char=>char+char).join('');if(/^#[0-9a-f]{6}$/i.test(value))chooseColor(value);else message.info('请输入有效的 HEX 色值，例如 #4387C0');input.value=ink.value.toUpperCase()}
async function openPublish(){endStroke();paletteOpen.value=false;publishDialog.value=true;status.value='画好啦，取个名字就能放飞。';await nextTick();nameInput.value?.focus()}
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await page.value?.requestFullscreen()}catch{message.info('当前浏览器暂不支持全屏，可直接在画板绘画')}}
function fullscreenChanged(){isFullscreen.value=document.fullscreenElement===page.value}
let active:Stroke|undefined,pointer:number|undefined,resizeObserver:ResizeObserver|undefined
function redraw(){const ctx=drawing.value?.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,drawing.value!.width,drawing.value!.height);for(const stroke of strokes.value){ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();stroke.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();if(stroke.points.length===1){const p=stroke.points[0];ctx.beginPath();ctx.arc(p.x,p.y,stroke.width/2,0,Math.PI*2);ctx.fill()}}}
function point(e:PointerEvent):Point{const rect=drawing.value!.getBoundingClientRect();return{x:(e.clientX-rect.left)/rect.width*drawing.value!.width,y:(e.clientY-rect.top)/rect.height*drawing.value!.height}}
function startStroke(e:PointerEvent){paletteOpen.value=false;if(pointer!==undefined||(e.pointerType==='mouse'&&e.button!==0))return;pointer=e.pointerId;drawing.value!.setPointerCapture(pointer);active={color:ink.value,width:weight.value,points:[point(e)]};strokes.value.push(active);redraw()}
function moveStroke(e:PointerEvent){if(!active||e.pointerId!==pointer)return;active.points.push(point(e));redraw()}
function endStroke(e?:PointerEvent){if(e&&e.pointerId!==pointer)return;const id=pointer;active=undefined;pointer=undefined;if(id!==undefined&&drawing.value?.hasPointerCapture(id))drawing.value.releasePointerCapture(id)}
function clear(){endStroke();strokes.value=[];redraw()}
function undo(){endStroke();strokes.value.pop();redraw()}
function example(){clear();strokes.value=[[ [230,375],[300,315],[380,305],[455,255],[525,245],[570,200],[625,200],[670,240],[735,258],[675,280],[655,330],[595,370],[520,390],[440,380],[375,355],[300,390],[230,375] ],[ [455,340],[425,285],[380,225],[330,160],[400,180],[470,225],[525,275] ],[ [545,280],[575,200],[615,145],[630,208],[610,275] ],[ [630,245],[631,245] ] ].map(points=>({color:ink.value,width:weight.value,points:points.map(([x,y])=>{const canvas=drawing.value!,scale=Math.min(canvas.width/1000,canvas.height/620);return{x:(x-500)*scale+canvas.width/2,y:(y-310)*scale+canvas.height/2}})}));redraw();status.value='这只小鸟已经画好，给它取个名字吧。'}
function assetUrl(path:string){const base=import.meta.env.DEV?'/api':(import.meta.env.VITE_API_BASE||'/api').replace(/\/$/,'');return path.startsWith('http')?path:base+path}
function exportImage():Promise<File>{const canvas=drawing.value!;return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],`little-bird-${Date.now()}.png`,{type:'image/png'})):reject(new Error('无法生成画作')), 'image/png'))}
async function submit(){if(!name.value.trim()||!strokes.value.length||saving.value)return;saving.value=true;status.value='正在把小鸟送上天空…';try{const image=await exportImage();const result=await skyApi.submit(name.value,image);await router.push({path:'/fly',query:{bird:String(result.id)}})}catch{status.value='保存没有成功，请重试。'}finally{saving.value=false}}
async function loadMyBirds(){dialog.value=true;try{const page=await skyApi.mine(1,100);myBirds.value=page.rows}catch{message.error('作品读取失败')}}
function openBird(id:number){dialog.value=false;void router.push({path:'/fly',query:{bird:String(id)}})}
function resize(){if(!drawing.value)return;const rect=drawing.value.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1,2200/Math.max(1,rect.width),1500/Math.max(1,rect.height)),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr)),sx=w/drawing.value.width,sy=h/drawing.value.height;if(w===drawing.value.width&&h===drawing.value.height)return;const scale=Math.min(sx,sy),offsetX=(w-drawing.value.width*scale)/2,offsetY=(h-drawing.value.height*scale)/2;for(const stroke of strokes.value){stroke.width*=scale;for(const p of stroke.points){p.x=p.x*scale+offsetX;p.y=p.y*scale+offsetY}}drawing.value.width=w;drawing.value.height=h;redraw()}
onMounted(()=>{document.addEventListener('fullscreenchange',fullscreenChanged);try{const draft=JSON.parse(sessionStorage.getItem('sky-drawing-draft')||'null');if(draft&&Array.isArray(draft.strokes)){strokes.value=draft.strokes;name.value=draft.name||'';drawing.value!.width=draft.width;drawing.value!.height=draft.height;redraw()}}catch{}resizeObserver=new ResizeObserver(resize);resizeObserver.observe(drawing.value!);resize()});onBeforeUnmount(()=>{document.removeEventListener('fullscreenchange',fullscreenChanged);if(document.fullscreenElement===page.value)void document.exitFullscreen().catch(()=>{});resizeObserver?.disconnect();try{sessionStorage.setItem('sky-drawing-draft',JSON.stringify({strokes:strokes.value,name:name.value,width:drawing.value?.width,height:drawing.value?.height}))}catch{}})
</script>
<style scoped>
.canvas-page{position:fixed;inset:0;width:100%;height:100dvh;overflow:hidden;background:#fcfdfc;color:#426174}
.drawing-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:crosshair;background-image:radial-gradient(#d7e2e5 1px,transparent 1px);background-size:22px 22px}
.canvas-top{position:absolute;z-index:2;top:max(18px,env(safe-area-inset-top));left:22px;right:22px;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
.canvas-top>*{pointer-events:auto}.back,.top-actions{border:1px solid #e5ecebd9;border-radius:18px;background:#fffffff0;box-shadow:0 5px 24px #4261740a;backdrop-filter:blur(14px)}
.back{padding:11px 15px;font-size:12px;text-decoration:none;color:#688494}.top-actions{display:flex;align-items:center;gap:5px;padding:5px}
button,input,a{-webkit-tap-highlight-color:transparent}.top-actions a,.top-actions button,.toolbar button{padding:9px 12px;border:0;border-radius:12px;background:transparent;color:#688494;font:inherit;font-size:12px;text-decoration:none;white-space:nowrap;cursor:pointer}
.top-actions .fullscreen-button{font-size:22px;padding:4px 10px}.top-actions .publish,.publish{background:#638eaa;color:#fff;border:0;border-radius:12px;cursor:pointer}
.tools-dock{position:absolute;z-index:3;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100% - 24px)}
.toolbar{display:flex;align-items:center;gap:16px;padding:10px 12px;border:1px solid #e1e9e9;border-radius:22px;background:#fffffff2;box-shadow:0 8px 35px #42617412;backdrop-filter:blur(14px)}
.toolbar .palette-toggle{display:flex;align-items:center;gap:8px;padding:4px 8px}.current-ink{width:26px;height:26px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #d7e2e5}
.brush-size{display:flex;align-items:center;gap:8px;font-size:12px;color:#8096a2;white-space:nowrap}.brush-size input{width:90px;accent-color:#638eaa}.brush-size output{width:18px;font-size:11px;font-variant-numeric:tabular-nums}
.actions{display:flex;gap:2px;padding-left:10px;border-left:1px solid #e8eeef}.toolbar button:hover,.top-actions button:not(.publish):hover{background:#edf4f5}.toolbar button:disabled,button:disabled{opacity:.4;cursor:not-allowed}
.palette-panel{position:absolute;left:0;bottom:calc(100% + 12px);width:292px;max-width:calc(100vw - 24px);padding:18px;border:1px solid #e2ebec;border-radius:22px;background:#fffffff5;box-shadow:0 12px 45px #4261741c;backdrop-filter:blur(18px)}
.palette-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:15px}.palette-heading strong{font-size:13px;font-weight:550}.palette-heading button,.dialog-card header button{padding:0 4px;border:0;background:transparent;color:#8b9eaa;font-size:23px;cursor:pointer}
.palette-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:10px}.swatch{width:24px;height:24px;padding:0;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #dde5e7;cursor:pointer}.swatch.chosen{box-shadow:0 0 0 2px #648ca5}.swatch.small{width:20px;height:20px}
.custom-color{display:flex;align-items:center;gap:12px;margin-top:18px;padding-top:16px;border-top:1px solid #edf1f2}.color-picker{position:relative;display:block;flex:none;width:42px;height:36px;border-radius:10px;border:1px solid #dce5e7;overflow:hidden;cursor:pointer}.color-picker input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.hex-label{display:flex;align-items:center;gap:10px;font-size:10px;letter-spacing:1px;color:#8b9eaa}.hex-label input{width:132px;padding:9px 10px;border:1px solid #e0e8e9;border-radius:9px;color:#526e80;font:12px ui-monospace,monospace;outline:none;background:#f8fbfb}
.recent-colors{display:flex;align-items:center;gap:10px;margin-top:16px}.recent-colors span{font-size:10px;color:#97a9b2;margin-right:2px}
.dialog-backdrop{position:absolute;z-index:10;inset:0;display:grid;place-items:center;padding:20px;background:#30485844;backdrop-filter:blur(5px)}.dialog-card{width:min(480px,100%);max-height:85dvh;overflow:auto;padding:24px;border-radius:24px;background:#fff;box-shadow:0 20px 55px #2c4c6033}.dialog-card header{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}.dialog-card h2{margin:0;font-size:18px;font-weight:550;color:#426174}.publish-card{width:min(360px,100%)}.publish-card form>label{display:block;margin:20px 0 10px;font-size:12px;color:#8b9eaa}.publish-card input{width:100%;padding:12px;border:1px solid #dae6e7;border-radius:12px;background:#f9fbfc;outline:none;color:#426174;font:inherit;font-size:14px}.publish-card input:focus{border-color:#8db1bd}.name-count{text-align:right;margin:6px 0 18px;font-size:10px;color:#a2b1b9}.publish-card .publish{width:100%;padding:13px;font:inherit;font-size:13px}.submit-status{margin:12px 0 0;text-align:center;color:#91a6ae;font-size:11px}
.dialog-empty{padding:30px 0;text-align:center;color:#96a4a9;font-size:13px}.mine-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #edf0f1}.mine-row img{width:56px;height:48px;object-fit:contain;border-radius:9px;background:#f4f8f8}.mine-row div{flex:1}.mine-row strong{font-size:13px}.mine-row p{margin:4px 0 0;color:#9aa8ac;font-size:11px}.mine-row>button{border:0;border-radius:16px;padding:7px 12px;background:#edf4f5;color:#608493;font-size:11px;cursor:pointer}
.screen-reader-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #638eaa;outline-offset:3px}
@media(max-width:640px){.canvas-top{top:max(12px,env(safe-area-inset-top));left:12px;right:12px}.back{padding:11px 10px}.top-actions{gap:0}.top-actions a,.top-actions button{padding:9px 8px;font-size:11px}.top-actions .fullscreen-button{padding:4px 7px}.tools-dock{bottom:max(12px,env(safe-area-inset-bottom));width:calc(100% - 24px)}.toolbar{justify-content:space-between;gap:8px;padding:9px 8px;flex-wrap:wrap;border-radius:18px}.toolbar .palette-toggle{padding:3px 4px;font-size:11px}.brush-size{gap:4px;font-size:11px}.brush-size input{width:70px}.actions{padding-left:6px}.toolbar .actions button{padding:8px;font-size:11px}}
@media(max-width:390px){.brush-size input{width:55px}.brush-size output{display:none}.toolbar{gap:4px}.toolbar .actions button{padding:8px 6px}.actions{padding-left:4px}}
</style>
