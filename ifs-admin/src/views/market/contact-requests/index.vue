<template>
  <div class="app-container">
    <a-alert type="info" show-icon message="是否自动通过由每个发布用户在账户中心单独设置；关闭后由发布用户在联系记录中审核。" />
    <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='route'">{{r.origin}} → {{r.destination}}<div class="sub">{{r.quantity}} × {{r.container}}</div></template>
        <template v-else-if="column.key==='kind'">{{kindLabel(r.kind)}}</template>
        <template v-else-if="column.key==='status'"><a-tag :color="statusColor(r.status)">{{statusLabel[r.status]||r.status}}</a-tag></template>
        <template v-else-if="column.key==='actions'">
          <a-space v-if="r.status==='pending' && can('market:contact:review')">
            <a-button type="link" @click="act(()=>reviewContactRequest(r.id,'approved'))">通过</a-button>
            <a-button type="link" danger @click="act(()=>reviewContactRequest(r.id,'rejected'))">拒绝</a-button>
          </a-space>
        </template>
      </template>
    </a-table>
    <a-pagination v-model:current="query.pageNum" :page-size="20" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { ref, reactive, getCurrentInstance } from 'vue'
import { message } from 'ant-design-vue'
import { contactRequests,reviewContactRequest } from '@/api/market'
import auth from '@/plugins/auth'
const { proxy }=getCurrentInstance()
const {market_listing_kind}=proxy.useDict('market_listing_kind')
const can=p=>auth.hasPermi(p)
const rows=ref([]),total=ref(0),loading=ref(false)
const query=reactive({pageNum:1,pageSize:20})
const statusLabel={pending:'待审核',approved:'已通过',rejected:'已拒绝'}
const columns=[{title:'记录号',dataIndex:'id'},{title:'信息编号',dataIndex:'listingId'},{title:'申请人',dataIndex:'requester'},{title:'发布人',dataIndex:'owner'},{title:'供需类型',key:'kind'},{title:'航线',key:'route'},{title:'申请时间',dataIndex:'createdAt'},{title:'状态',key:'status'},{title:'操作',key:'actions'}]
function statusColor(v){return v==='approved'?'green':v==='rejected'?'red':'orange'}
function kindLabel(v){const hit=(market_listing_kind.value||[]).find(x=>x.value===v);return hit?hit.label:v}
async function load(){loading.value=true;try{const r=await contactRequests(query);rows.value=Array.isArray(r.data)?r.data:r.data.rows;total.value=r.data.total||0}catch{rows.value=[]}finally{loading.value=false}}
async function act(fn){try{await fn();message.success('申请状态已更新');await load()}catch{}}
load()
</script>
<style scoped>
.ant-pagination{margin-top:20px;text-align:right}
</style>
