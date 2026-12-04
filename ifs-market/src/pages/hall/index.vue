<template><view class="page">
 <view class="switch"><view v-for="opt in kindOptions" :key="opt.value" :class="{selected:query.kind===opt.value}" @click="switchKind(opt.value)">{{opt.label}}大厅</view></view>
 <view class="panel filters"><view class="row"><input v-model="query.origin" placeholder="起运港" class="port" @confirm="search"/><wd-icon name="arrow-right" color="#9aaec5"/><input v-model="query.destination" placeholder="目的港" class="port" @confirm="search"/><wd-button size="small" @click="search"><wd-icon name="search" /></wd-button></view><view class="row secondary"><text class="link" @click="filterOpen=!filterOpen"><wd-icon name="filter"/> 筛选</text><text class="muted" @click="query.sort=query.sort==='price'?'':'price';search()">{{query.sort==='price'?'价格 ↑':'最新发布'}} <wd-icon name="arrow-down"/></text></view><view v-if="filterOpen" class="filter-fields"><input v-model="query.maxPrice" type="digit" class="input" placeholder="最高价格 USD"/><picker mode="date" :value="query.sailing" @change="query.sailing=$event.detail.value"><view class="input"><wd-icon name="calendar"/> {{query.sailing || '最早船期'}}</view></picker><view class="row"><wd-button plain size="small" @click="reset">重置</wd-button><wd-button size="small" @click="search">应用</wd-button></view></view></view>
 <view class="row"><text class="muted">{{total}} 条{{getKindLabel(query.kind)}}</text><text class="muted">USD / 柜</text></view>
 <view v-if="error" class="empty" @click="search"><wd-icon name="refresh" size="32px"/><view>加载失败，点击重试</view></view>
 <view v-else-if="!loading&&!rows.length" class="empty"><wd-icon name="search" size="44px"/><view>暂无匹配信息</view></view>
 <ListingCard v-for="item in rows" :key="item.id" :item="item"/>
 <view v-if="loading" class="empty">加载中…</view><view v-else-if="rows.length<total&&!error" class="empty link" @click="loadMore">加载更多 <wd-icon name="arrow-down"/></view>
 <view class="muted boundary">仅供信息联系 · 不提供订舱及收款</view><BottomNav active="hall"/>
</view></template>
<script setup lang="ts">
import {ref,reactive} from 'vue'
import {onLoad,onPullDownRefresh,onReachBottom} from '@dcloudio/uni-app'
import BottomNav from '@/components/BottomNav.vue'
import ListingCard from '@/components/ListingCard.vue'
import { marketApi } from '@/api/index'
import {loadKindDict,getKindLabel,getKindOptions} from '@/utils/market'
import type { Listing, ListingKind, ListingQuery } from '@/types/market'
const query=reactive<ListingQuery>({kind:'supply',origin:'宁波',destination:'',maxPrice:'',sailing:'',sort:'',pageNum:1,pageSize:20})
const rows=ref<Listing[]>([]),total=ref(0),loading=ref(false),error=ref(false),filterOpen=ref(false)
const kindOptions=ref(getKindOptions())
let sequence=0
async function load(append=false):Promise<void>{const seq=++sequence;loading.value=true;error.value=false;try{const r=await marketApi.listings(query);if(seq!==sequence)return;rows.value=append?[...rows.value,...r.rows]:r.rows;total.value=r.total}catch{if(seq===sequence){error.value=true;if(!append)rows.value=[];else query.pageNum=Math.max(1,(query.pageNum||1)-1)}}finally{if(seq===sequence)loading.value=false;uni.stopPullDownRefresh()}}
function search(){query.pageNum=1;load()}
function switchKind(kind:ListingKind){query.kind=kind;search()}
function reset(){Object.assign(query,{maxPrice:'',sailing:'',sort:''});search()}
function loadMore(){if(!loading.value&&rows.value.length<total.value){query.pageNum++;load(true)}}
onLoad(async()=>{await loadKindDict();kindOptions.value=getKindOptions();search()});onPullDownRefresh(search);onReachBottom(loadMore)
</script>
<style scoped>.switch{display:flex;background:#e9eef5;padding:8rpx;border-radius:18rpx;margin-bottom:24rpx}.switch>view{flex:1;text-align:center;padding:22rpx;font-size:29rpx;color:#6e839c}.switch .selected{background:white;border-radius:14rpx;color:#246bdb;font-weight:700;box-shadow:0 4rpx 10rpx #1b477a0a}.port{width:34%;font-size:29rpx;font-weight:600}.secondary{border-top:1px solid #edf1f5;margin-top:24rpx;padding-top:22rpx;font-size:25rpx}.filter-fields{display:flex;flex-direction:column;gap:18rpx;margin-top:24rpx}.boundary{text-align:center;margin:40rpx 0}</style>

