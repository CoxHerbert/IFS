# 前端 HTTP 请求封装

五个前端工程统一依赖 Axios 1.23.0。业务 API、文件上传、用户导入和下载均通过所属工程的请求入口发起。

| 工程 | 请求入口 | 地址配置 | 凭据 |
| --- | --- | --- | --- |
| ifs-admin | `src/utils/request.ts` | `VITE_APP_BASE_API` | 自动附加管理端 Bearer Token |
| ifs-portal | `src/api/client.ts` | `VITE_API_BASE`，开发默认 `/api` | 普通请求携带 Token，`requestPublic` 不携带 |
| ifs-sky | `src/api/client.ts` | `VITE_API_BASE`，默认 `/api` | 携带匿名 Cookie，不使用登录 Token |
| ifs-market | `src/utils/http.ts` | `VITE_API_BASE`，默认 `https://market.baozenan.online/admin-api` | 调用时指定业务 Token |
| ifs-ledger | `src/utils/http.ts` | `VITE_LEDGER_API_BASE` | 调用时指定记账 Token |

记账 H5 默认 `/ledger-api`，使用开发代理或生产 Nginx；记账小程序默认 `https://ledger.baozenan.online/ledger-api`。环境变量可覆盖默认值。微信和支付宝后台需登记各自实际使用的 request 合法域名。

## 使用约定

- 新增 API 使用已有请求入口，不在页面直接调用 `fetch`、Axios 或平台网络 API。
- 门户 `request` 保留方法和 JSON 参数，`requestMultipart` 传入 FormData，`requestPublic` 用于公开接口。
- 天空岛的普通请求、画作上传和点赞均保持免登录；请求层统一启用 `withCredentials`。
- 管理端下载使用 `requestFile` 保留响应头，普通二进制 API 仍返回 Blob。上传传入 FormData，浏览器负责 multipart boundary。
- 小程序和记账的 `uni-adapter.ts` 是 Axios 的平台传输适配器，仅此处调用 `uni.request` / `uni.uploadFile`。所有业务请求仍经过 Axios 的参数处理、超时配置和错误处理。
- 小程序图片检测接口返回 `{status}`，使用 `uploadFile` / `requestJson`；其他接口使用 `request` 解包 `{code,msg,data}`。
- 默认超时为 15 秒；管理端保留 10 秒。失败继续由原有页面或提示层处理，主动取消不转换为网络错误。

## 验证

先按各工程现有包管理器安装依赖，然后在仓库根目录运行：

```powershell
node --test tests/http-clients.test.cjs
```

测试覆盖鉴权、公开接口、401、Cookie、无效响应、上传 FormData、原生上传边界、下载响应头、超时和取消请求。扫描测试还会阻止业务页面新增绕过请求封装的调用。

构建命令保持原样：管理端 `npm run build:prod`，门户和天空岛 `npm run build`，供需与记账 `npm run build:h5`。小程序分别运行 `npm run build:mp-weixin`，记账另支持 `npm run build:mp-alipay`。
