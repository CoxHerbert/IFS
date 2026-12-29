# 海运供需门户

Vue 3 + Ant Design Vue 4 + Vue Router + Vite 工程，支持 PC 和手机浏览器。供需功能由 `ifs-market` 迁入；微信小程序继续使用 `../ifs-market`。

## 运行

```sh
npm ci
npm run dev
npm run build
npm run preview
```

兼容原 H5 命令 `npm run dev:h5` 和 `npm run build:h5`。构建产物位于 `dist`，在仓库根目录执行 `./deploy/package-frontend.ps1 -Target portal` 可生成 `ifs-portal.zip`。

## 接口与部署

开发与生产环境默认均连接正式 API `https://api.baozenan.online/admin-api`，分别在 `.env.development` 和 `.env.production` 配置。需要临时连接本地后端时，可在未提交的 `.env.local` 中覆盖 `VITE_API_BASE`。Vue Router 使用 history 路由，需要将页面路由回退到 `index.html`。

正式 API 主机的 `/admin-api/` 路径由 Nginx 转发至 Go 服务根路由，因此门户请求会到达 `/market/...` 接口。

先执行 `../server/sql/20261202_market.sql`，为管理员分配相关权限。门户保留登录注册、验证码、供给/需求筛选、分页、联系申请、举报、单条发布、群消息批量导入、发布编辑下架、企业资料与认证状态、修改密码等功能。

PC 使用顶部导航、宽屏筛选和双列信息卡片；手机使用底部导航和单列卡片。仅提供信息联系，不提供订舱、收款、履约或站内聊天。

## 天空岛独立站

画鸟功能已拆分至 ../ifs-sky。门户 /sky、/sky/draw、/sky/fly 和 /pages/birds/index 跳转到 http://sky.baozenan.online，并保留飞鸟查询参数。可用 VITE_SKY_URL 配置目标地址；本地联调设置为 http://localhost:5174。
