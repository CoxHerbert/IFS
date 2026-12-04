<template>
  <div class="app-container">
    <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:1200}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='accountType'"><a-tag>{{r.accountType==='enterprise'?'企业':'个人'}}</a-tag></template>
        <template v-else-if="column.key==='verification'"><a-tag :color="r.verification==='approved'?'green':'default'">{{verification[r.verification]||r.verification}}</a-tag></template>
        <template v-else-if="column.key==='autoApproveContact'"><a-tag :color="r.autoApproveContact?'green':'orange'">{{r.autoApproveContact?'自动通过':'需手动审核'}}</a-tag></template>
        <template v-else-if="column.key==='wechatPhone'"><a-tag v-if="r.wechatPhone" color="green">{{r.wechatPhone}}</a-tag><span v-else>未绑定</span></template>
        <template v-else-if="column.key==='actions'"><a-space v-if="can('market:account:verify')"><a-popconfirm title="已核验企业名称及信用代码？" @confirm="act(()=>verify(r.id,'approved'))"><a-button type="link" :disabled="!r.license || r.verification==='approved'">认证</a-button></a-popconfirm><a-button type="link" danger @click="act(()=>verify(r.id,'rejected'))">驳回</a-button></a-space></template>
      </template>
    </a-table>
    <a-pagination v-model:current="query.pageNum" :page-size="20" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { message } from 'ant-design-vue'
import { accounts,verify } from '@/api/market'
import auth from '@/plugins/auth'
const rows=ref([]),total=ref(0),loading=ref(false),query=reactive({pageNum:1,pageSize:20})
const can=p=>auth.hasPermi(p)
const verification={pending:'待认证',approved:'已认证',rejected:'已驳回'}
const columns=[{title:'类型',key:'accountType'},{title:'企业',dataIndex:'company'},{title:'联系人',dataIndex:'contact'},{title:'微信',dataIndex:'wechat'},{title:'业务电话',dataIndex:'phone'},{title:'微信绑定手机号',key:'wechatPhone'},{title:'信用代码',dataIndex:'license'},{title:'联系方式策略',key:'autoApproveContact'},{title:'认证',key:'verification'},{title:'操作',key:'actions'}]
async function load(){loading.value=true;try{const r=await accounts(query);rows.value=Array.isArray(r.data)?r.data:r.data.rows;total.value=r.data.total||0}catch{rows.value=[]}finally{loading.value=false}}
async function act(fn){try{await fn();message.success('已更新');await load()}catch{}}
load()
</script>
<style scoped>.ant-pagination{margin-top:20px;text-align:right}</style>
