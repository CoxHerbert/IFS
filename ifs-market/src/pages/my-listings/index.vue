<template>
  <view class="page">
    <view v-if="!logged" class="panel"><wd-button block icon="user" @click="login">登录 / 注册</wd-button></view>
    <template v-else>
      <view class="row section-title">我的发布 <text class="muted">{{total}} 条</text></view>
      <view class="kind-tabs"><view v-for="opt in kindOptions" :key="opt.value" class="kind-tab" :class="{active:activeKind===opt.value}" @click="switchKind(opt.value)"><wd-icon :name="opt.value==='supply'?'layers':'goods'"/> {{opt.label}}</view></view>
      <view class="filter-row"><input v-model="filters.origin" class="filter-input" placeholder="起运港" confirm-type="search" @confirm="search"/><wd-icon name="arrow-right" color="#94a4b8"/><input v-model="filters.destination" class="filter-input" placeholder="目的港" confirm-type="search" @confirm="search"/><wd-button size="small" @click="search"><wd-icon name="search"/></wd-button></view>
      <view class="filter-row extra-filters"><picker :range="statusOptions" range-key="label" :value="statusIndex" @change="selectStatus"><view class="status-select"><wd-icon name="filter"/> {{selectedStatus.label}} <wd-icon name="arrow-down"/></view></picker><text class="muted" @click="resetFilters">重置</text></view>
      <view v-if="error" class="empty" @click="load">加载失败，点击重试</view>
      <view v-else-if="!loading&&!rows.length" class="empty"><wd-icon name="layers" size="40px"/><view>还没有发布信息</view></view>
      <ListingCard v-for="item in rows" :key="item.id" :item="item" mine>
        <view class="actions"><text class="pill">{{statusLabel[item.status]||item.status}}</text><view @click="edit(item)"><wd-icon name="edit" color="#246bdb" size="22px"/></view><view v-if="item.status==='active'||item.status==='pending'" @click="withdraw(item)"><wd-icon name="close-circle" color="#d95757" size="22px"/></view></view>
      </ListingCard>
      <view v-if="loading" class="empty">加载中…</view><view v-else-if="rows.length<total" class="empty link" @click="more">加载更多</view>
    </template>
    <BottomNav active="my-listings"/>
  </view>
</template>

<script setup lang="ts">
import {ref,reactive,computed} from 'vue'
import {onShow,onPullDownRefresh} from '@dcloudio/uni-app'
import BottomNav from '@/components/BottomNav.vue'
import ListingCard from '@/components/ListingCard.vue'
import {marketApi} from '@/api/index'
import {statusLabel,loadKindDict,getKindOptions} from '@/utils/market'
import pinia from '@/stores/index'
import { useAuthStore } from '@/stores/auth'
import type { DictOption, Listing, ListingStatus } from '@/types/market'

const auth = useAuthStore(pinia)
const logged=ref(false),rows=ref<Listing[]>([]),total=ref(0),loading=ref(false),error=ref(false)
const kindOptions=ref<DictOption[]>(getKindOptions()),activeKind=ref<'supply'|'demand'>('supply')
const filters=reactive({origin:'',destination:'',status:''})
const statusOptions: {label:string;value:''|ListingStatus}[]=[{label:'全部状态',value:''},{label:'展示中',value:'active'},{label:'待审核',value:'pending'},{label:'已下架',value:'withdrawn'},{label:'已驳回',value:'rejected'},{label:'已过期',value:'expired'}]
const selectedStatus=ref(statusOptions[0]!),statusIndex=computed(()=>Math.max(0,statusOptions.findIndex(item=>item.value===filters.status)))
let page=1
function login(){uni.navigateTo({url:'/pages/login/index'})}
async function load(append=false):Promise<void>{
  logged.value=auth.isLoggedIn
  if(!logged.value){uni.stopPullDownRefresh();return}
  if(loading.value)return
  loading.value=true;error.value=false;if(!append)page=1
  try{
    const result=await marketApi.mine({pageSize:20,pageNum:page,kind:activeKind.value,origin:filters.origin,destination:filters.destination,status:filters.status})
    rows.value=append?[...rows.value,...result.rows]:result.rows;total.value=result.total
  }catch{error.value=true;if(append)page--}finally{loading.value=false;uni.stopPullDownRefresh()}
}
function search():void{load()}
function switchKind(value:'supply'|'demand'):void{if(activeKind.value!==value){activeKind.value=value;load()}}
function selectStatus(event:{detail:{value:number|string}}):void{selectedStatus.value=statusOptions[Number(event.detail.value)]||statusOptions[0]!;filters.status=selectedStatus.value.value;load()}
function resetFilters(){filters.origin='';filters.destination='';filters.status='';selectedStatus.value=statusOptions[0];load()}
function more():void{if(!loading.value&&rows.value.length<total.value){page++;load(true)}}
function edit(item:Listing):void{uni.setStorageSync('market-edit',item);uni.reLaunch({url:'/pages/publish/index'})}
function withdraw(item:Listing):void{uni.showModal({title:'下架信息？',success:async({confirm})=>{if(confirm){try{await marketApi.withdrawListing(item.id);load()}catch{}}}})}
onShow(async()=>{await loadKindDict();kindOptions.value=getKindOptions();if(!kindOptions.value.some(item=>item.value===activeKind.value))activeKind.value=kindOptions.value[0]?.value||'supply';load()})
onPullDownRefresh(load)
</script>

<style scoped>
.section-title{font-size:32rpx;font-weight:700}.kind-tabs{display:flex;gap:16rpx;margin:22rpx 0 16rpx}.kind-tab{flex:1;display:flex;align-items:center;justify-content:center;gap:10rpx;background:#fff;border-radius:16rpx;padding:20rpx;font-size:27rpx;color:#6e839c}.kind-tab.active{background:#eaf2ff;color:#246bdb;font-weight:700}.filter-row{display:flex;align-items:center;gap:14rpx;background:#fff;border-radius:16rpx;padding:16rpx 20rpx;margin-bottom:12rpx}.filter-input{flex:1;min-width:0;font-size:25rpx}.extra-filters{justify-content:space-between;background:transparent;padding:8rpx 4rpx}.status-select{display:flex;align-items:center;gap:8rpx;color:#58708c;font-size:24rpx}
</style>

