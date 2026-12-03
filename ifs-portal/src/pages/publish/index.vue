<template>
  <div>
    <div class="publish-page">
      <PageIntro
        :title="form.id ? '编辑供需信息' : '发布供需信息'"
        description="完善航线、船期与报价，提交审核后即可展示。"
      /><a-collapse v-if="!form.id" class="import-collapse"
        ><a-collapse-panel key="import" header="粘贴群消息批量导入"
          ><a-textarea
            v-model:value="rawText"
            :rows="5"
            :maxlength="12000"
            placeholder="粘贴群里的运价、船期或舱位消息"
          />
          <div class="row import-actions">
            <span class="muted">最多解析 100 条，发布前可修改</span
            ><a-button type="primary" @click="parseBatch">识别信息</a-button>
          </div></a-collapse-panel
        ></a-collapse
      ><a-card
        v-if="batch.length"
        class="batch-panel"
        :title="'待确认信息 ' + batch.length + ' 条'"
        ><template #extra
          ><a-button type="link" @click="batch = []">清空</a-button></template
        ><a-card
          v-for="(item, index) in batch"
          :key="index"
          class="batch-item"
          size="small"
          ><template #title>{{ item.origin }} → {{ item.destination }}</template
          ><template #extra
            ><a-button type="text" danger @click="batch.splice(index, 1)"
              >移除</a-button
            ></template
          ><a-form layout="vertical"
            ><div class="form-grid">
              <a-form-item label="起运港"
                ><a-input v-model:value="item.origin" /></a-form-item
              ><a-form-item label="目的港"
                ><a-input v-model:value="item.destination" /></a-form-item
              ><a-form-item label="价格 USD / 柜"
                ><a-input
                  v-model:value="item.price"
                  type="number"
                  placeholder="空为面议" /></a-form-item
              ><a-form-item label="柜量"
                ><a-input
                  v-model:value="item.quantity"
                  type="number"
                  min="1"
                  max="9999" /></a-form-item
              ><a-form-item label="柜型"
                ><a-select
                  v-model:value="item.container"
                  :options="
                    containers.map((value) => ({ value, label: value }))
                  " /></a-form-item
              ><a-form-item label="船期"
                ><a-date-picker
                  v-model:value="item.sailing"
                  value-format="YYYY-MM-DD"
                  :disabled-date="disabledSailing" /></a-form-item
              ><a-form-item label="船公司 / 船名航次"
                ><a-input
                  v-model:value="item.carrier"
                  :maxlength="60" /></a-form-item
              ><a-form-item label="有效至"
                ><a-date-picker
                  v-model:value="item.expires"
                  value-format="YYYY-MM-DD"
                  :disabled-date="disabledExpiry"
              /></a-form-item>
            </div>
            <p class="muted">{{ item.note }}</p></a-form
          ></a-card
        ><a-button type="primary" :loading="saving" @click="submitBatch"
          >批量提交审核 · {{ batch.length }}</a-button
        ></a-card
      ><a-form layout="vertical" :model="form" @finish="submit"
        ><a-card
          ><a-form-item label="信息类型"
            ><a-radio-group
              v-model:value="form.kind"
              :options="kindOptions"
              option-type="button"
              button-style="solid"
          /></a-form-item>
          <div class="form-grid">
            <a-form-item label="起运港" required
              ><a-input
                v-model:value="form.origin"
                :maxlength="60"
                placeholder="起运港" /></a-form-item
            ><a-form-item label="目的港" required
              ><a-input
                v-model:value="form.destination"
                :maxlength="60"
                placeholder="目的港" /></a-form-item
            ><a-form-item label="柜型"
              ><a-select
                v-model:value="form.container"
                :options="
                  containers.map((value) => ({ value, label: value }))
                " /></a-form-item
            ><a-form-item label="数量" required
              ><a-input
                v-model:value="form.quantity"
                type="number"
                min="1"
                max="9999" /></a-form-item
            ><a-form-item
              :label="
                (form.kind === 'demand' ? '目标价格' : '报价') + ' · USD / 柜'
              "
              ><a-input
                v-model:value="form.price"
                type="number"
                placeholder="留空即面议" /></a-form-item
            ><a-form-item label="船公司"
              ><a-input
                v-model:value="form.carrier"
                :maxlength="60"
                placeholder="不限" /></a-form-item
            ><a-form-item
              :label="form.kind === 'demand' ? '船期（选填）' : '船期'"
              :required="form.kind === 'supply'"
              ><a-date-picker
                v-model:value="form.sailing"
                value-format="YYYY-MM-DD"
                :disabled-date="disabledSailing" /></a-form-item
            ><a-form-item label="有效至" required
              ><a-date-picker
                v-model:value="form.expires"
                value-format="YYYY-MM-DD"
                :disabled-date="disabledExpiry" /></a-form-item
            ><a-form-item label="备注" class="full-width"
              ><a-textarea
                v-model:value="form.note"
                :maxlength="300"
                show-count
                :rows="4"
                placeholder="直航、舱位等补充信息"
            /></a-form-item></div></a-card
        ><a-alert
          v-if="error"
          :message="error"
          type="error"
          show-icon
          class="form-alert"
        /><a-button
          type="primary"
          html-type="submit"
          size="large"
          :loading="saving"
          class="submit-button"
          >提交审核</a-button
        ></a-form
      >
    </div>
  </div>
</template>
<script setup lang="ts">

import PageIntro from "../../components/PageIntro.vue";
import { message } from "ant-design-vue";
import { storage } from "../../utils/storage";
import router from "../../router/index";

import { reactive, ref } from "vue";
import { onMounted } from "vue";
import {
  request,
  signedIn,
  loadKindDict,
  getKindOptions,
} from "../../utils/api";
import { parseFreightText } from "../../utils/freight-import";
const date = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = date(new Date()),
  week = new Date();
week.setDate(week.getDate() + 7);
const defaultExpires = date(week);
const expiryLimit = new Date();
expiryLimit.setDate(expiryLimit.getDate() + 90);
const maxExpiry = date(expiryLimit);
const containers = ["20GP", "40GP", "40HQ"],
  saving = ref(false),
  error = ref("");
interface FreightDraft {kind:string;origin:string;destination:string;container:string;quantity:string|number;price:string|number;carrier:string;sailing:string;expires:string;note:string}
interface ListingDraft extends FreightDraft {id?:string|number}
const rawText = ref(""),
  batch = ref<FreightDraft[]>([]);
const kindOptions = ref(getKindOptions());
const form = reactive<ListingDraft>({
  kind: "supply",
  origin: "宁波",
  destination: "洛杉矶",
  container: "40HQ",
  quantity: 1,
  price: "",
  carrier: "",
  sailing: "",
  expires: defaultExpires,
  note: "",
});
onMounted(async () => {
  signedIn();
  await loadKindDict();
  kindOptions.value = getKindOptions();
  const draft = storage.get<ListingDraft>("market-edit");
  if (draft) {
    Object.assign(form, draft, { price: draft.price ?? "" });
    storage.remove("market-edit");
  }
});
function parseBatch() {
  const parsed = parseFreightText(rawText.value, defaultExpires) as unknown as FreightDraft[];
  batch.value = parsed.map((item) => ({
    ...item,
    container: containers.includes(item.container) ? item.container : "40HQ",
    expires: item.expires || defaultExpires,
    price: item.price === "" || item.price == null ? "" : String(item.price),
    quantity: String(item.quantity),
  }));
  error.value = parsed.length ? "" : "没有识别出供需信息，请补充航线和报价格式";
  if (parsed.length) message.info(`识别 ${parsed.length} 条，请核对`);
}
async function submitBatch() {
  if (!signedIn() || saving.value) return;
  error.value = "";
  const invalid = batch.value.find(
    (x) =>
      !x.origin.trim() ||
      !x.destination.trim() ||
      !Number.isInteger(Number(x.quantity)) ||
      Number(x.quantity) < 1 ||
      Number(x.quantity) > 9999 ||
      !x.expires ||
      !x.sailing,
  );
  if (invalid) {
    error.value = "请补全每条信息的航线、柜量、船期和有效期";
    return;
  }
  if (
    batch.value.some(
      (x) =>
        x.price !== "" &&
        (!Number.isFinite(Number(x.price)) || Number(x.price) <= 0),
    )
  ) {
    error.value = "价格必须大于0，面议请留空";
    return;
  }
  saving.value = true;
  let created = 0;
  try {
    for (const item of batch.value) {
      await request("/listings", "POST", {
        ...item,
        quantity: Number(item.quantity),
        price: item.price === "" ? null : Number(item.price),
      });
      created++;
    }
    message.success(`已提交 ${created} 条审核`);
    batch.value = [];
    rawText.value = "";
    router.replace("/pages/mine/index");
  } catch (e) {
    error.value = `已提交 ${created} 条；第 ${created + 1} 条失败，请检查“我的发布”后重试。${(e as Error).message || ""}`;
  } finally {
    saving.value = false;
  }
}
async function submit() {
  if (!signedIn() || saving.value) return;
  error.value = "";
  if (
    !form.origin.trim() ||
    !form.destination.trim() ||
    !Number.isInteger(Number(form.quantity)) ||
    Number(form.quantity) < 1 ||
    Number(form.quantity) > 9999 ||
    (form.kind === "supply" && !form.sailing)
  ) {
    error.value = "请完善航线、柜量和船期";
    return;
  }
  if (
    form.price !== "" &&
    (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0)
  ) {
    error.value = "价格应大于0，面议请留空";
    return;
  }
  if (!form.expires || form.expires < today || form.expires > maxExpiry) {
    error.value = "有效期需在今天至未来 90 天内";
    return;
  }
  saving.value = true;
  try {
    await request(
      form.id ? `/listings/${form.id}` : "/listings",
      form.id ? "PUT" : "POST",
      {
        ...form,
        quantity: Number(form.quantity),
        price: form.price === "" ? null : Number(form.price),
      },
    );
    router.replace("/pages/mine/index");
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}

const disabledSailing = (current: {format: (pattern:string)=>string}) => current.format("YYYY-MM-DD") < today;
const disabledExpiry = (current: {format: (pattern:string)=>string}) =>
  current.format("YYYY-MM-DD") < today ||
  current.format("YYYY-MM-DD") > maxExpiry;

</script>
