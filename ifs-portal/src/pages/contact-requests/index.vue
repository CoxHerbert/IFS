<template><section><PageIntro title="联系记录" description="查看你发起的联系方式申请，并审核其他用户对你发布信息的联系申请。"/><a-card class="filter-card"><a-space wrap><a-segmented v-model:value="role" :options="[{label:'全部记录',value:'all'},{label:'我发起的',value:'requester'},{label:'我收到的',value:'owner'}]" @change="pageNum=1;load()"/><a-select v-model:value="status" style="width:150px" :options="statusLabels" @change="pageNum=1;load()"/><a-button @click="load">刷新</a-button></a-space></a-card><a-table :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:900}"><a-table-column title="联系方向" key="role"><template #default="{record}"><a-tag :color="record.role==='requester'?'blue':'purple'">{{record.role==='requester'?'我发起':'我收到'}}</a-tag></template></a-table-column><a-table-column title="供需类型" key="kind"><template #default="{record}"><a-tag>{{preferences.kindLabel(record.kind)}}</a-tag></template></a-table-column><a-table-column title="航线" key="route"><template #default="{record}">{{record.origin}} → {{record.destination}}</template></a-table-column><a-table-column title="柜量" key="quantity"><template #default="{record}">{{record.quantity}} × {{record.container}}</template></a-table-column><a-table-column title="对方账号" key="counterparty"><template #default="{record}">{{record.role==='requester'?record.owner:record.requester}}</template></a-table-column><a-table-column title="申请时间" data-index="createdAt"/><a-table-column title="状态" key="status"><template #default="{record}"><a-tag :color="record.status==='approved'?'green':record.status==='rejected'?'red':'orange'">{{labels[record.status]||record.status}}</a-tag></template></a-table-column><a-table-column title="操作" key="actions"><template #default="{record}"><a-space v-if="record.role==='owner'&&record.status==='pending'"><a-button type="link" @click="review(record,'approved')">通过</a-button><a-button type="link" danger @click="review(record,'rejected')">拒绝</a-button></a-space></template></a-table-column></a-table><a-pagination class="contact-pagination" :current="pageNum" :page-size="pageSize" :total="total" show-size-changer @change="changePage" @show-size-change="changePage"/></section></template>
<script setup lang="ts">
import {ref,onMounted} from 'vue'
import PageIntro from '@/components/PageIntro.vue'
import {marketApi} from '@/api/market'
import type {ContactRequest} from '@/api/market'
import {useAuthStore} from '@/stores/auth'
import {usePreferencesStore} from '@/stores/preferences'
import router from '@/router/index'
import {message} from 'ant-design-vue'
const auth=useAuthStore(),preferences=usePreferencesStore()
const rows=ref<ContactRequest[]>([]),total=ref(0),loading=ref(false),pageNum=ref(1),pageSize=ref(20),role=ref('all'),status=ref('all')
const statusLabels=ref([{label:'全部状态',value:'all'},{label:'待审核',value:'pending'},{label:'已通过',value:'approved'},{label:'已拒绝',value:'rejected'}]),labels:Record<string,string>={pending:'待审核',approved:'已通过',rejected:'已拒绝'}
async function load(){if(!auth.isAuthenticated){await router.replace({path:'/pages/login/index',query:{redirect:'/pages/contact-requests/index'}});return}loading.value=true;try{const result=await marketApi.contactRequests({pageNum:pageNum.value,pageSize:pageSize.value,role:role.value==='all'?'':role.value,status:status.value==='all'?'':status.value});rows.value=result.rows;total.value=result.total}catch{rows.value=[];total.value=0}finally{loading.value=false}}
function changePage(page:number,size:number){pageNum.value=page;pageSize.value=size;void load()}
async function review(record:ContactRequest,status:'approved'|'rejected'){try{await marketApi.reviewContactRequest(Number(record.id),status);message.success(status==='approved'?'已通过申请':'已拒绝申请');await load()}catch{}}
onMounted(load)
</script>
<style scoped>.contact-pagination{margin-top:20px;text-align:right}.filter-card{margin-bottom:20px}</style>

