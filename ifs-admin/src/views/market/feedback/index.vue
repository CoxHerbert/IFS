<template>
  <div class="app-container">
    <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}">
      <template #bodyCell="{column,record:r}">
        <template v-if="column.key==='category'"><a-tag>{{categories[r.category]||r.category}}</a-tag></template>
        <template v-else-if="column.key==='status'"><a-tag :color="r.status==='resolved'?'green':r.status==='ignored'?'default':'orange'">{{statuses[r.status]||r.status}}</a-tag></template>
        <template v-else-if="column.key==='actions'"><a-space v-if="r.status==='pending'&&can('market:feedback:review')"><a-button type="link" @click="act(r.id,'resolved')">标记已处理</a-button><a-button type="link" danger @click="act(r.id,'ignored')">忽略</a-button></a-space></template>
      </template>
    </a-table>
    <a-pagination v-model:current="pageNum" :page-size="20" :total="total" @change="load" />
  </div>
</template>
<script setup>
import {ref,getCurrentInstance} from 'vue'
import {message} from 'ant-design-vue'
import {feedback,reviewFeedback} from '@/api/market'
import auth from '@/plugins/auth'
const {proxy}=getCurrentInstance()
const can=p=>auth.hasPermi(p)
const rows=ref([]),total=ref(0),loading=ref(false),pageNum=ref(1)
const categories={issue:'问题反馈',optimization:'功能优化',other:'其他'},statuses={pending:'待处理',resolved:'已处理',ignored:'已忽略'}
const columns=[{title:'用户',dataIndex:'account'},{title:'类型',key:'category'},{title:'反馈内容',dataIndex:'content'},{title:'提交时间',dataIndex:'createdAt'},{title:'状态',key:'status'},{title:'操作',key:'actions'}]
async function load(){loading.value=true;try{const r=await feedback({pageNum:pageNum.value,pageSize:20});rows.value=Array.isArray(r.data)?r.data:r.data.rows;total.value=r.data.total||0}catch{rows.value=[]}finally{loading.value=false}}
async function act(id,status){try{await reviewFeedback(id,status);message.success('已更新反馈状态');await load()}catch{}}
load()
</script>
<style scoped>.ant-pagination{margin-top:20px;text-align:right}</style>
