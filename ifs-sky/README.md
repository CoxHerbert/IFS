# IFS Sky 天空岛

独立画鸟站，域名 https://sky.baozenan.online。首页 /、画板 /draw、飞鸟 /fly；兼容原 /sky 路径。

## 开发与构建

运行 npm ci，然后 npm run dev，访问 http://localhost:5174。
默认将 /api 转发到 http://localhost:8080。其他后端可在 .env.local 设置 SKY_API_TARGET；生产接口默认 /api，由 Nginx 转发到现有 Go 后端。
运行 npm run build，产物在 dist。在仓库根目录打包：powershell -File deploy/package-frontend.ps1 -Target sky。

## 部署

将 dist 内容发布到 /data/www/ifs-sky，使用 deploy/nginx/sky.baozenan.online.conf，执行 nginx -t 后重载 Nginx。配置包含 HTTP 跳转 HTTPS、SPA 回退和同域 API 代理。部署前需签发 sky 域名证书；已配置 Certbot webroot 自动续期。
无需登录即可绘画、提交、查看和点赞。请先执行 server/sql/20261229_market_sky_anonymous.sql，再部署后端。匿名 Cookie 用于记住本浏览器的作品及点赞；清除 Cookie 或更换浏览器后不会关联原作品。已有画作和点赞数保留。
后端需包含 sky 图片接口直接返回文件的修复，保证画作可加载。
门户旧 /sky 地址自动跳转独立域名。门户本地联调可设置 VITE_SKY_URL=http://localhost:5174。
