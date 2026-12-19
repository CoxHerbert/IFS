<template>
  <div>
    <PageIntro
      title="发现航线，连接供需"
      description="查找最新舱位与货盘，让每一次海运合作更高效。"
    />
    <a-segmented
      :value="query.kind || undefined"
      :options="
        kindOptions.map((x) => ({ label: x.label + '大厅', value: x.value }))
      "
      size="large"
      @change="changeKind"
    />
    <a-card class="filter-card"
      ><a-form layout="vertical" :model="query" @finish="search"
        ><a-form-item label="货物类型">
          <a-radio-group v-model:value="query.cargoType" button-style="solid">
            <a-radio-button value="">全部</a-radio-button>
            <a-radio-button value="container">集装箱</a-radio-button>
            <a-radio-button value="bulk">散货</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="模糊搜索货物、港口或描述">
          <a-input v-model:value="query.keyword" allow-clear placeholder="例如：大豆、煤炭、上海到宁波" />
        </a-form-item>
        ><div class="search-grid">
          <a-form-item label="起运港"
            ><a-input
              v-model:value="query.origin"
              allow-clear
              placeholder="起运港" /></a-form-item
          ><a-form-item label="目的港"
            ><a-input
              v-model:value="query.destination"
              allow-clear
              placeholder="目的港" /></a-form-item
          ><a-form-item label="最高价格 USD"
            ><a-input
              v-model:value="query.maxPrice"
              type="number"
              min="0"
              placeholder="不限" /></a-form-item
          ><a-form-item label="最早船期"
            ><a-date-picker
              v-model:value="query.sailing"
              value-format="YYYY-MM-DD"
              placeholder="不限" /></a-form-item
          ><a-form-item label="排序"
            ><a-select
              v-model:value="query.sort"
              :options="[
                { label: '最新发布', value: '' },
                { label: '价格从低到高', value: 'price' },
              ]" /></a-form-item
          ><a-form-item label=" "
            ><a-space
              ><a-button type="primary" html-type="submit">搜索</a-button
              ><a-button @click="reset">重置</a-button></a-space
            ></a-form-item
          >
        </div></a-form
      ></a-card
    >
    <div class="row result-count">
      <span>{{ total }} 条{{ query.cargoType === 'bulk' ? '散货' : getKindLabel(query.kind) }}</span
      ><span>USD / {{ query.cargoType === 'bulk' ? '吨' : '柜' }}</span>
    </div>
    <a-result v-if="error" status="warning" title="加载失败"
      ><template #extra
        ><a-button @click="search">重新加载</a-button></template
      ></a-result
    ><a-spin v-else :spinning="loading"
      ><a-empty v-if="!loading && !rows.length" description="暂无匹配信息" />
      <div class="listing-grid">
        <ListingCard v-for="item in rows" :key="item.id" :item="item" /></div
    ></a-spin>
    <div v-if="rows.length < total && !error" class="load-more">
      <a-button :loading="loading" @click="loadMore">加载更多</a-button>
    </div>
    <p class="disclaimer">仅供信息联系 · 不提供订舱及收款</p>
  </div>
</template>
<script setup lang="ts">

import PageIntro from "@/components/PageIntro.vue";

import { ref, reactive } from "vue";
import { onMounted } from "vue";
import ListingCard from "@/components/ListingCard.vue";
import type { Listing, ListingQuery } from "@/types/market";
import {
  request,
  queryString,
  loadKindDict,
  getKindLabel,
  getKindOptions,
} from "@/utils/api";
const query = reactive<ListingQuery>({
  kind: "",
  cargoType: "",
  keyword: "",
  origin: "",
  destination: "",
  maxPrice: "",
  sailing: "",
  sort: "",
});
const rows = ref<Listing[]>([]),
  total = ref(0),
  loading = ref(false),
  error = ref(false);
const kindOptions = ref(getKindOptions());
let sequence = 0;
async function load(append = false) {
  const seq = ++sequence;
  loading.value = true;
  error.value = false;
  try {
    const params = queryString(query);
    const r = await request<{rows: Listing[]; total: number}>("/listings" + (params ? "?" + params : ""));
    if (seq !== sequence) return;
    rows.value = append ? [...rows.value, ...r.rows] : r.rows;
    total.value = r.total;
  } catch {
    if (seq === sequence) {
      error.value = true;
      if (!append) rows.value = [];
      else query.pageNum = Math.max(1, (query.pageNum || 1) - 1);
    }
  } finally {
    if (seq === sequence) loading.value = false;
  }
}
function search() {
  query.pageNum = 1;
  load();
}
function changeKind(value: string | number) {
  query.kind = String(value);
  search();
}
function reset() {
  Object.assign(query, {
    origin: "",
    destination: "",
    cargoType: "",
    keyword: "",
    maxPrice: "",
    sailing: "",
    sort: "",
  });
  search();
}
function loadMore() {
  if (!loading.value && rows.value.length < total.value) {
    query.pageNum = (query.pageNum || 1) + 1;
    load(true);
  }
}
onMounted(async () => {
  await loadKindDict();
  kindOptions.value = getKindOptions();
  load();
});

</script>

