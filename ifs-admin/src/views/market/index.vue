<template>
  <div class="app-container market">
      <a-tabs v-model:activeKey="kindGroup" @change="search">
        <a-tab-pane v-for="opt in market_listing_kind" :key="opt.value" :tab="opt.label" />
      </a-tabs>
      <a-row justify="end" align="middle" class="toolbar">
        <a-button :loading="loading" @click="load"><template #icon><ReloadOutlined /></template>刷新</a-button>
      </a-row>
      <a-space class="filters" wrap>
        <a-input v-model:value="query.origin" placeholder="起运港" allow-clear @press-enter="search" />
        <a-input v-model:value="query.destination" placeholder="目的港" allow-clear @press-enter="search" />
        <a-select v-model:value="query.status" placeholder="状态" allow-clear style="width:120px" :options="Object.entries(labels).map(([value,label])=>({value,label}))" />
        <a-button type="primary" @click="search"><template #icon><SearchOutlined /></template>查询</a-button>
      </a-space>
      <a-table :columns="listingsColumns" :data-source="rows" :loading="loading" row-key="id" :pagination="false" :scroll="{x:1000}">
        <template #bodyCell="{column,record:r}">
          <template v-if="column.key==='route'"><a-tag :color="kindTag(r.kind)">{{kindLabel(r.kind)}}</a-tag><b>{{r.origin}} → {{r.destination}}</b><div class="sub">{{r.carrier || '船公司不限'}} · {{r.quantity}} × {{r.container}}<br />{{r.note}}</div></template>
          <template v-else-if="column.key==='price'"><b class="price">{{r.price == null?'面议':'$'+r.price}}</b></template>
          <template v-else-if="column.key==='dates'">{{r.sailing || '—'}}<div class="sub">有效至 {{r.expires}}</div></template>
          <template v-else-if="column.key==='status'"><a-tag :color="r.status==='active'?'green':r.status==='pending'?'gold':'default'">{{labels[r.status]||r.status}}</a-tag></template>
          <template v-else-if="column.key==='actions'">
            <a-space v-if="can('market:listing:review')"><a-button v-if="r.status==='pending'" type="link" @click="act(()=>review(r.id,'active'))">通过</a-button><a-button v-if="r.status==='pending'" type="link" danger @click="act(()=>review(r.id,'rejected'))">驳回</a-button><a-popconfirm v-if="r.status==='active'" title="下架此信息？" @confirm="act(()=>review(r.id,'withdrawn'))"><a-button type="link" danger>下架</a-button></a-popconfirm><a-button v-if="r.status==='withdrawn'||r.status==='rejected'" type="link" @click="act(()=>review(r.id,'active'))">上架</a-button></a-space>
          </template>
        </template>
      </a-table>
      <a-pagination v-model:current="query.pageNum" :page-size="20" :total="total" @change="load" />
  </div>
</template>
<script setup>
import { ref, reactive, getCurrentInstance } from 'vue'
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { listings,review } from '@/api/market'
import auth from '@/plugins/auth'
const { proxy } = getCurrentInstance()
const { market_listing_kind } = proxy.useDict('market_listing_kind')
const can=p=>auth.hasPermi(p)
const kindGroup=ref('supply'), rows=ref([]), total=ref(0), loading=ref(false)
const query=reactive({pageNum:1,pageSize:20,kind:undefined,origin:'',destination:'',status:undefined})
const labels={pending:'待审核',active:'展示中',rejected:'已驳回',withdrawn:'已下架',expired:'已过期',resolved:'已处理',dismissed:'已忽略'}
function kindLabel(value){const hit=(market_listing_kind.value||[]).find(x=>x.value===value);return hit?hit.label:value}
function kindTag(value){const hit=(market_listing_kind.value||[]).find(x=>x.value===value);return hit?hit.elTagType:'default'}
const listingsColumns=[{title:'航线',key:'route',width:300},{title:'报价 / 柜',key:'price'},{title:'船期 / 有效期',key:'dates',width:190},{title:'企业',dataIndex:'company'},{title:'联系人',dataIndex:'contact'},{title:'状态',key:'status'},{title:'操作',key:'actions',width:200}]
let sequence=0
async function load(){const n=++sequence;loading.value=true;try{const params={...query,kind:kindGroup.value||undefined};const r=await listings(params);if(n===sequence){rows.value=Array.isArray(r.data)?r.data:r.data.rows;total.value=r.data.total||0}}catch{if(n===sequence)rows.value=[]}finally{if(n===sequence)loading.value=false}}
function search(){query.pageNum=1;load()}
async function act(fn){try{await fn();message.success('已更新');await load()}catch{}}
load()
</script>
<style scoped>
.market{background:#f5f7fb;min-height:calc(100vh - 90px)}.toolbar{margin:16px 0}.filters{margin:16px 0;gap:8px}.sub{font-size:12px;color:#8994a6;margin-top:6px}.price{color:#1768ce;font-size:18px}.ant-pagination{margin-top:20px;text-align:right}
</style>
