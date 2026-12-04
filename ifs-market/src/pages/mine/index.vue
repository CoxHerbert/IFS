<template>
  <view class="page">
    <view v-if="!logged" class="panel"><wd-button block icon="user" @click="login">登录 / 注册</wd-button></view>
    <template v-else>
      <view class="panel">
        <view class="row">
          <view>
            <view class="company">{{profile.accountType==='enterprise'?(profile.company||'企业账户'):'个人账户'}}</view>
            <view class="muted">{{profile.contact||'联系人'}} · {{verification[profile.verification]||'待认证'}}</view>
          </view>
          <wd-button plain size="small" @click="editing=!editing"><wd-icon name="edit"/></wd-button>
        </view>
        <view v-if="editing">
          <view class="profile-type-selector">
            <wd-button :plain="profile.accountType!=='personal'" @click="profile.accountType='personal'">个人</wd-button>
            <wd-button :plain="profile.accountType!=='enterprise'" @click="profile.accountType='enterprise'">企业</wd-button>
          </view>
          <view v-for="field in visibleFields" :key="field.key" class="profile-field">
            <view class="label">{{field.label}}</view>
            <view v-if="field.key==='phone'" class="phone-row">
              <picker mode="selector" :range="dialCodeLabels" :value="dialIndex" @change="onDialChange">
                <view class="input dial-box">{{dialCodeLabels[dialIndex]}} <wd-icon name="arrow-down" size="16px"/></view>
              </picker>
              <wd-input v-model="phoneNumber" type="number" :placeholder="field.placeholder" :maxlength="field.max" custom-input-class="profile-input-inner" custom-style="height:92rpx;flex:1;min-width:0;background:#f3f6fa;border-radius:14rpx;padding:0 20rpx;box-sizing:border-box"/>
            </view>
            <wd-input v-else v-model="profile[field.key]" :placeholder="field.placeholder" :maxlength="field.max" custom-input-class="profile-input-inner" custom-style="height:92rpx;background:#f3f6fa;border-radius:14rpx;padding:0 20rpx;box-sizing:border-box"/>
          </view>
          <wd-button block :loading="saving" @click="saveProfile">保存</wd-button>
        </view>
      </view>
      <view class="panel account-actions">
        <!-- #ifdef MP-WEIXIN -->
        <button v-if="!profile.wechatPhone" class="phone-bind-button" open-type="getPhoneNumber" @getphonenumber="bindWechatPhone">微信授权绑定手机号</button>
        <view v-else class="setting-row"><view class="setting-main"><wd-icon name="phone" color="#55708f"/><text>微信绑定手机号</text></view><text class="preference-state">{{profile.wechatPhone}}</text></view>
        <view class="setting-divider"/>
        <!-- #endif -->
        <view class="setting-row" @click="toggleAutoApprove"><view class="setting-main"><wd-icon name="chat" color="#55708f"/><text>自动通过联系方式</text></view><text class="preference-state">{{profile.autoApproveContact?'已开启':'需手动审核'}}</text></view>
        <view class="setting-divider"/>
        <view class="setting-row" @click="feedbackOpen=true"><view class="setting-main"><wd-icon name="edit" color="#55708f"/><text>问题优化反馈</text></view><wd-icon name="arrow-right" color="#a3afbd"/></view>
        <view class="setting-divider"/>
        <view class="setting-row" @click="passwordOpen=true"><view class="setting-main"><wd-icon name="lock-on" color="#55708f"/><text>修改密码</text></view><wd-icon name="arrow-right" color="#a3afbd"/></view>
        <view class="setting-divider"/>
        <view class="setting-row danger-row" @click="logout"><view class="setting-main"><wd-icon name="logout" color="#d95757"/><text>退出登录</text></view><wd-icon name="arrow-right" color="#a3afbd"/></view>
      </view>
    </template>
    <BottomNav active="mine"/>
    <wd-popup v-model="passwordOpen" position="bottom" closable custom-style="border-radius:24px 24px 0 0;padding:36rpx 28rpx calc(48rpx + env(safe-area-inset-bottom))">
      <view class="password-title">修改密码</view>
      <wd-input v-model="passwordForm.newPassword" type="text" show-password maxlength="72" placeholder="新密码，至少 8 位" custom-input-class="password-input-inner" custom-style="margin-top:24rpx;height:92rpx;background:#f3f6fa;border-radius:14rpx;padding:0 20rpx;box-sizing:border-box"/>
      <wd-input v-model="passwordForm.confirmPassword" type="text" show-password maxlength="72" placeholder="再次输入新密码" custom-input-class="password-input-inner" custom-style="margin-top:18rpx;height:92rpx;background:#f3f6fa;border-radius:14rpx;padding:0 20rpx;box-sizing:border-box"/>
      <wd-button block :loading="passwordSaving" custom-style="margin-top:28rpx" @click="changePassword">确认修改</wd-button>
    </wd-popup>
    <wd-popup v-model="feedbackOpen" position="bottom" closable custom-style="border-radius:24px 24px 0 0;padding:36rpx 28rpx calc(48rpx + env(safe-area-inset-bottom))">
      <view class="password-title">问题优化反馈</view>
      <picker mode="selector" :range="feedbackLabels" @change="feedbackCategory=feedbackValues[$event.detail.value]"><view class="input feedback-picker">{{feedbackLabels[feedbackValues.indexOf(feedbackCategory)]}} <wd-icon name="arrow-down"/></view></picker>
      <textarea v-model="feedbackContent" maxlength="1000" placeholder="请描述遇到的问题或希望优化的功能（至少5字）" class="feedback-input" />
      <wd-button block :loading="feedbackSaving" custom-style="margin-top:24rpx" @click="submitFeedback">提交反馈</wd-button>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import {ref,computed} from 'vue'
import {onShow} from '@dcloudio/uni-app'
import BottomNav from '@/components/BottomNav.vue'
import {marketApi} from '@/api/index'
import {loadDialCodeDict,getDialCodeOptions} from '@/utils/market'
import pinia from '@/stores/index'
import { useAuthStore } from '@/stores/auth'
import type { DialCodeOption, FeedbackCategory, MarketProfile, ProfileField, ProfileFieldKey } from '@/types/market'

const auth = useAuthStore(pinia)
const logged=ref(false),profile=ref<MarketProfile>({accountType:'personal',autoApproveContact:true}),editing=ref(false),saving=ref(false),passwordOpen=ref(false),passwordSaving=ref(false),feedbackOpen=ref(false),feedbackSaving=ref(false),feedbackContent=ref(''),feedbackCategory=ref<FeedbackCategory>('issue')
const feedbackValues:FeedbackCategory[]=['issue','optimization','other'],feedbackLabels=['问题反馈','功能优化','其他']
const passwordForm=ref({newPassword:'',confirmPassword:''})
const verification:Record<string,string>={pending:'待认证',approved:'已认证',rejected:'认证未通过'}
const fields:ProfileField[]=[{key:'company',label:'企业（选填）',placeholder:'公司名称',max:100},{key:'contact',label:'联系人',placeholder:'姓名',max:60},{key:'wechat',label:'微信',placeholder:'微信号',max:60},{key:'phone',label:'电话',placeholder:'号码，如 13800000000',max:20},{key:'license',label:'企业认证',placeholder:'统一社会信用代码（选填）',max:40}]
const visibleFields=computed(()=>profile.value.accountType==='enterprise'?fields:fields.filter(field=>field.key!=='company'&&field.key!=='license'))
const dialCodes=ref<DialCodeOption[]>(getDialCodeOptions()),dialCodeLabels=computed(()=>dialCodes.value.map(item=>item.label))
const dialIndex=ref(Math.max(0,dialCodes.value.findIndex(item=>item.value==='86'))),phoneNumber=ref('')
function login(){uni.navigateTo({url:'/pages/login/index'})}
function splitPhone(raw=''):void{
  const value=String(raw)
  const code=value.startsWith('+')?dialCodes.value.slice().sort((a,b)=>b.value.length-a.value.length).find(item=>value.startsWith(`+${item.value}`)):null
  if(code){dialIndex.value=dialCodes.value.indexOf(code);phoneNumber.value=value.slice(code.value.length+1);return}
  dialIndex.value=Math.max(0,dialCodes.value.findIndex(item=>item.value==='86'));phoneNumber.value=value.replace(/\D/g,'')
}
function onDialChange(event:{detail:{value:number|string}}):void{dialIndex.value=Number(event.detail.value)}
async function loadProfile():Promise<void>{logged.value=auth.isLoggedIn;if(!logged.value)return;try{profile.value={accountType:'personal',...(await marketApi.profile())};splitPhone(profile.value.phone)}catch{}}
function validPhone():boolean{const number=String(phoneNumber.value||'').trim();if(!number)return true;if(!/^\d+$/.test(number))return false;const prefix=dialCodes.value[dialIndex.value]?.value||'86';if(prefix==='86')return /^1[3-9]\d{9}$/.test(number);return number.length>=4&&prefix.length+number.length<=15&&number[0]!=='0'}
async function saveProfile(){if(saving.value)return;if(!validPhone()){uni.showToast({title:(dialCodes.value[dialIndex.value]?.value||'86')==='86'?'请输入有效的 11 位手机号':'请输入有效的国际电话号码',icon:'none'});return}saving.value=true;try{const prefix=dialCodes.value[dialIndex.value]?.value||'86';profile.value.phone=phoneNumber.value?`+${prefix}${String(phoneNumber.value).trim()}`:'';await marketApi.saveProfile(profile.value);editing.value=false;await loadProfile();uni.showToast({title:'已保存'})}catch{}finally{saving.value=false}}
async function toggleAutoApprove(){const before=!!profile.value.autoApproveContact;profile.value.autoApproveContact=!before;try{await marketApi.saveProfile(profile.value);uni.showToast({title:profile.value.autoApproveContact?'已开启自动通过':'已切换为手动审核',icon:'none'})}catch{profile.value.autoApproveContact=before}}
// #ifdef MP-WEIXIN
async function bindWechatPhone(event:{detail:{code?:string;errMsg?:string}}):Promise<void>{const code=event?.detail?.code;if(!code){if(event?.detail?.errMsg)uni.showToast({title:'需要同意微信手机号授权才能绑定',icon:'none'});return}try{const result=await marketApi.bindWechatPhone(code);profile.value.wechatPhone=result.phone||'';uni.showToast({title:'手机号已绑定',icon:'success'})}catch{}}
// #endif
async function submitFeedback(){if(feedbackContent.value.trim().length<5){uni.showToast({title:'请填写至少5个字',icon:'none'});return}feedbackSaving.value=true;try{await marketApi.feedback(feedbackCategory.value,feedbackContent.value.trim());feedbackOpen.value=false;feedbackContent.value='';uni.showToast({title:'反馈已提交',icon:'success'})}catch{}finally{feedbackSaving.value=false}}
async function changePassword(){if(passwordSaving.value)return;const {newPassword,confirmPassword}=passwordForm.value;if(newPassword.length<8||newPassword.length>72){uni.showToast({title:'新密码长度需为 8–72 位',icon:'none'});return}if(newPassword!==confirmPassword){uni.showToast({title:'两次输入的密码不一致',icon:'none'});return}passwordSaving.value=true;try{await marketApi.changePassword(newPassword);passwordOpen.value=false;passwordForm.value={newPassword:'',confirmPassword:''};uni.showToast({title:'密码已修改',icon:'success'})}catch{}finally{passwordSaving.value=false}}
function logout(){uni.showModal({title:'退出登录？',success:({confirm})=>{if(confirm){auth.clearToken();logged.value=false;profile.value={};editing.value=false}}})}
onShow(async()=>{await loadDialCodeDict();dialCodes.value=getDialCodeOptions();dialIndex.value=Math.max(0,dialCodes.value.findIndex(item=>item.value==='86'));await loadProfile()})
</script>

<style scoped>
.company{font-size:34rpx;font-weight:700;margin-bottom:12rpx}.profile-field{margin-bottom:22rpx}.profile-type-selector{display:flex;gap:16rpx;margin:22rpx 0}.profile-type-selector :deep(.wd-button){flex:1}.phone-row{display:flex;gap:14rpx;align-items:center}.dial-box{width:150rpx;text-align:center;display:flex;align-items:center;justify-content:center;gap:8rpx}.account-actions{padding:0 28rpx}.setting-row{height:100rpx;display:flex;align-items:center;justify-content:space-between;color:#31465e;font-size:28rpx}.setting-main{display:flex;align-items:center;gap:18rpx}.preference-state{color:#246bdb;font-size:24rpx}.feedback-picker,.feedback-input{box-sizing:border-box;width:100%;margin-top:18rpx;padding:20rpx;border:1px solid #e8edf4;border-radius:16rpx;background:#f8fafd;color:#52677f}.feedback-input{height:240rpx;font-size:26rpx}.danger-row{color:#d95757}.setting-divider{height:1px;background:#edf1f5}.password-title{font-size:32rpx;font-weight:700;color:#172c45;margin-bottom:24rpx}
.phone-bind-button{height:100rpx;line-height:100rpx;padding:0;background:#fff;color:#31465e;text-align:left;font-size:28rpx}.phone-bind-button::after{border:0}
</style>

