# 海运供需撮合

## 工程与入口

- `ifs-portal`：Vue 3 + Ant Design Vue 门户，支持 PC / 手机浏览器，功能由 `ifs-market` 迁入。
- `ifs-market`：保留 uni-app + Wot UI 用户端（H5 / 微信小程序）。
- `ifs-admin/src/views/market/index.vue`：海运供需 → 管理工作台。
- `server/app/market`：独立账户、JWT、供需、举报、认证 API。
- 迁移：`server/sql/20261202_market.sql`，创建供需、联系申请和反馈相关表/字段并添加管理菜单，执行后为对应角色分配权限并重新登录。

## 规则

用户可公开查询有效且审核通过的信息；登录后查看联系方式、举报及管理自己的信息。联系方式仅来自发布人的企业资料，不在公共列表暴露。供给和需求共用信息模型，价格单位 USD / 柜，空价格表示面议。供给必须有船期，需求船期选填，有效期至所选日期当天结束，最多90天。所有日期按服务端时区解释，部署时应设为 Asia/Shanghai。

新发布和编辑均设为 pending；管理员可通过、驳回或下架。查询时按数据库 CURDATE() 排除过期信息，无需等待定时任务；后台和个人中心显示“已过期”。手动下架后可以重新编辑提交审核。用户的所有修改和下架查询均绑定 account_id。

企业资料包括公司、联系人、微信、电话和信用代码。修改公司名或信用代码会重置认证状态。后台认证为人工核验结果，并非自动验证营业执照。每个发布用户可自行设置联系申请自动通过；关闭后由发布用户在门户或移动端联系记录审核。举报按用户与信息去重；同一信息收到3个不同账号的待处理举报后会自动下架并结案待处理举报，管理员也可手动下架或忽略。问题优化反馈由管理后台处理。登录注册按服务直接连接IP限流，每分钟最多10次；多副本部署应在网关配置统一限流。

## 接口

公共接口：`POST /market/auth/register`、`POST /market/auth/login`、`GET /market/listings`。

独立用户 Bearer JWT：`GET/PUT /market/profile`（含 `autoApproveContact`），`GET /market/mine`，`POST /market/listings`，`PUT/DELETE /market/listings/:id`，`POST /market/listings/:id/contact-requests`，`GET /market/contact-requests`，`PUT /market/contact-requests/:id`（发布人审核），`POST /market/listings/:id/reports`，`POST /market/feedback`。

管理端 JWT + 权限：`GET /market/admin/listings`、`PUT /market/admin/listings/:id/status`、`GET /market/admin/reports`、`PUT /market/admin/reports/:id`、`PUT /market/admin/reports/:id/withdraw`、`GET /market/admin/accounts`、`PUT /market/admin/accounts/:id/verify`、`GET /market/admin/feedback`、`PUT /market/admin/feedback/:id`。

权限：`market:listing:list/review`、`market:report:list/review`、`market:account:list/verify`。用户端 JWT 使用独立 issuer，不能使用管理端或台账 token 访问。

供需大厅、个人发布和后台列表均分页。举报处理需要同时具备供需审核及举报处理权限；反馈处理使用 `market:feedback:list/review` 权限。移动端联系申请、个人设置和反馈入口位于底部导航对应页面/账户中心。

## 上线

1. 执行 SQL，分配角色权限。
2. 部署 Go API 和管理端。
3. 配置用户端 API 地址；H5 代理 `/api`，小程序使用合法 HTTPS 域名与自己的 AppID。
4. 注册账号、完善资料、发布、审核、查询、联系、举报，再检查本人编辑下架流程。

本模块不创建订单，不参与订舱、收款或履约；不向数据库注入虚构报价。

验证记录：管理端生产构建、用户端 H5 与微信小程序构建通过；Go 模块测试覆盖有效期、价格、JWT 隔离、用户接口鉴权及登录限流。未对实际数据库执行迁移或完成数据联调。内置浏览器无法连接本地预览服务，页面视觉验收待本地启动后进行。
