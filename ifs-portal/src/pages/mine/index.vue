<template>
  <div>
    <div class="narrow-page">
      <PageIntro
        title="账户中心"
        description="维护联系资料与企业信息，让合作伙伴更了解你。"
      /><a-card v-if="!logged"
        ><a-empty description="登录后管理账户"
          ><template #default
            ><a-button type="primary" @click="login"
              >登录 / 注册</a-button
            ></template
          ></a-empty
        ></a-card
      ><template v-else
        ><a-card
          ><div class="row">
            <div>
              <h2>
                {{
                  profile.accountType === "enterprise"
                    ? profile.company || "企业账户"
                    : "个人账户"
                }}
              </h2>
              <p class="muted">
                {{ profile.contact || "联系人" }} ·
                {{ verification[profile.verification || "pending"] || "待认证" }}
              </p>
            </div>
            <a-button @click="editing = !editing">{{
              editing ? "收起" : "编辑资料"
            }}</a-button>
          </div>
          <a-form v-if="editing" layout="vertical" :model="profile" @finish="saveProfile"
            ><a-form-item label="账户类型"
              ><a-radio-group
                v-model:value="profile.accountType"
                button-style="solid"
                ><a-radio-button value="personal">个人</a-radio-button
                ><a-radio-button value="enterprise"
                  >企业</a-radio-button
                ></a-radio-group
              ></a-form-item
            ><a-form-item
              v-for="field in visibleFields"
              :key="field.key"
              :label="field.label"
              ><a-input-group
                v-if="field.key === 'phone'"
                compact
                class="phone-row"
                ><a-select
                  v-model:value="dialIndex"
                  :options="
                    dialCodes.map((x, i) => ({ label: x.label, value: i }))
                  "
                  class="dial-select" /><a-input
                  v-model:value="phoneNumber"
                  inputmode="tel"
                  :maxlength="field.max"
                  :placeholder="field.placeholder"
                  class="phone-input" /></a-input-group
              ><a-input
                v-else
                v-model:value="profile[field.key]"
                :maxlength="field.max"
                :placeholder="field.placeholder" /></a-form-item
            ><a-button type="primary" html-type="submit" :loading="saving"
              >保存资料</a-button
            ></a-form
          ></a-card
        ><a-card class="preference-card">
          <div><strong>联系方式申请</strong><p class="muted">开启后，其他用户申请联系时会自动查看联系方式；关闭后由你审核。</p></div>
          <a-switch :checked="!!profile.autoApproveContact" :loading="preferenceSaving" checked-children="自动通过" un-checked-children="手动审核" @change="setContactPreference" />
        </a-card><a-card class="account-actions"
          ><a-space
            ><a-button @click="passwordOpen = true">修改密码</a-button
            ><a-button @click="feedbackOpen = true">问题优化反馈</a-button
            ><a-button danger @click="logout">退出登录</a-button></a-space
          ></a-card
        ></template
      ><a-modal
        v-model:open="passwordOpen"
        title="修改密码"
        :confirm-loading="passwordSaving"
        @ok="changePassword"
        @cancel="passwordForm = { newPassword: '', confirmPassword: '' }"
        ><a-form layout="vertical"
          ><a-form-item label="新密码"
            ><a-input-password
              v-model:value="passwordForm.newPassword"
              :maxlength="72"
              placeholder="至少 8 位"
              autocomplete="new-password" /></a-form-item
          ><a-form-item label="确认密码"
            ><a-input-password
              v-model:value="passwordForm.confirmPassword"
              :maxlength="72"
              autocomplete="new-password" /></a-form-item></a-form
      ></a-modal>
      <a-modal v-model:open="feedbackOpen" title="问题优化反馈" :confirm-loading="feedbackSaving" @ok="submitFeedback">
        <a-form layout="vertical"><a-form-item label="反馈类型"><a-select v-model:value="feedback.category" :options="[{label:'问题反馈',value:'issue'},{label:'功能优化',value:'optimization'},{label:'其他',value:'other'}]" /></a-form-item><a-form-item label="内容"><a-textarea v-model:value="feedback.content" :maxlength="1000" :rows="5" placeholder="请描述遇到的问题或希望优化的功能（至少5字）" show-count /></a-form-item></a-form>
      </a-modal>
    </div>
  </div>
</template>
<script setup lang="ts">

import PageIntro from "../../components/PageIntro.vue";
import { message, Modal } from "ant-design-vue";
import { storage } from "../../utils/storage";
import router from "../../router/index";

import { ref, computed } from "vue";
import { onMounted } from "vue";
import type { MarketProfile } from "../../types/market";
import { request, loadDialCodeDict, getDialCodeOptions } from "../../utils/api";

const logged = ref(false),
  profile = ref<MarketProfile>({ accountType: "personal" }),
  editing = ref(false),
  saving = ref(false),
  preferenceSaving = ref(false),
  feedbackOpen = ref(false),
  feedbackSaving = ref(false),
  passwordOpen = ref(false),
  passwordSaving = ref(false);
const feedback = ref({ category: "issue", content: "" });
const passwordForm = ref({ newPassword: "", confirmPassword: "" });
const verification: Record<string, string> = {
  pending: "待认证",
  approved: "已认证",
  rejected: "认证未通过",
};
const fields = [
  { key: "company", label: "企业（选填）", placeholder: "公司名称", max: 100 },
  { key: "contact", label: "联系人", placeholder: "姓名", max: 60 },
  { key: "wechat", label: "微信", placeholder: "微信号", max: 60 },
  { key: "phone", label: "电话", placeholder: "号码，如 13800000000", max: 20 },
  {
    key: "license",
    label: "企业认证",
    placeholder: "统一社会信用代码（选填）",
    max: 40,
  },
];
const visibleFields = computed(() =>
  profile.value.accountType === "enterprise"
    ? fields
    : fields.filter(
        (field) => field.key !== "company" && field.key !== "license",
      ),
);
const dialCodes = ref(getDialCodeOptions()),
  dialCodeLabels = computed(() => dialCodes.value.map((item) => item.label));
const dialIndex = ref(
    Math.max(
      0,
      dialCodes.value.findIndex((item) => item.value === "86"),
    ),
  ),
  phoneNumber = ref("");
function login() {
  router.push("/pages/login/index");
}
function splitPhone(raw = "") {
  const value = String(raw);
  const code = value.startsWith("+")
    ? dialCodes.value
        .slice()
        .sort((a, b) => b.value.length - a.value.length)
        .find((item) => value.startsWith(`+${item.value}`))
    : null;
  if (code) {
    dialIndex.value = dialCodes.value.indexOf(code);
    phoneNumber.value = value.slice(code.value.length + 1);
    return;
  }
  dialIndex.value = Math.max(
    0,
    dialCodes.value.findIndex((item) => item.value === "86"),
  );
  phoneNumber.value = value.replace(/\D/g, "");
}
async function loadProfile() {
  logged.value = !!storage.get("market-token");
  if (!logged.value) return;
  try {
    profile.value = await request<MarketProfile>("/profile");
    splitPhone(profile.value.phone);
  } catch {}
}
function validPhone() {
  const number = String(phoneNumber.value || "").trim();
  if (!number) return true;
  if (!/^\d+$/.test(number)) return false;
  const prefix = dialCodes.value[dialIndex.value]?.value || "86";
  if (prefix === "86") return /^1[3-9]\d{9}$/.test(number);
  return (
    number.length >= 4 &&
    prefix.length + number.length <= 15 &&
    number[0] !== "0"
  );
}
async function saveProfile() {
  if (saving.value) return;
  if (!validPhone()) {
    message.info(
      (dialCodes.value[dialIndex.value]?.value || "86") === "86"
        ? "请输入有效的 11 位手机号"
        : "请输入有效的国际电话号码",
    );
    return;
  }
  saving.value = true;
  try {
    const prefix = dialCodes.value[dialIndex.value]?.value || "86";
    profile.value.phone = phoneNumber.value
      ? `+${prefix}${String(phoneNumber.value).trim()}`
      : "";
    await request("/profile", "PUT", profile.value);
    editing.value = false;
    await loadProfile();
    message.success("已保存");
  } catch {
  } finally {
    saving.value = false;
  }
}
async function setContactPreference(value: boolean) {
  const previous = !!profile.value.autoApproveContact;
  profile.value.autoApproveContact = value;
  preferenceSaving.value = true;
  try { await request("/profile", "PUT", profile.value); message.success(value ? "已开启自动通过" : "已切换为手动审核"); }
  catch { profile.value.autoApproveContact = previous; }
  finally { preferenceSaving.value = false; }
}
async function submitFeedback() {
  if (feedback.value.content.trim().length < 5) { message.info("请填写至少 5 个字"); return; }
  feedbackSaving.value = true;
  try { await request("/feedback", "POST", { ...feedback.value, content: feedback.value.content.trim() }); message.success("反馈已提交"); feedbackOpen.value = false; feedback.value = { category: "issue", content: "" }; }
  finally { feedbackSaving.value = false; }
}
async function changePassword() {
  if (passwordSaving.value) return;
  const { newPassword, confirmPassword } = passwordForm.value;
  if (newPassword.length < 8 || newPassword.length > 72) {
    message.info("新密码长度需为 8–72 位");
    return;
  }
  if (newPassword !== confirmPassword) {
    message.info("两次输入的密码不一致");
    return;
  }
  passwordSaving.value = true;
  try {
    await request("/password", "PUT", { newPassword });
    passwordOpen.value = false;
    passwordForm.value = { newPassword: "", confirmPassword: "" };
    message.info("密码已修改");
  } catch {
  } finally {
    passwordSaving.value = false;
  }
}
function logout() {
  Modal.confirm({
    title: "退出登录？",
    onOk() {
      storage.remove("market-token");
      logged.value = false;
      profile.value = { accountType: "personal" };
      editing.value = false;
    },
  });
}
onMounted(async () => {
  await loadDialCodeDict();
  dialCodes.value = getDialCodeOptions();
  dialIndex.value = Math.max(
    0,
    dialCodes.value.findIndex((item) => item.value === "86"),
  );
  await loadProfile();
});

</script>
