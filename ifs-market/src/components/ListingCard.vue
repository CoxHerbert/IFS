<template>
 <view class="card">
  <view class="row"><view class="route">{{item.origin}} <text class="arrow">→</text> {{item.destination}}</view><DictEcho dict-type="market_listing_kind" :value="item.kind" /></view>
  <view class="row price-row"><view><text class="price">{{item.price==null?'面议':'$'+Number(item.price).toLocaleString()}}</text><text class="muted"> / {{item.container}}</text></view><text class="quantity">{{item.quantity}} × {{item.container}}</text></view>
  <view class="meta"><text><wd-icon name="calendar" /> {{item.sailing || '船期待定'}}</text><text>{{item.carrier || '船公司不限'}}</text></view>
  <view v-if="item.note" class="note">{{item.note}}</view>
  <view class="muted expiry">有效至 {{item.expires}}</view>
  <view class="footer row"><view><view class="company"><wd-icon v-if="item.verified" name="check-circle-filled" color="#246bdb" /> {{item.accountType==='enterprise'?(item.company||'企业用户'):'个人用户'}}</view><text class="muted">{{item.contact}} · {{item.created}}</text></view><slot><wd-button size="small" icon="chat" @click="showContact">申请联系</wd-button></slot></view>
  <view v-if="!mine" class="report" @click="reportItem"><wd-icon name="warn-bold" size="14px" /> 举报</view>
 </view>
 <wd-popup v-model="contactOpen" position="bottom" closable custom-style="border-radius:24px 24px 0 0;padding:32px 24px 48px"><view class="title">{{item.contact}}</view><wd-cell v-if="contact.wechat" title="微信" :value="contact.wechat" is-link @click="copy"/><wd-cell v-if="contact.phone" title="电话" :value="contact.phone" is-link @click="call"/></wd-popup>
</template>
<script setup>
import {ref} from 'vue'
import {request,signedIn} from '../utils/api'
import DictEcho from './DictEcho.vue'
const props=defineProps({item:Object,mine:Boolean})
const contactOpen=ref(false),contact=ref({})
async function showContact(){if(!signedIn())return;try{const result=await request(`/listings/${props.item.id}/contact-requests`,'POST',{});if(result.status!=='approved'){uni.showToast({title:'申请已提交，等待审核',icon:'none'});uni.navigateTo({url:'/pages/contact-requests/index'});return}contact.value=result;contactOpen.value=true}catch{}}
function copy(){uni.setClipboardData({data:contact.value.wechat})}
function call(){uni.makePhoneCall({phoneNumber:contact.value.phone})}
function reportItem(){if(!signedIn())return;uni.showActionSheet({itemList:['虚假报价','联系方式无效','其他违规'],success:async({tapIndex})=>{try{const result=await request(`/listings/${props.item.id}/reports`,'POST',{reason:['虚假报价','联系方式无效','其他违规'][tapIndex]});uni.showToast({title:result.autoWithdrawn?'达到风控阈值，已自动下架':'举报已提交',icon:'success'})}catch{}}})}
</script>
<style scoped>.card{background:white;border-radius:24rpx;padding:30rpx;margin:24rpx 0;box-shadow:0 6rpx 30rpx #193d6a05}.route{font-size:30rpx;font-weight:700}.arrow{color:#9cb0c8;padding:0 8rpx}.price-row{margin:32rpx 0 24rpx}.price{font-size:54rpx;font-weight:750;color:#246bdb;letter-spacing:-1px}.quantity{font-size:26rpx;font-weight:600}.meta{display:flex;gap:24rpx;color:#6c8096;font-size:25rpx}.note{font-size:26rpx;margin-top:20rpx}.expiry{margin-top:16rpx}.footer{border-top:1px solid #edf1f5;margin-top:24rpx;padding-top:22rpx}.company{font-size:26rpx;margin-bottom:7rpx}.report{text-align:right;margin-top:18rpx;color:#94a2b3;font-size:22rpx}</style>
