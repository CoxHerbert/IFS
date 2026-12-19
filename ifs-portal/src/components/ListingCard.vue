<template>
  <a-card class="listing-card"
    ><div class="row">
      <h2 class="route">
        {{ item.origin }} <span class="route-arrow">→</span>
        {{ item.destination }}
      </h2>
      <DictEcho :value="item.kind" />
    </div>
      <div class="row price-row">
      <div>
        <strong class="price">{{
          item.price == null
            ? "面议"
            : "$" + Number(item.price).toLocaleString()
        }}</strong><span class="muted"> / {{ item.cargoType === 'bulk' ? '吨' : item.container }}</span>
      </div>
        <span>{{ item.cargoType === 'bulk' ? item.quantity + ' 吨散货' : item.quantity + ' × ' + item.container }}</span>
    </div>
    <a-space wrap class="muted"
      ><span><CalendarOutlined /> {{ item.cargoType === 'bulk' ? (item.sailing || "装运日期待定") : (item.sailing || "船期待定") }}</span
      ><span>{{ item.carrier || "船公司不限" }}</span></a-space
    >
    <p v-if="item.note" class="listing-note">{{ item.note }}</p>
    <p class="muted expiry">有效至 {{ item.expires }}</p>
    <a-divider />
    <div class="listing-footer">
      <div>
        <div>
          <CheckCircleFilled v-if="item.verified" class="verified" />
          {{
            item.accountType === "enterprise"
              ? item.company || "企业用户"
              : "个人用户"
          }}
        </div>
        <small class="muted">{{ item.contact }} · {{ item.created }}</small>
      </div>
      <slot
        ><a-button type="primary" @click="showContact">申请联系</a-button></slot
      >
    </div>
    <div v-if="!mine" class="report-link">
      <a-button type="text" size="small" @click="reportOpen = true"
        >举报</a-button
      >
    </div></a-card
  ><a-modal
    v-model:open="contactOpen"
    :title="item.contact || '联系方式'"
    :footer="null"
    ><a-descriptions :column="1" bordered
      ><a-descriptions-item v-if="contact.wechat" label="微信"
        ><a-space
          >{{ contact.wechat
          }}<a-button size="small" @click="copy">复制</a-button></a-space
        ></a-descriptions-item
      ><a-descriptions-item v-if="contact.phone" label="电话"
        ><a :href="'tel:' + contact.phone">{{
          contact.phone
        }}</a></a-descriptions-item
      ></a-descriptions
    ></a-modal
  ><a-modal
    v-model:open="reportOpen"
    title="举报信息"
    :confirm-loading="reporting"
    @ok="reportItem"
    ><a-radio-group v-model:value="reason"
      ><a-space direction="vertical"
        ><a-radio
          v-for="label in ['虚假报价', '联系方式无效', '其他违规']"
          :key="label"
          :value="label"
          >{{ label }}</a-radio
        ></a-space
      ></a-radio-group
    ></a-modal
  >
</template>
<script setup lang="ts">

import { ref } from "vue";
import { message } from "ant-design-vue";
import { CalendarOutlined, CheckCircleFilled } from "@ant-design/icons-vue";
import { request, signedIn } from "@/utils/api";
import DictEcho from "@/components/DictEcho.vue";
const props = defineProps({
  item: { type: Object, required: true },
  mine: Boolean,
});
const contactOpen = ref(false),
  contact = ref<Record<string, string>>({}),
  reportOpen = ref(false),
  reason = ref("虚假报价"),
  reporting = ref(false);
async function showContact() {
  if (!signedIn()) return;
  try {
    const result = await request<Record<string, string>>(
      "/listings/" + props.item.id + "/contact-requests",
      "POST",
      {},
    );
    if (result.status !== "approved") {
      message.info("申请已提交，等待审核");
      return;
    }
    contact.value = result;
    contactOpen.value = true;
  } catch {}
}
async function copy() {
  try {
    await navigator.clipboard.writeText(contact.value.wechat);
    message.success("已复制微信号");
  } catch {
    message.warning("复制失败，请手动复制微信号");
  }
}
async function reportItem() {
  if (!signedIn()) return;
  reporting.value = true;
  try {
    const result = await request<{autoWithdrawn?:boolean}>("/listings/" + props.item.id + "/reports", "POST", {
      reason: reason.value,
    });
    message.success(result.autoWithdrawn ? "举报达到风控阈值，信息已自动下架" : "举报已提交");
    reportOpen.value = false;
  } catch {
  } finally {
    reporting.value = false;
  }
}

</script>

