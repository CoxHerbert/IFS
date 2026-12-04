# 海运供需用户端

独立 uni-app（Vue 3）+ Wot UI 工程，支持 H5 和微信小程序。

业务接口集中在 `src/api`，通用请求与查询参数方法位于 `src/utils`；Pinia 在 `src/stores` 管理登录态及供需/电话区号字典状态。

```sh
npm install
npm run dev:h5
npm run build:h5
npm run build:mp-weixin
```

H5 生产包由 `deploy/package-frontend.ps1 -Target market` 构建，部署到 `market.baozenan.online`；微信小程序的 request 合法域名也使用该域名。

开发环境默认连接 `https://api.baozenan.online/admin-api`；生产环境使用新域名 `https://market.baozenan.online/admin-api`。分别由 `.env.development` 和 `.env.production` 配置；如需临时连接本地后端，可用未提交的 `.env.local` 覆盖。微信小程序需在微信后台将 `market.baozenan.online` 配置为 request 合法域名，并在 `src/manifest.json` 填写自己的 AppID。

先在数据库执行 `../server/sql/20261202_market.sql`，为管理员角色分配新增菜单权限。注册用户后，在“我的”完善公司、联系人、微信或国际格式电话，再发布信息。信用代码用于提交企业认证，由管理员线下核验。

微信小程序微信登录/手机号绑定还需执行 `../server/sql/20261204_market_wechat_login.sql`，并在后端服务环境变量配置 `WECHAT_MINI_APP_SECRET`（AppID 默认使用本项目的 `wxdcdaf250971f22cb`，也可配置 `WECHAT_MINI_APP_ID` 覆盖）。小程序登录页会自动使用 `wx.login` 登录或创建账号；用户在“我的”点击“微信授权绑定手机号”后，手机号会写入市场用户表，并同步到 `sys_user.phonenumber`（中国大陆号码）。后台“市场管理 → 账户认证”列表可查看微信授权手机号。

- 大厅：供给 / 需求、港口、最高价格、最早船期、价格排序、分页、联系、举报。
- 发布：整柜信息，价格留空即面议，有效期最多90天；新增和修改均待审核。
- 我的：企业资料、认证状态、发布管理、编辑与下架。
- 无自动填充的演示报价；接口失败显示错误，可手动重试。

仅提供信息联系，不提供订舱、收款、履约和站内聊天。

H5 使用 history 路由（URL 不带 #）。生产 Web 服务器需将应用路由回退至 index.html（Nginx 可用 `try_files $uri $uri/ /index.html;`），并保持 /api 代理规则优先匹配；否则直接刷新子路由会返回 404。
