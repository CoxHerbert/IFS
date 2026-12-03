<template>
  <div class="app-container">
    <a-alert type="warning" show-icon message="风控规则：同一供需信息累计收到 3 个不同账号的待处理举报后，系统会自动下架并将相关举报标记为已处理。" style="margin-bottom:16px" />
    <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='kind'"><a-tag :color="kindTag(r.kind)">{{kindLabel(r.kind)}}</a-tag></template>
        <template v-else-if="column.key==='route'">{{r.origin}} → {{r.destination}}</template>
        <template v-else-if="column.key==='status'"><a-tag>{{labels[r.status]||r.status}}</a-tag></template>
        <template v-else-if="column.key==='actions'">
          <a-space v-if="r.status==='pending' && can('market:report:review')"><a-popconfirm v-if="can('market:listing:review')" title="下架被举报信息并标记已处理？" @confirm="act(()=>withdrawReport(r.id))"><a-button type="link" danger>下架</a-button></a-popconfirm><a-button type="link" @click="act(()=>resolve(r.id,'dismissed'))">忽略</a-button></a-space>
        </template>
      </template>
    </a-table>
    <a-pagination v-model:current="query.pageNum" :page-size="20" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { ref, reactive, getCurrentInstance } from 'vue'
import { message } from 'ant-design-vue'
import { reports,resolve,withdrawReport } from '@/api/market'
import auth from '@/plugins/auth'
const { proxy }=getCurrentInstance()
const {market_listing_kind}=proxy.useDict('market_listing_kind')
const can=p=>auth.hasPermi(p)
const rows=ref([]),total=ref(0),loading=ref(false)
const query=reactive({pageNum:1,pageSize:20})
const labels={pending:'待处理',resolved:'已下架',dismissed:'已忽略'}
const columns=[{title:'举报人',dataIndex:'reporter'},{title:'信息编号',dataIndex:'listingId'},{title:'该信息待处理举报数',dataIndex:'reportCount'},{title:'类型',key:'kind'},{title:'航线',key:'route'},{title:'举报原因',dataIndex:'reason'},{title:'状态',key:'status'},{title:'操作',key:'actions'}]
function kindLabel(v){const hit=(market_listing_kind.value||[]).find(x=>x.value===v);return hit?hit.label:v}
function kindTag(v){const hit=(market_listing_kind.value||[]).find(x=>x.value===v);return hit?hit.elTagType:'default'}
async function load(){loading.value=true;try{const r=await reports(query);rows.value=Array.isArray(r.data)?r.data:r.data.rows;total.value=r.data.total||0}catch{rows.value=[]}finally{loading.value=false}}
async function act(fn){try{await fn();message.success('已更新');await load()}catch{}}
load()
</script>
<style scoped>.ant-pagination{margin-top:20px;text-align:right}</style>
