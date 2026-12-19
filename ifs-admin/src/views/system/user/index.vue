<template>
  <div class="app-container">
    <div class="user-page-layout">
      <aside class="user-page-aside">
        <div class="panel-shell">
          <div class="panel-title">部门筛选</div>
          <div class="head-container">
          <a-input v-model:value="deptName" allow-clear placeholder="请输入部门名称" />
          </div>
          <div class="dept-tree-wrap">
            <a-tree
              :tree-data="filteredDeptOptions"
              :field-names="{ title: 'label', key: 'id', children: 'children' }"
              :expanded-keys="deptExpandedKeys"
              :auto-expand-parent="true"
              @expand="keys => (deptExpandedKeys = keys)"
              @select="handleNodeSelect"
            />
          </div>
        </div>
      </aside>

      <section class="user-page-main">
        <div class="panel-shell">
          <a-form v-show="showSearch" :model="queryParams" layout="inline" class="search-form">
            <a-form-item label="用户名称"><a-input v-model:value="queryParams.userName" allow-clear placeholder="请输入用户名称" @pressEnter="handleQuery" /></a-form-item>
            <a-form-item label="手机号码"><a-input v-model:value="queryParams.phonenumber" allow-clear placeholder="请输入手机号码" @pressEnter="handleQuery" /></a-form-item>
            <a-form-item label="状态"><a-select v-model:value="queryParams.status" allow-clear placeholder="请选择状态" style="width: 140px" :options="statusOptions" /></a-form-item>
            <a-form-item label="创建时间"><a-range-picker v-model:value="dateRange" value-format="YYYY-MM-DD" /></a-form-item>
            <a-form-item><a-space><a-button type="primary" @click="handleQuery">搜索</a-button><a-button @click="resetQuery">重置</a-button><a-button @click="showSearch = !showSearch">{{ showSearch ? "隐藏搜索" : "显示搜索" }}</a-button></a-space></a-form-item>
          </a-form>

          <div v-show="showSearch" class="toolbar-spacer"></div>

          <div class="user-toolbar">
            <a-space>
              <a-button type="primary" @click="handleAdd" v-hasPermi="['system:user:add']">新增</a-button>
              <a-button :disabled="single" @click="handleUpdate()" v-hasPermi="['system:user:edit']">修改</a-button>
              <a-button danger :disabled="multiple" @click="handleDelete()" v-hasPermi="['system:user:remove']">删除</a-button>
              <a-button @click="handleImport" v-hasPermi="['system:user:import']">导入</a-button>
              <a-button @click="handleExport" v-hasPermi="['system:user:export']">导出</a-button>
            </a-space>
            <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" :columns="columns" />
          </div>

          <a-table
            :loading="loading"
            :data-source="userList"
            :columns="tableColumns"
            :pagination="false"
            :row-selection="rowSelection"
            row-key="userId"
          >
            <template #bodyCell="{ column, record }">
              <a-tag v-if="column.key === 'registrationSource'" :color="record.registrationSource === 'market' ? 'blue' : 'default'">{{ record.registrationSource === 'market' ? '用户端' : '管理端' }}</a-tag>
              <a-switch v-else-if="column.key === 'status'" :checked="record.status === '0'" @change="checked => handleStatusChange(record, checked)" />
              <span v-else-if="column.key === 'createTime'">{{ parseTime(record.createTime) }}</span>
              <a-space v-else-if="column.key === 'action' && record.userId !== 1">
                <a-button type="link" @click="handleUpdate(record)" v-hasPermi="['system:user:edit']">修改</a-button>
                <a-button type="link" danger @click="handleDelete(record)" v-hasPermi="['system:user:remove']">删除</a-button>
                <a-dropdown>
                  <a-button type="link" @click.prevent>更多</a-button>
                  <template #overlay><a-menu @click="({ key }) => handleCommand(key, record)"><a-menu-item key="handleResetPwd" v-hasPermi="['system:user:resetPwd']">重置密码</a-menu-item><a-menu-item key="handleAuthRole" v-hasPermi="['system:user:edit']">分配角色</a-menu-item></a-menu></template>
                </a-dropdown>
              </a-space>
              <span v-else-if="column.key === 'action'"></span>
            </template>
          </a-table>

          <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="handlePageChange" />
        </div>
      </section>
    </div>

    <a-modal v-model:open="open" :title="title" width="720px" :footer="null" :mask-closable="false" destroy-on-close>
      <a-form ref="userFormRef" :model="form" :rules="rules" :label-col="{ style: { width: '90px' } }">
        <a-row :gutter="16">
          <a-col :span="12"><a-form-item label="用户昵称" name="nickName"><a-input v-model:value="form.nickName" :maxlength="30" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="归属部门" name="deptId"><a-tree-select v-model:value="form.deptId" :tree-data="deptOptions" :field-names="{ value: 'id', label: 'label', children: 'children' }" allow-clear show-search tree-default-expand-all /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="手机号码" name="phonenumber"><a-input v-model:value="form.phonenumber" :maxlength="11" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="邮箱" name="email"><a-input v-model:value="form.email" :maxlength="50" /></a-form-item></a-col>
          <a-col v-if="form.userId === undefined" :span="12"><a-form-item label="用户名称" name="userName"><a-input v-model:value="form.userName" :maxlength="30" /></a-form-item></a-col>
          <a-col v-if="form.userId === undefined" :span="12"><a-form-item label="用户密码" name="password"><a-input-password v-model:value="form.password" :maxlength="20" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="用户性别" name="sex"><a-select v-model:value="form.sex" :options="sexOptions" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="状态" name="status"><a-radio-group v-model:value="form.status"><a-radio v-for="item in sysNormalDisableOptions" :key="item.value" :value="item.value">{{ item.label }}</a-radio></a-radio-group></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="岗位" name="postIds"><a-select v-model:value="form.postIds" mode="multiple" allow-clear :options="postSelectOptions" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="角色" name="roleIds"><a-select v-model:value="form.roleIds" mode="multiple" allow-clear :options="roleSelectOptions" /></a-form-item></a-col>
          <a-col :span="24"><a-form-item label="备注" name="remark"><a-textarea v-model:value="form.remark" :rows="3" /></a-form-item></a-col>
        </a-row>
      </a-form>
      <template #footer>
        <a-space><a-button @click="cancel">取消</a-button><a-button type="primary" @click="submitForm">确定</a-button></a-space>
      </template>
    </a-modal>

    <a-modal v-model:open="resetPwd.open" title="重置密码" :confirm-loading="resetPwd.loading" :mask-closable="false" @ok="submitResetPwd" @cancel="cancelResetPwd">
      <a-form ref="resetPwdFormRef" :model="resetPwd" :rules="resetPwdRules" :label-col="{ style: { width: '90px' } }">
        <a-form-item label="新密码" name="password"><a-input-password v-model:value="resetPwd.password" placeholder="请输入 5 到 20 位新密码" :maxlength="20" /></a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="upload.open"
      :title="upload.title"
      width="400px"
      :mask-closable="false"
      @ok="submitFileForm"
      @cancel="upload.open = false"
    >
      <a-upload-dragger
        ref="uploadRef"
        v-model:file-list="uploadFileList"
        name="file"
        :max-count="1"
        accept=".xlsx,.xls"
        :headers="upload.headers"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :disabled="upload.isUploading"
        :before-upload="beforeUpload"
        @change="handleUploadChange"
      >
        <p class="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p class="ant-upload-text">将文件拖到此处，或点击上传</p>
        <p class="ant-upload-hint">仅允许导入 xls、xlsx 格式文件。</p>
      </a-upload-dragger>

      <div class="upload-tips">
        <span>仅允许导入 xls、xlsx 格式文件。</span>
        <a-button type="link" size="small" @click="importTemplate">下载模板</a-button>
      </div>

      <template #footer>
        <a-space>
          <a-button @click="upload.open = false">取消</a-button>
          <a-button type="primary" :loading="upload.isUploading" @click="submitFileForm">确定</a-button>
        </a-space>
      </template>
    </a-modal>
  </div>
</template>

<script setup name="User">
import { InboxOutlined } from "@ant-design/icons-vue";
import { getToken } from "@/utils/auth";
import { listDept } from "@/api/system/dept";
import {
  addUser,
  changeUserStatus,
  delUser,
  getUser,
  listUser,
  resetUserPwd,
  updateUser
} from "@/api/system/user";

const router = useRouter();
const { proxy } = getCurrentInstance();
const { sys_normal_disable, sys_user_sex } = proxy.useDict("sys_normal_disable", "sys_user_sex");

const uploadRef = ref();
const userFormRef = ref();
const resetPwdFormRef = ref();

const loading = ref(false);
const showSearch = ref(true);
const open = ref(false);
const title = ref("");
const total = ref(0);
const deptName = ref("");
const dateRange = ref();
const userList = ref([]);
const ids = ref([]);
const single = ref(true);
const multiple = ref(true);
const deptOptions = ref([]);
const deptExpandedKeys = ref([]);
const postOptions = ref([]);
const roleOptions = ref([]);
const uploadFileList = ref([]);
const initPassword = ref(undefined);
const selectedRowKeys = ref([]);
const resetPwd = reactive({ open: false, loading: false, userId: undefined, userName: "", password: "" });
const resetPwdRules = { password: [{ required: true, message: "用户密码不能为空" }, { min: 5, max: 20, message: "用户密码长度必须介于 5 和 20 之间" }] };

const columns = ref([
  { key: 0, label: "用户编号", visible: true },
  { key: 1, label: "用户名称", visible: true },
  { key: 2, label: "用户昵称", visible: true },
  { key: 3, label: "部门", visible: true },
  { key: 4, label: "手机号码", visible: true },
  { key: 5, label: "状态", visible: true },
  { key: 6, label: "创建时间", visible: true },
  { key: 7, label: "注册端", visible: true }
]);

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  userName: undefined,
  phonenumber: undefined,
  status: undefined,
  deptId: undefined
});

const form = reactive({
  userId: undefined,
  deptId: undefined,
  userName: undefined,
  nickName: undefined,
  password: undefined,
  phonenumber: undefined,
  email: undefined,
  sex: "2",
  status: "0",
  remark: undefined,
  postIds: [],
  roleIds: []
});

const rules = {
  userName: [
    { required: true, message: "用户名称不能为空" },
    { min: 2, max: 20, message: "用户名称长度必须介于 2 和 20 之间" }
  ],
  nickName: [{ required: true, message: "用户昵称不能为空" }],
  password: [
    { required: true, message: "用户密码不能为空" },
    { min: 5, max: 20, message: "用户密码长度必须介于 5 和 20 之间" }
  ],
  email: [{ pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "请输入正确的邮箱地址" }],
  phonenumber: [{ pattern: /^1[3-9][0-9]\d{8}$/, message: "请输入正确的手机号码" }]
};

const upload = reactive({
  open: false,
  title: "",
  isUploading: false,
  updateSupport: 0,
  headers: {
    Authorization: "Bearer " + getToken()
  },
  url: import.meta.env.VITE_APP_BASE_API + "system/user/importData"
});

const sysNormalDisableOptions = computed(() => sys_normal_disable.value || []);
const sysUserSexOptions = computed(() => sys_user_sex.value || []);
const statusOptions = computed(() => sysNormalDisableOptions.value.map(item => ({ label: item.label, value: item.value })));
const sexOptions = computed(() => sysUserSexOptions.value.map(item => ({ label: item.label, value: item.value })));
const postSelectOptions = computed(() => postOptions.value.map(item => ({ label: item.postName, value: item.postId, disabled: item.status === 1 })));
const roleSelectOptions = computed(() => roleOptions.value.map(item => ({ label: item.roleName, value: item.roleId, disabled: item.status === 1 })));
const tableColumns = computed(() => [
  { title: "用户编号", dataIndex: "userId", key: "userId", width: 90, align: "center", hidden: !columns.value[0].visible },
  { title: "用户名称", dataIndex: "userName", key: "userName", align: "center", hidden: !columns.value[1].visible },
  { title: "用户昵称", dataIndex: "nickName", key: "nickName", align: "center", hidden: !columns.value[2].visible },
  { title: "部门", dataIndex: "deptName", key: "deptName", align: "center", hidden: !columns.value[3].visible },
  { title: "手机号码", dataIndex: "phonenumber", key: "phonenumber", align: "center", hidden: !columns.value[4].visible },
  { title: "注册端", dataIndex: "registrationSource", key: "registrationSource", align: "center", hidden: !columns.value[7].visible },
  { title: "状态", dataIndex: "status", key: "status", align: "center", hidden: !columns.value[5].visible },
  { title: "创建时间", dataIndex: "createTime", key: "createTime", align: "center", hidden: !columns.value[6].visible },
  { title: "操作", key: "action", width: 220, align: "center", fixed: "right" }
].filter(column => !column.hidden));
const rowSelection = computed(() => ({ selectedRowKeys: selectedRowKeys.value, onChange: handleSelectionChange }));

const filteredDeptOptions = computed(() => {
  if (!deptName.value) {
    return deptOptions.value;
  }
  return filterTreeByLabel(deptOptions.value, deptName.value);
});

function filterTreeByLabel(tree = [], keyword) {
  return tree
    .map(item => {
      const children = item.children?.length ? filterTreeByLabel(item.children, keyword) : [];
      if (item.label?.includes(keyword) || children.length) {
        return {
          ...item,
          children
        };
      }
      return null;
    })
    .filter(Boolean);
}

function getAllTreeKeys(tree = []) {
  const keys = [];
  const loop = list => {
    list.forEach(item => {
      keys.push(item.id);
      if (item.children?.length) {
        loop(item.children);
      }
    });
  };
  loop(tree);
  return keys;
}

function getTreeselect() {
  listDept().then(response => {
    deptOptions.value = proxy.handleProps(response.data, "deptId", "deptName");
    deptExpandedKeys.value = getAllTreeKeys(deptOptions.value);
  });
}

function getList() {
  loading.value = true;
  listUser(proxy.addDateRange(queryParams, dateRange.value)).then(res => {
    loading.value = false;
    userList.value = res.data.rows || [];
    total.value = res.data.total || 0;
  }).catch(() => {
    loading.value = false;
  });
}

function handleNodeSelect(selectedKeys) {
  queryParams.deptId = selectedKeys?.[0] || undefined;
  queryParams.pageNum = 1;
  getList();
}

function handleQuery() {
  queryParams.pageNum = 1;
  getList();
}

function resetQuery() {
  dateRange.value = [];
  queryParams.userName = undefined;
  queryParams.phonenumber = undefined;
  queryParams.status = undefined;
  queryParams.deptId = undefined;
  getList();
}

function handleSelectionChange(keys) {
  selectedRowKeys.value = keys;
  ids.value = keys;
  single.value = keys.length !== 1;
  multiple.value = !keys.length;
}

function handlePageChange({ page, limit }) {
  queryParams.pageNum = page;
  queryParams.pageSize = limit;
  getList();
}

function handleDelete(row = {}) {
  const userIds = row.userId || ids.value;
  proxy.$modal.confirm(`是否确认删除用户编号为“${userIds}”的数据项？`).then(() => {
    return delUser(userIds);
  }).then(() => {
    getList();
    proxy.$modal.msgSuccess("删除成功");
  }).catch(() => {});
}

function handleExport() {
  proxy.download(
    "system/user/export",
    { ...proxy.addDateRange(queryParams, dateRange.value) },
    `user_${Date.now()}.xlsx`
  );
}

function handleStatusChange(row, checked) {
  const previousStatus = row.status;
  row.status = checked ? "0" : "1";
  const text = checked ? "启用" : "停用";
  proxy.$modal.confirm(`确认要${text}“${row.userName}”用户吗？`).then(() => {
    return changeUserStatus(row.userId, row.status);
  }).then(() => {
    proxy.$modal.msgSuccess(`${text}成功`);
  }).catch(() => {
    row.status = previousStatus;
  });
}

function handleCommand(command, row) {
  if (command === "handleResetPwd") {
    handleResetPwd(row);
  }
  if (command === "handleAuthRole") {
    handleAuthRole(row);
  }
}

function handleAuthRole(row) {
  router.push("/system/user-auth/role/" + row.userId);
}

function handleResetPwd(row) {
  resetPwd.userId = row.userId;
  resetPwd.userName = row.userName;
  resetPwd.password = "";
  resetPwd.open = true;
}

function cancelResetPwd() {
  resetPwd.open = false;
  resetPwd.loading = false;
  resetPwd.userId = undefined;
  resetPwd.userName = "";
  resetPwd.password = "";
  resetPwdFormRef.value?.clearValidate?.();
}

async function submitResetPwd() {
  try {
    await resetPwdFormRef.value.validate();
    resetPwd.loading = true;
    await resetUserPwd(resetPwd.userId, resetPwd.password);
    proxy.$modal.msgSuccess(`“${resetPwd.userName}”的密码已重置`);
    cancelResetPwd();
  } catch (error) {
    if (error?.errorFields) return;
  } finally {
    resetPwd.loading = false;
  }
}

function handleImport() {
  upload.title = "用户导入";
  upload.open = true;
  uploadFileList.value = [];
}

function importTemplate() {
  proxy.download("system/user/importTemplate", {}, `user_template_${Date.now()}.xlsx`);
}

function beforeUpload() {
  return false;
}

function handleUploadChange(info) {
  uploadFileList.value = info.fileList.slice(-1);
  if (info.file.status === "uploading") {
    upload.isUploading = true;
  }
  if (info.file.status === "done") {
    upload.open = false;
    upload.isUploading = false;
    uploadFileList.value = [];
    proxy.$alert(info.file.response.msg, "导入结果", { dangerouslyUseHTMLString: true });
    getList();
  }
  if (info.file.status === "error") {
    upload.isUploading = false;
    proxy.$modal.msgError("上传失败");
  }
}

function submitFileForm() {
  if (!uploadFileList.value.length) {
    proxy.$modal.msgError("请选择要上传的文件");
    return;
  }
  upload.isUploading = true;
  uploadRef.value?.upload?.(uploadFileList.value[0]);
}

function resetFormModel() {
  Object.assign(form, {
    userId: undefined,
    deptId: undefined,
    userName: undefined,
    nickName: undefined,
    password: undefined,
    phonenumber: undefined,
    email: undefined,
    sex: "2",
    status: "0",
    remark: undefined,
    postIds: [],
    roleIds: []
  });
}

function cancel() {
  open.value = false;
  resetFormModel();
}

function handleAdd() {
  resetFormModel();
  getTreeselect();
  getUser().then(response => {
    postOptions.value = response.data.posts || [];
    roleOptions.value = response.data.roles || [];
    open.value = true;
    title.value = "添加用户";
    if (initPassword.value) {
      form.password = initPassword.value;
    }
  });
}

function handleUpdate(row = {}) {
  resetFormModel();
  getTreeselect();
  const userId = row.userId || ids.value[0];
  getUser(userId).then(response => {
    Object.assign(form, response.data.sysUser || {});
    postOptions.value = response.data.posts || [];
    roleOptions.value = response.data.roles || [];
    form.postIds = response.data.postIds || [];
    form.roleIds = response.data.roleIds || [];
    form.password = "";
    open.value = true;
    title.value = "修改用户";
  });
}

async function submitForm() {
  const errMap = await userFormRef.value?.validate?.().catch(err => err);
  if (errMap) {
    return;
  }
  const request = form.userId !== undefined ? updateUser(form) : addUser(form);
  request.then(() => {
    proxy.$modal.msgSuccess(form.userId !== undefined ? "修改成功" : "新增成功");
    open.value = false;
    getList();
  });
}

getTreeselect();
getList();
</script>

<style scoped>
.user-page-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.user-page-aside,
.user-page-main {
  min-width: 0;
}

.panel-shell {
  padding: 18px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
}

.panel-title {
  margin-bottom: 16px;
  color: #1f2937;
  font-size: 15px;
  font-weight: 700;
}

.head-container {
  margin-bottom: 16px;
}

.dept-tree-wrap {
  max-height: calc(100vh - 260px);
  overflow: auto;
  padding-right: 4px;
}

.toolbar-spacer {
  height: 4px;
}

.user-toolbar {
  padding-top: 0;
}

.pager-wrap {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.action-links {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.more-link {
  color: #1677ff;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.upload-tips {
  margin-top: 12px;
  text-align: center;
}

@media (max-width: 992px) {
  .user-page-layout {
    grid-template-columns: 1fr;
  }

  .dept-tree-wrap {
    max-height: 320px;
  }
}
</style>
