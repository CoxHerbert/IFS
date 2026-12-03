<template>
  <div>
    <PageIntro
      title="发现航线，连接供需"
      description="查找最新舱位与货盘，让每一次海运合作更高效。"
    />
    <a-segmented
      v-model:value="query.kind"
      :options="
        kindOptions.map((x) => ({ label: x.label + '大厅', value: x.value }))
      "
      size="large"
      @change="search"
    />
    <a-card class="filter-card"
      ><a-form layout="vertical" :model="query" @finish="search"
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
      <span>{{ total }} 条{{ getKindLabel(query.kind) }}</span
      ><span>USD / 柜</span>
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

import PageIntro from "../../components/PageIntro.vue";

import { ref, reactive } from "vue";
import { onMounted } from "vue";
import ListingCard from "../../components/ListingCard.vue";
import type { Listing } from "../../types/market";
import {
  request,
  queryString,
  loadKindDict,
  getKindLabel,
  getKindOptions,
} from "../../utils/api";
const query = reactive({
  kind: "supply",
  origin: "宁波",
  destination: "",
  maxPrice: "",
  sailing: "",
  sort: "",
  pageNum: 1,
  pageSize: 20,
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
    const r = await request<{rows: Listing[]; total: number}>("/listings?" + queryString(query));
    if (seq !== sequence) return;
    rows.value = append ? [...rows.value, ...r.rows] : r.rows;
    total.value = r.total;
  } catch {
    if (seq === sequence) {
      error.value = true;
      if (!append) rows.value = [];
      else query.pageNum--;
    }
  } finally {
    if (seq === sequence) loading.value = false;
  }
}
function search() {
  query.pageNum = 1;
  load();
}
function reset() {
  Object.assign(query, {
    origin: "",
    destination: "",
    maxPrice: "",
    sailing: "",
    sort: "",
  });
  search();
}
function loadMore() {
  if (!loading.value && rows.value.length < total.value) {
    query.pageNum++;
    load(true);
  }
}
onMounted(async () => {
  await loadKindDict();
  kindOptions.value = getKindOptions();
  search();
});

</script>
