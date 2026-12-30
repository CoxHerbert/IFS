<template>
  <main class="sky-world" @pointermove="trackPointer" @pointerleave="leaveCard">
    <div class="sky-light" aria-hidden="true"><span class="sun-disc"/><span class="horizon-haze"/></div>
    <div class="cloud-layer" aria-hidden="true">
      <svg v-for="cloud in clouds" :key="cloud.id" class="drifting-cloud" :class="{'distant-cloud':cloud.distant}" :style="{'--top':cloud.top,'--size':cloud.size,'--duration':cloud.duration,'--delay':cloud.delay}" viewBox="0 0 360 150" focusable="false">
        <defs><linearGradient :id="'cloud-fill-'+cloud.id" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient></defs>
        <path d="M57 122c-24 0-38-13-38-31s16-32 36-32c7-28 27-44 54-40 18 2 31 14 37 31 11-12 25-17 39-14 21 3 34 16 39 35 8-5 17-7 26-6 20 2 33 16 34 33 20-6 42 0 45 13 4 17-15 22-38 22H65c-13 0-21-3-24-8" :fill="'url(#cloud-fill-'+cloud.id+')'"/>
      </svg>
    </div>
    <canvas ref="canvas" class="flight-canvas" aria-label="所有画作化成的小鸟正在天空飞翔，点击小鸟查看名字和点赞" @click="selectNearest"/>
    <nav class="sky-controls" aria-label="天空操作" @pointerenter="closeCard">
      <button class="sky-control" :disabled="loading" aria-label="刷新天空" title="刷新天空" @click="refresh">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17"/></svg>
      </button>
      <router-link class="sky-control" to="/draw" aria-label="画一只鸟" title="画一只鸟">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6L16 3ZM13 6l5 5M4 15l5 5"/></svg>
      </router-link>
    </nav>
    <Transition name="bird-card">
      <section v-if="selectedBird && hovered===selectedBird.id" class="bird-info" :style="cardPosition" @pointerenter="keepCard" @pointerleave="leaveCard">
        <span class="bird-name">{{selectedBird.name}}</span>
        <button class="like-button" :class="{liked:selectedBird.liked}" :disabled="likeBusy" :aria-label="selectedBird.liked?'取消点赞':'点赞'" @click="like(selectedBird)">{{selectedBird.liked?'♥':'♡'}} {{selectedBird.likes}}</button>
        <button class="close-card" aria-label="关闭小鸟信息" @click="closeCard">×</button>
      </section>
    </Transition>
    <div v-if="loading&&!birds.length" class="empty-message" role="status"><span class="loading-orbit"/>正在飞来…</div>
    <div v-else-if="!loading&&!error&&!birds.length" class="empty-message"><router-link to="/draw">画第一只鸟 ↗</router-link></div>
    <div v-if="error" class="sky-error" role="status">{{error}} <button @click="refresh">重试</button></div>
  </main>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { skyApi, type SkyBird } from '@/api/birds'
import { drawFlyingBird } from '@/utils/flight'
type Flyer=SkyBird & {image:HTMLImageElement;x:number;y:number;speed:number;size:number;phase:number;color:string;motion:number;opacity:number}
const canvas=ref<HTMLCanvasElement>(),birds=ref<Flyer[]>([]),selectedId=ref(0),hovered=ref(0),loading=ref(false),likeBusy=ref(false),error=ref('')
const selectedBird=computed(()=>birds.value.find(b=>b.id===selectedId.value))
const cardPosition=computed(()=>{const bird=selectedBird.value;if(!bird)return{};const viewportWidth=window.innerWidth,viewportHeight=window.innerHeight,birdX=bird.x*width,birdY=flightY(bird),left=Math.max(12,Math.min(viewportWidth-252,birdX-120)),top=birdY>120?birdY-85:birdY+bird.size*.62+14;return{left:left+'px',top:Math.max(64,Math.min(viewportHeight-150,top))+'px'}})
let width=1,height=1,frame=0,last=0,time=0,observer:ResizeObserver|undefined,likeTimer:number|undefined,focusId=0
const clouds=[
  {id:1,top:'12%',size:'27vw',duration:'145s',delay:'-22s',distant:false},
  {id:2,top:'34%',size:'18vw',duration:'205s',delay:'-125s',distant:true},
  {id:3,top:'67%',size:'31vw',duration:'175s',delay:'-76s',distant:false},
  {id:4,top:'7%',size:'16vw',duration:'225s',delay:'-165s',distant:true},
  {id:5,top:'49%',size:'21vw',duration:'190s',delay:'-170s',distant:true},
]
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
const palette=['#5287c8','#e38a75','#8a7abb','#57a58f','#d3a04f','#d8789d','#4e9bb6']
function resize(){if(!canvas.value)return;const r=canvas.value.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);width=r.width;height=r.height;canvas.value.width=Math.round(width*dpr);canvas.value.height=Math.round(height*dpr);canvas.value.getContext('2d')?.setTransform(dpr,0,0,dpr,0,0)}
function imageHref(path:string){const base=import.meta.env.DEV?'/api':(import.meta.env.VITE_API_BASE||'/api').replace(/\/$/,'');return new URL((path.startsWith('https://')||path.startsWith('http://'))?path:base+path,location.origin).href}
let nextPage=0,rotation:number|undefined,disposed=false,activeImages=0
const imageQueue:Array<{image:HTMLImageElement;href:string}>=[]
function enqueueImage(image:HTMLImageElement,href:string){imageQueue.push({image,href});pumpImages()}
function pumpImages(){while(!disposed&&activeImages<3&&imageQueue.length){const item=imageQueue.shift()!;activeImages++;let finished=false;const timer=window.setTimeout(()=>{done();item.image.src=""},15000);const done=()=>{if(finished)return;finished=true;clearTimeout(timer);item.image.onload=null;item.image.onerror=null;activeImages--;pumpImages()};item.image.onload=done;item.image.onerror=done;item.image.src=item.href}}
async function refresh(){if(loading.value||disposed)return;loading.value=true;error.value='';try{const page=await skyApi.flight(nextPage,focusId);if(disposed)return;imageQueue.length=0;const rows=page.focus?[page.focus,...page.rows.filter(b=>b.id!==page.focus!.id)].slice(0,12):page.rows;nextPage=page.hasMore?page.nextCursor:0;const old=new Map(birds.value.map(b=>[b.id,b]));birds.value=rows.slice(0,window.innerWidth<700?12:24).map((bird,i)=>{let image=old.get(bird.id)?.image||new Image();const href=imageHref(bird.imageUrl+'?size=flight');if(image.src!==href)enqueueImage(image,href);const previous=old.get(bird.id);const depth=.65+Math.random()*.35;return{...bird,liked:bird.liked??previous?.liked??false,image,x:previous?.x??(bird.id === focusId ? .5 : (old.size ? -.18-i*.055 : .06+i*.078)),y:previous?.y??(bird.id===focusId ? .5 : .15+((i*.618)%1)*.68),speed:previous?.speed??.018+depth*.018,size:previous?.size??Math.max(110,Math.min(200,width*.17))*depth,phase:previous?.phase??Math.random()*6.28,color:palette[i%palette.length],motion:previous?.motion??1,opacity:previous?.opacity??0}});if(selectedId.value&&!birds.value.some(b=>b.id===selectedId.value))selectedId.value=0}catch(e){error.value='天空暂时连不上，请重试'}finally{loading.value=false}}
function flightY(b:Flyer){return b.y*height+(reducedMotion.matches?0:Math.sin(time*.58+b.phase)*height*.025+Math.sin(time*.23+b.phase*2)*height*.018)}
function draw(now:number){const dt=last?Math.min((now-last)/1000,.05):0;last=now;if(!document.hidden)time+=dt;const ctx=canvas.value?.getContext('2d');if(ctx){ctx.clearRect(0,0,width,height);for(const b of birds.value){b.motion+=((b.id===hovered.value?0:1)-b.motion)*(1-Math.exp(-dt*5));if(!document.hidden&&!reducedMotion.matches){b.x+=b.speed*b.motion*dt*(1+.1*Math.sin(time*.7+b.phase));if(b.x>1.18){b.x=-.18;b.opacity=0}}const x=b.x*width,y=flightY(b),w=b.size,h=b.image.naturalWidth?w*b.image.naturalHeight/b.image.naturalWidth:w*.62;if(b.image.complete&&b.image.naturalWidth){b.opacity=Math.min(1,b.opacity+dt*1.6);ctx.save();ctx.globalAlpha=b.opacity;ctx.translate(x,y);if(!reducedMotion.matches)ctx.rotate((Math.cos(time*.58+b.phase)*.045+Math.cos(time*.23+b.phase*2)*.025)*b.motion);drawFlyingBird(ctx,b.image,0,0,w,h,time,b.phase,reducedMotion.matches);ctx.restore()}if(b.id===hovered.value){ctx.save();ctx.strokeStyle='rgba(255,255,255,.9)';ctx.setLineDash([]);ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,w*.62,h*.68,0,0,Math.PI*2);ctx.stroke();ctx.restore()}}}frame=requestAnimationFrame(draw)}
function findNearest(e:PointerEvent){let nearest:Flyer|undefined,distance=Infinity;const rect=canvas.value!.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top;for(const b of birds.value){if(!b.image.naturalWidth||b.opacity<.3)continue;const x=b.x*width,y=flightY(b),dist=Math.hypot(px-x,py-y);if(dist<Math.max(65,b.size*.7)&&dist<distance){nearest=b;distance=dist}}return nearest}
function trackPointer(e:PointerEvent){if(e.target instanceof Element&&e.target.closest('.bird-info, .sky-controls'))return;const nearest=findNearest(e);if(nearest){selectedId.value=nearest.id;hovered.value=nearest.id;if(likeTimer)clearTimeout(likeTimer)}else if(hovered.value)leaveCard()}
function selectNearest(e:PointerEvent){const bird=findNearest(e);if(bird){selectedId.value=bird.id;hovered.value=bird.id}}
function keepCard(){if(likeTimer)clearTimeout(likeTimer);hovered.value=selectedId.value}
function leaveCard(){if(likeTimer)clearTimeout(likeTimer);likeTimer=window.setTimeout(()=>{hovered.value=0;selectedId.value=0},650)}
function closeCard(){if(likeTimer)clearTimeout(likeTimer);hovered.value=0;selectedId.value=0}
async function like(bird:Flyer){if(likeBusy.value)return;likeBusy.value=true;const prior=bird.liked;bird.liked=!prior;bird.likes+=prior?-1:1;try{const result=await skyApi.like(bird.id);bird.likes=result.likes;bird.liked=result.liked}catch{bird.liked=prior;bird.likes+=prior?1:-1;message.error('点赞未成功，请重试')}finally{likeBusy.value=false}}
function heartbeatVisible(){if(document.hidden){cancelAnimationFrame(frame);last=0}else{cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(draw)}}
onMounted(()=>{observer=new ResizeObserver(resize);observer.observe(canvas.value!);resize();focusId=Number(new URLSearchParams(location.search).get('bird'))||0;void refresh();rotation=window.setInterval(()=>{if(!document.hidden&&!loading.value&&!hovered.value)void refresh()},45000);frame=requestAnimationFrame(draw);document.addEventListener('visibilitychange',heartbeatVisible)})
onBeforeUnmount(()=>{disposed=true;imageQueue.length=0;if(rotation)clearInterval(rotation);cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener('visibilitychange',heartbeatVisible);if(likeTimer)clearTimeout(likeTimer)})
</script>
<style scoped>
.sky-world{position:relative;isolation:isolate;width:100%;height:100dvh;overflow:hidden;background:radial-gradient(ellipse at 83% 14%,#fff4d670,transparent 43%),linear-gradient(180deg,#9cc9e4 0%,#c8e4ee 46%,#e9f0e9 79%,#faf3e5 100%);color:#426783}
.cloud-layer{position:absolute;z-index:0;inset:0;overflow:hidden;pointer-events:none}
.drifting-cloud{position:absolute;left:0;top:var(--top);width:clamp(140px,var(--size),430px);height:auto;opacity:.65;filter:blur(1.5px);will-change:transform;animation:cloud-drift var(--duration) linear var(--delay) infinite}
.distant-cloud{opacity:.35;filter:blur(3px)}
@keyframes cloud-drift{from{transform:translateX(calc(-100% - 50px))}to{transform:translateX(calc(100vw + 50px))}}
.flight-canvas{position:absolute;z-index:1;inset:0;width:100%;height:100%;touch-action:pan-y}
.sky-controls{position:absolute;z-index:3;right:max(22px,env(safe-area-inset-right));bottom:max(22px,env(safe-area-inset-bottom));display:flex;gap:5px;padding:6px;border:1px solid #ffffff9c;border-radius:32px;background:#f7fcff70;box-shadow:0 6px 28px #416c8212,inset 0 1px #ffffffc9;backdrop-filter:blur(18px)}
.sky-control{display:grid;place-items:center;width:40px;height:40px;padding:10px;border:1px solid transparent;border-radius:50%;background:transparent;color:#648496;backdrop-filter:blur(12px);cursor:pointer;transition:background .2s,color .2s,transform .2s,box-shadow .2s}
.sky-control:hover{background:#ffffffd9;color:#365c78;transform:translateY(-2px);box-shadow:0 3px 12px #486f8212}.sky-control:focus-visible,.like-button:focus-visible,.close-card:focus-visible{outline:2px solid #638caa;outline-offset:3px}
.sky-control svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.sky-control:disabled{opacity:.45;cursor:wait}
.bird-info{position:fixed;z-index:10;display:flex;align-items:center;gap:12px;width:240px;max-width:calc(100vw - 24px);padding:12px 14px;border:1px solid #ffffffcf;border-radius:20px;background:#fffffff0;box-shadow:0 12px 42px #426b8217,0 2px 6px #426b8208;backdrop-filter:blur(16px)}
.bird-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:#426783}
.like-button{flex:none;padding:5px 9px;border:0;border-radius:14px;background:#edf3f8;color:#52758d;font-size:12px;cursor:pointer}.like-button.liked{background:#fff0ed;color:#df7883}.like-button:disabled{opacity:.65;cursor:wait}
.close-card{padding:0 2px;border:0;background:transparent;color:#8b9eaa;font-size:20px;line-height:1;cursor:pointer}
.bird-card-enter-active,.bird-card-leave-active{transition:opacity .16s,transform .16s}.bird-card-enter-from,.bird-card-leave-to{opacity:0;transform:translateY(5px)}
.empty-message{position:absolute;inset:50% 0 auto;text-align:center;color:#7893a2;font-size:13px;pointer-events:none}.empty-message a{color:inherit;text-decoration:none;pointer-events:auto}
.sky-error{position:absolute;z-index:5;left:50%;top:24px;transform:translateX(-50%);padding:10px 15px;border-radius:12px;background:#ffffffed;color:#b66370;font-size:12px;white-space:nowrap}.sky-error button{margin-left:9px;color:#477392;border:0;background:transparent;cursor:pointer}
@media(max-width:700px){.drifting-cloud{width:clamp(140px,var(--size),240px);opacity:.5}.distant-cloud{opacity:.28}.drifting-cloud:nth-child(n+4){display:none}.sky-controls{right:16px;bottom:max(16px,env(safe-area-inset-bottom))}.bird-info{left:12px!important;right:12px;top:auto!important;bottom:78px;width:auto;max-width:none}.sky-error{max-width:calc(100vw - 24px);white-space:normal}}
@media(prefers-reduced-motion:reduce){.drifting-cloud{animation:none;will-change:auto;transform:translateX(12vw)}.drifting-cloud:nth-child(2n){transform:translateX(62vw)}.bird-card-enter-active,.bird-card-leave-active,.sky-control{transition:none}}

.sky-light{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.sun-disc{position:absolute;right:17%;top:13%;width:66px;height:66px;border-radius:50%;background:#fff9e4b0;box-shadow:0 0 65px 32px #fff6d94a,0 0 160px 85px #fff5df26;filter:blur(1px)}
.horizon-haze{position:absolute;left:-10%;right:-10%;bottom:-13%;height:42%;border-radius:50%;background:radial-gradient(ellipse,#fffdf29c,transparent 70%);filter:blur(24px)}
.empty-message{display:flex;flex-direction:column;align-items:center;gap:16px;letter-spacing:2px;font-size:12px;color:#61869b}
.loading-orbit{width:24px;height:24px;border:1px solid #ffffffa8;border-top-color:#6b94aa;border-radius:50%;animation:loading-turn 1.4s linear infinite}
@keyframes loading-turn{to{transform:rotate(360deg)}}
@media(max-width:700px){.sun-disc{right:14%;top:11%;width:48px;height:48px}.bird-info{bottom:88px}.sky-controls{padding:5px}}
@media(prefers-reduced-motion:reduce){.loading-orbit{animation:none}.sky-control:hover{transform:none}}
</style>
