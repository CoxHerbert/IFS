<template>
  <div>
    <PageIntro
      title="我的发布"
      description="管理供需信息，随时查看审核状态与有效期。"
    /><a-card v-if="!logged"
      ><a-empty description="登录后管理发布"
        ><template #default
          ><a-button type="primary" @click="login"
            >登录 / 注册</a-button
          ></template
        ></a-empty
      ></a-card
    ><template v-else
      ><a-segmented
        v-model:value="activeKind"
        :options="kindOptions"
        @change="search"
      /><a-card class="filter-card"
        ><a-form layout="vertical" :model="filters" @finish="search">
          <a-form-item label="货物类型">
            <a-radio-group v-model:value="cargoType" button-style="solid" @change="search">
              <a-radio-button value="">全部</a-radio-button>
              <a-radio-button value="container">集装箱</a-radio-button>
              <a-radio-button value="bulk">散货</a-radio-button>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="模糊搜索">
            <a-input v-model:value="filters.keyword" allow-clear placeholder="货物、港口或备注关键词" />
          </a-form-item>
          <div class="search-grid">
            <a-form-item label="起运港"
              ><a-input
                v-model:value="filters.origin"
                allow-clear /></a-form-item
            ><a-form-item label="目的港"
              ><a-input
                v-model:value="filters.destination"
                allow-clear /></a-form-item
            ><a-form-item label="状态"
              ><a-select
                v-model:value="filters.status"
                @change="search"
                :options="statusOptions" /></a-form-item
            ><a-form-item label=" "
              ><a-space
                ><a-button type="primary" html-type="submit">搜索</a-button
                ><a-button @click="resetFilters">重置</a-button></a-space
              ></a-form-item
            >
          </div></a-form
        ></a-card
      >
      <p class="muted">共 {{ total }} 条发布</p>
      <a-result v-if="error" status="warning" title="加载失败"
        ><template #extra
          ><a-button @click="load()">重新加载</a-button></template
        ></a-result
      ><a-spin :spinning="loading"
        ><a-empty
          v-if="!error && !loading && !rows.length"
          description="还没有发布信息"
        />
        <div class="listing-grid">
          <ListingCard v-for="item in rows" :key="item.id" :item="item" mine
            ><a-space wrap
              ><a-tag>{{ statusLabel[item.status || ""] || item.status || "" }}</a-tag
              ><a-button size="small" @click="edit(item)">编辑</a-button
              ><a-button
                v-if="['active', 'pending'].includes(item.status || '')"
                size="small"
                danger
                @click="withdraw(item)"
                >下架</a-button
              ></a-space
            ></ListingCard
          >
        </div></a-spin
      >
      <div v-if="rows.length < total && !error" class="load-more">
        <a-button :loading="loading" @click="more">加载更多</a-button>
      </div></template
    >
  </div>
</template>
<script setup lang="ts">

import type { Listing } from "@/types/market";
import ListingCard from "@/components/ListingCard.vue";
import PageIntro from "@/components/PageIntro.vue";
import { Modal } from "ant-design-vue";
import { storage } from "@/utils/storage";
import router from "@/router/index";

import { ref, reactive } from "vue";
import { onMounted } from "vue";
import {
  request,
  queryString,
  statusLabel,
  loadKindDict,
  getKindOptions,
} from "@/utils/api";

const logged = ref(false),
  rows = ref<Listing[]>([]),
  total = ref(0),
  loading = ref(false),
  error = ref(false);
const kindOptions = ref(getKindOptions()),
  activeKind = ref<string>("supply");
const cargoType = ref("");
const filters = reactive({ origin: "", destination: "", status: "", keyword: "" });
const statusOptions = [
  { label: "全部状态", value: "" },
  { label: "展示中", value: "active" },
  { label: "待审核", value: "pending" },
  { label: "已下架", value: "withdrawn" },
  { label: "已驳回", value: "rejected" },
  { label: "已过期", value: "expired" },
];
let page = 1;
function login() {
  router.push("/pages/login/index");
}
async function load(append = false) {
  logged.value = !!storage.get("market-token");
  if (!logged.value) {
    return;
  }
  if (loading.value) return;
  loading.value = true;
  error.value = false;
  if (!append) page = 1;
  try {
    const result = await request<{rows:Listing[];total:number}>(
      "/mine?" +
        queryString({
          pageSize: 20,
          pageNum: page,
          kind: activeKind.value,
          cargoType: cargoType.value,
          keyword: filters.keyword,
          origin: filters.origin,
          destination: filters.destination,
          status: filters.status,
        }),
    );
    rows.value = append ? [...rows.value, ...result.rows] : result.rows;
    total.value = result.total;
  } catch {
    error.value = true;
    if (append) page--;
  } finally {
    loading.value = false;
  }
}
function search() {
  load();
}
function resetFilters() {
  filters.origin = "";
  filters.destination = "";
  filters.status = "";
  filters.keyword = "";
  cargoType.value = "";
  load();
}
function more() {
  if (!loading.value && rows.value.length < total.value) {
    page++;
    load(true);
  }
}
function edit(item: Listing) {
  storage.set("market-edit", item);
  router.replace("/pages/publish/index");
}
function withdraw(item: Listing) {
  Modal.confirm({
    title: "下架信息？",
    async onOk() {
      await request("/listings/" + item.id, "DELETE");
      load();
    },
  });
}
onMounted(async () => {
  await loadKindDict();
  kindOptions.value = getKindOptions();
  if (!kindOptions.value.some((item) => item.value === activeKind.value))
    activeKind.value = kindOptions.value[0]?.value || "supply";
  load();
});

</script>

