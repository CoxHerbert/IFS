<template>
  <div class="app-container">
    <a-form layout="inline" :model="query" class="filter-form" @submit.prevent="load">
      <a-form-item label="鸟名 / 用户"><a-input v-model:value="query.name" allow-clear placeholder="搜索" @press-enter="search" /></a-form-item>
      <a-form-item label="状态"><a-select v-model:value="query.status" allow-clear style="width:130px" :options="statusOptions" /></a-form-item>
      <a-form-item><a-button type="primary" @click="search">查询</a-button><a-button class="ml8" @click="reset">重置</a-button></a-form-item>
    </a-form>
    <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='image'"><a v-if="r.previewUrl" :href="r.previewUrl" target="_blank" rel="noopener"><img class="bird-thumb" :src="r.previewUrl" alt="鸟画预览" /></a><span v-else class="preview-failed">预览加载失败</span></template>
        <template v-else-if="column.key==='status'"><a-tag :color="r.status==='active'?'green':'default'">{{r.status==='active'?'展示中':'已隐藏'}}</a-tag></template>
        <template v-else-if="column.key==='actions'"><a-popconfirm v-if="can('market:sky:review')" :title="r.status==='active'?'从天空隐藏这只鸟？':'恢复这只鸟的展示？'" @confirm="act(r)"><a-button type="link" :danger="r.status==='active'">{{r.status==='active'?'隐藏':'恢复'}}</a-button></a-popconfirm></template>
      </template>
    </a-table>
    <a-pagination v-model:current="query.pageNum" :page-size="query.pageSize" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { onBeforeUnmount, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { getAdminSkyBirdImage, skyBirds, reviewSkyBird } from '@/api/market'
import auth from '@/plugins/auth'
const rows=ref([]),total=ref(0),loading=ref(false),query=reactive({pageNum:1,pageSize:20,name:'',status:undefined})
const statusOptions=[{label:'展示中',value:'active'},{label:'已隐藏',value:'hidden'}]
const columns=[{title:'预览',key:'image',width:100},{title:'鸟名',dataIndex:'name'},{title:'创作者',dataIndex:'author'},{title:'点赞量',dataIndex:'likes',sorter:(a,b)=>a.likes-b.likes},{title:'状态',key:'status'},{title:'发布时间',dataIndex:'createdAt'},{title:'操作',key:'actions',width:100}]
const can=p=>auth.hasPermi(p)
let imageObjectUrls=[]
function clearImageObjectUrls(){imageObjectUrls.forEach(url=>URL.revokeObjectURL(url));imageObjectUrls=[]}
async function load(){loading.value=true;clearImageObjectUrls();try{const r=await skyBirds(query);const list=r.data?.rows||[];total.value=r.data?.total||0;rows.value=list;await Promise.all(list.map(async row=>{try{const blob=await getAdminSkyBirdImage(row.id);if(blob instanceof Blob&&blob.size){row.previewUrl=URL.createObjectURL(blob);imageObjectUrls.push(row.previewUrl)}}catch{row.previewUrl=''}}))}catch{rows.value=[];total.value=0}finally{loading.value=false}}
function search(){query.pageNum=1;load()}
function reset(){query.pageNum=1;query.name='';query.status=undefined;load()}
async function act(row){try{await reviewSkyBird(row.id,row.status==='active'?'hidden':'active');message.success('小鸟状态已更新');load()}catch{}}
onBeforeUnmount(clearImageObjectUrls)
load()
</script>
<style scoped>.filter-form{margin-bottom:18px}.ml8{margin-left:8px}.bird-thumb{width:64px;height:48px;object-fit:contain;border-radius:8px;background:#f2f6f8}.preview-failed{font-size:12px;color:#999}.ant-pagination{margin-top:20px;text-align:right}</style>
