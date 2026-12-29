<template>
  <main class="canvas-page">
    <header class="canvas-top"><router-link to="/" class="back">←　鸟岛首页</router-link><span>天空岛　·　画鸟</span><div class="top-actions"><router-link to="/fly" class="sky-link">看所有飞鸟　↗</router-link><button :disabled="saving" @click="loadMyBirds">我的作品</button></div></header>
    <section class="canvas-main"><div class="canvas-intro"><span>ONE LINE, ONE LITTLE WORLD</span><h1>给天空，画一只鸟。</h1><p>每一条线，都可以飞得很远。</p></div>
      <section class="paper" aria-label="全屏小鸟画板"><canvas ref="drawing" width="1000" height="620" aria-label="小鸟画板，使用鼠标或手指绘画" @pointerdown="startStroke" @pointermove="moveStroke" @pointerup="endStroke" @pointercancel="endStroke" @lostpointercapture="endStroke" /></section>
      <section class="toolbar"><div class="color-tools"><button v-for="color in colors" :key="color" class="swatch" :class="{chosen:ink===color}" :style="{background:color}" :aria-label="`画笔颜色 ${color}`" @click="ink=color"/><label>笔粗 <input v-model.number="weight" type="range" min="3" max="26" aria-label="画笔粗细"/></label></div><div class="actions"><button class="quiet" :disabled="!strokes.length" @click="undo">撤销</button><button class="quiet" :disabled="!strokes.length" @click="clear">重画</button><button class="example" @click="example">画只示例</button></div></section>
      <section class="submit-row"><div class="name-wrap"><label for="bird-name">这只鸟的名字</label><input id="bird-name" v-model="name" maxlength="32" placeholder="给它取个名字" @keydown.enter.prevent="submit"/><span>{{name.trim().length}} / 32</span></div><button class="publish" :disabled="saving || !strokes.length || !name.trim()" @click="submit">{{saving?'正在保存并放飞…':'保存画作，去看所有飞鸟　✧'}}</button></section>
      <p class="status" role="status">{{status}}</p>
    </section>
    <div v-if="dialog" class="dialog-backdrop" @click.self="dialog=false"><section class="dialog-card"><header><h2>我的小鸟</h2><button aria-label="关闭" @click="dialog=false">×</button></header><div v-if="!myBirds.length" class="dialog-empty">这里还没有作品，画好后保存并放飞吧。</div><article v-for="bird in myBirds" :key="bird.id" class="mine-row"><img :src="assetUrl(bird.imageUrl)" alt=""/><div><strong>{{bird.name}}</strong><p>♥ {{bird.likes}} 次喜欢</p></div><button @click="openBird(bird.id)">去天空</button></article></section></div>
  </main>
</template>
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { skyApi, type SkyBird } from '@/api/birds'
type Point={x:number;y:number};type Stroke={color:string;width:number;points:Point[]}
const router=useRouter(),drawing=ref<HTMLCanvasElement>(),colors=['#315f7e','#4387c0','#e38c6c','#d67896','#7e76b7','#439986','#e0a94d'],ink=ref(colors[0]),weight=ref(10),name=ref(''),strokes=ref<Stroke[]>([]),myBirds=ref<SkyBird[]>([]),saving=ref(false),dialog=ref(false),status=ref('用鼠标或手指画一只鸟，也可以从示例开始。')
let active:Stroke|undefined,pointer:number|undefined,resizeObserver:ResizeObserver|undefined
function redraw(){const ctx=drawing.value?.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,drawing.value!.width,drawing.value!.height);for(const stroke of strokes.value){ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();stroke.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();if(stroke.points.length===1){const p=stroke.points[0];ctx.beginPath();ctx.arc(p.x,p.y,stroke.width/2,0,Math.PI*2);ctx.fill()}}}
function point(e:PointerEvent):Point{const rect=drawing.value!.getBoundingClientRect();return{x:(e.clientX-rect.left)/rect.width*drawing.value!.width,y:(e.clientY-rect.top)/rect.height*drawing.value!.height}}
function startStroke(e:PointerEvent){if(pointer!==undefined||(e.pointerType==='mouse'&&e.button!==0))return;pointer=e.pointerId;drawing.value!.setPointerCapture(pointer);active={color:ink.value,width:weight.value,points:[point(e)]};strokes.value.push(active);redraw()}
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
function resize(){if(!drawing.value)return;const rect=drawing.value.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr)),sx=w/drawing.value.width,sy=h/drawing.value.height;if(w===drawing.value.width&&h===drawing.value.height)return;const scale=Math.min(sx,sy),offsetX=(w-drawing.value.width*scale)/2,offsetY=(h-drawing.value.height*scale)/2;for(const stroke of strokes.value){stroke.width*=scale;for(const p of stroke.points){p.x=p.x*scale+offsetX;p.y=p.y*scale+offsetY}}drawing.value.width=w;drawing.value.height=h;redraw()}
onMounted(()=>{try{const draft=JSON.parse(sessionStorage.getItem('sky-drawing-draft')||'null');if(draft&&Array.isArray(draft.strokes)){strokes.value=draft.strokes;name.value=draft.name||'';drawing.value!.width=draft.width;drawing.value!.height=draft.height;redraw()}}catch{}resizeObserver=new ResizeObserver(resize);resizeObserver.observe(drawing.value!);resize()});onBeforeUnmount(()=>{resizeObserver?.disconnect();try{sessionStorage.setItem('sky-drawing-draft',JSON.stringify({strokes:strokes.value,name:name.value,width:drawing.value?.width,height:drawing.value?.height}))}catch{}})
</script>
<style scoped>
.top-actions { display: flex; align-items: center; gap: 10px; }
.canvas-top .sky-link { padding: 6px 12px; border-radius: 16px; background: #edf4f5; color: #648092; font-size: 11px; }
.canvas-page { position: relative; min-height: 100dvh; height: 100dvh; overflow: auto; background: radial-gradient(ellipse at 50% 5%, #fff 0%, #f7fafb 48%, #edf3f5 100%); color: #3d5869; }
.canvas-top { position: sticky; z-index: 3; top: 0; height: 54px; display: flex; align-items: center; justify-content: space-between; padding: 0 max(25px, calc((100% - 1100px) / 2)); background: #ffffffc9; backdrop-filter: blur(12px); border-bottom: 1px solid #dfe9eb; font-size: 13px; letter-spacing: 2px; }
.canvas-top a { color: #567d91; text-decoration: none; letter-spacing: 0; }
.canvas-top button { padding: 6px 12px; border: 0; border-radius: 16px; background: #f0f5f6; color: #648092; }
.canvas-main { width: calc(100% - 32px); max-width: 1600px; margin: 0 auto; padding: 10px 0 14px; }
.canvas-intro span { font-size: 9px; letter-spacing: 3px; color: #8ba8b5; }
.canvas-intro h1 { margin: 5px 0 2px; font-size: 24px; font-weight: 550; letter-spacing: 2px; color: #456b80; }
.canvas-intro p { margin: 0 0 9px; font-size: 12px; color: #8ba0aa; }
.paper { overflow: hidden; border: 1px solid #d8e6e8; border-radius: 18px; background-color: #fcfdfd; background-image: radial-gradient(#d2e0e2 1px, transparent 1px); background-size: 16px 16px; box-shadow: 0 15px 45px #66899a12; }
.paper canvas { display: block; width: 100%; height: clamp(420px, 68vh, 760px); touch-action: none; cursor: crosshair; }
.toolbar, .submit-row { display: flex; align-items: center; justify-content: space-between; gap: 15px; }
.toolbar { padding: 9px 4px; }
.color-tools, .actions, .submit-buttons { display: flex; align-items: center; gap: 9px; }
.swatch { width: 24px; height: 24px; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px #d6e1e3; }
.swatch.chosen { box-shadow: 0 0 0 2px #678799; }
.color-tools label { margin-left: 10px; font-size: 12px; color: #718b99; }
.color-tools input { width: 80px; vertical-align: middle; accent-color: #638da4; }
.toolbar button, .submit-row button { font: inherit; }
.quiet, .example { border: 0; border-radius: 12px; background: transparent; padding: 7px 10px; color: #8097a2; font-size: 12px; }
.example { background: #edf3f4; color: #648596; }
.submit-row { padding-top: 9px; border-top: 1px solid #e3ebec; }
.name-wrap { display: grid; grid-template-columns: auto 175px auto; align-items: center; gap: 9px; }
.name-wrap label { font-size: 12px; color: #78919d; }
.name-wrap input { width: 100%; border: 1px solid #dae6e7; border-radius: 10px; padding: 10px 12px; background: #fff; color: #395668; font: inherit; outline: none; }
.name-wrap input:focus { border-color: #8db1bd; box-shadow: 0 0 0 3px #c7e0e74f; }
.name-wrap span { font-size: 10px; color: #a5b2b6; }
.fly-now, .publish { padding: 11px 16px; border-radius: 22px; font-size: 12px; }
.fly-now { border: 1px solid #d5e3e6; background: #fff; color: #5c8292; }
.publish { border: 0; background: linear-gradient(110deg, #638caa, #78a6ad); color: #fff; box-shadow: 0 5px 15px #7599a633; }
.status { margin: 8px 0 0; text-align: center; font-size: 11px; color: #91a6ae; }
button:disabled { opacity: .45; cursor: not-allowed; }
.dialog-backdrop { position: fixed; z-index: 10; inset: 0; display: grid; place-items: center; padding: 20px; background: #30485855; backdrop-filter: blur(4px); }
.dialog-card { width: min(480px, 100%); max-height: 75vh; overflow: auto; padding: 20px; border-radius: 20px; background: #fff; box-shadow: 0 20px 55px #2c4c6040; }
.dialog-card header { display: flex; align-items: center; justify-content: space-between; }
.dialog-card h2 { margin: 0; font-size: 18px; }
.dialog-card header button { border: 0; background: transparent; font-size: 24px; color: #8b9da4; }
.dialog-empty { padding: 35px 8px; text-align: center; color: #96a4a9; font-size: 13px; }
.mine-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid #edf0f1; }
.mine-row img { width: 56px; height: 48px; object-fit: contain; border-radius: 9px; background: #f4f8f8; }
.mine-row div { flex: 1; }
.mine-row strong { font-size: 13px; }
.mine-row p { margin: 4px 0 0; color: #9aa8ac; font-size: 11px; }
.mine-row > button { border: 0; border-radius: 16px; padding: 7px 12px; background: #edf4f5; color: #608493; font-size: 11px; }
@media (max-width: 640px) {
  .canvas-top { padding: 0 10px; font-size: 11px; letter-spacing: 1px; }
  .top-actions { gap: 4px; }
  .canvas-top button, .canvas-top .sky-link { padding: 6px 8px; }
  .canvas-main { width: calc(100% - 16px); padding-top: 7px; }
  .canvas-intro h1 { font-size: 21px; }
  .paper { border-radius: 12px; }
  .paper canvas { height: clamp(350px, 56vh, 600px); }
  .toolbar { gap: 4px; align-items: flex-start; flex-direction: column; padding: 9px 0; }
  .swatch { width: 23px; height: 23px; }
  .actions { align-self: flex-end; }
  .submit-row { align-items: stretch; flex-direction: column; gap: 10px; }
  .name-wrap { grid-template-columns: auto minmax(80px, 1fr) auto; }
  .status { padding-bottom: 10px; }
}
</style>
