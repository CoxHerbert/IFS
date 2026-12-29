<template>
  <div class="app-container">
    <a-form layout="inline" :model="query" class="filter-form" @submit.prevent="load">
      <a-form-item label="鸟名 / 用户"><a-input v-model:value="query.name" allow-clear placeholder="搜索" @press-enter="search" /></a-form-item>
      <a-form-item label="状态"><a-select v-model:value="query.status" allow-clear style="width:130px" :options="statusOptions" /></a-form-item>
      <a-form-item><a-button type="primary" @click="search">查询</a-button><a-button class="ml8" @click="reset">重置</a-button></a-form-item>
    </a-form>
    <div v-if="can('market:sky:review')" class="batch-actions">
      <a-popconfirm :title="`隐藏选中的 ${selectedRowKeys.length} 只鸟？`" :disabled="!selectedRowKeys.length || batchBusy || loading" @confirm="hideSelected">
        <a-button danger :loading="batchBusy" :disabled="!selectedRowKeys.length || loading">批量隐藏</a-button>
      </a-popconfirm>
      <span>已选择 {{selectedRowKeys.length}} 只鸟（仅可选择展示中的作品）</span>
    </div>
    <a-table :row-selection="can('market:sky:review') ? rowSelection : undefined" :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='image'">
          <a-image v-if="r.previewUrl" class="bird-thumb" :width="80" :height="60" :src="r.previewUrl" :alt="r.name+'的画作'" :preview="{mask:'点击预览'}" />
          <span v-else-if="r.previewLoading" class="preview-failed">加载中…</span>
          <a-button v-else type="link" size="small" @click="loadPreview(r)">重试预览</a-button>
        </template>
        <template v-else-if="column.key==='status'"><a-tag :color="r.status==='active'?'green':'default'">{{r.status==='active'?'展示中':'已隐藏'}}</a-tag></template>
        <template v-else-if="column.key==='actions'"><a-popconfirm v-if="can('market:sky:review')" :title="r.status==='active'?'从天空隐藏这只鸟？':'恢复这只鸟的展示？'" @confirm="act(r)"><a-button type="link" :disabled="batchBusy" :danger="r.status==='active'">{{r.status==='active'?'隐藏':'恢复'}}</a-button></a-popconfirm></template>
      </template>
    </a-table>
    <a-pagination v-model:current="query.pageNum" :page-size="query.pageSize" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { getAdminSkyBirdImage, skyBirds, reviewSkyBird } from '@/api/market'
import auth from '@/plugins/auth'
const rows=ref([]),total=ref(0),loading=ref(false),query=reactive({pageNum:1,pageSize:20,name:'',status:undefined})
const statusOptions=[{label:'展示中',value:'active'},{label:'已隐藏',value:'hidden'}]
const columns=[{title:'预览',key:'image',width:100},{title:'鸟名',dataIndex:'name'},{title:'创作者',dataIndex:'author'},{title:'点赞量',dataIndex:'likes',sorter:(a,b)=>a.likes-b.likes},{title:'状态',key:'status'},{title:'发布时间',dataIndex:'createdAt'},{title:'操作',key:'actions',width:100}]
const can=p=>auth.hasPermi(p)
const selectedRowKeys=ref([]),batchBusy=ref(false)
const rowSelection=computed(()=>({
  selectedRowKeys:selectedRowKeys.value,
  onChange:keys=>{selectedRowKeys.value=keys},
  getCheckboxProps:row=>({disabled:row.status!=='active'||batchBusy.value||loading.value}),
}))
async function hideSelected(){
  if(batchBusy.value||loading.value||!selectedRowKeys.value.length)return
  batchBusy.value=true
  const ids=[...selectedRowKeys.value]
  try{
    const results=await Promise.allSettled(ids.map(id=>reviewSkyBird(id,'hidden')))
    const succeeded=results.filter(result=>result.status==='fulfilled').length
    if(succeeded)message.success(`已隐藏 ${succeeded} 只鸟`)
    if(succeeded<ids.length)message.warning(`${ids.length-succeeded} 只鸟隐藏失败，请重新选择后重试`)
    await load()
  }finally{batchBusy.value=false}
}
let imageObjectUrls=[]
function clearImageObjectUrls(){imageObjectUrls.forEach(url=>URL.revokeObjectURL(url));imageObjectUrls=[]}
let disposed=false
async function loadPreview(row){
  if(row.previewLoading)return
  row.previewLoading=true
  try{
    const blob=await getAdminSkyBirdImage(row.id)
    if(!(blob instanceof Blob)||!blob.size||!blob.type.startsWith('image/'))throw new Error('无效的画作图片')
    if(disposed||!rows.value.includes(row))return
    row.previewUrl=URL.createObjectURL(blob)
    imageObjectUrls.push(row.previewUrl)
  }catch{row.previewUrl=''}finally{row.previewLoading=false}
}
async function load(){
  if(loading.value)return
  loading.value=true
  selectedRowKeys.value=[]
  clearImageObjectUrls()
  try{
    const r=await skyBirds(query)
    if(disposed)return
    total.value=r.data?.total||0
    rows.value=(r.data?.rows||[]).map(row=>({...row,previewUrl:'',previewLoading:false}))
    await Promise.all(rows.value.map(row=>loadPreview(row)))
  }catch{rows.value=[];total.value=0}finally{loading.value=false}
}
function search(){query.pageNum=1;load()}
function reset(){query.pageNum=1;query.name='';query.status=undefined;load()}
async function act(row){if(batchBusy.value)return;try{await reviewSkyBird(row.id,row.status==='active'?'hidden':'active');message.success('小鸟状态已更新');load()}catch{}}
onBeforeUnmount(()=>{disposed=true;clearImageObjectUrls()})
load()
</script>
<style scoped>.filter-form{margin-bottom:18px}.batch-actions{display:flex;align-items:center;gap:12px;margin-bottom:16px}.batch-actions span{font-size:13px;color:#888}.ml8{margin-left:8px}.bird-thumb{width:64px;height:48px;object-fit:contain;border-radius:8px;background:#f2f6f8}.preview-failed{font-size:12px;color:#999}.ant-pagination{margin-top:20px;text-align:right}</style>
