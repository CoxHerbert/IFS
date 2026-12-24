# 拼豆工坊

选择图片并设定图纸长边为 24、32、48 或 64 格，即可按原图比例生成拼豆图纸。透明区域留空，非透明区域匹配内置配色。图纸包含色号和用量，可导出为 PNG。内置色号用于图纸索引，购买拼豆时可按颜色匹配。

图纸在设备上生成。微信小程序选图时会将缩小版图片发给 IFS 后端，后端转交微信做内容安全检测，检测通过后才接受该图片。后端不会保存检测图片。部署需要为 Go 服务设置对应小程序的 `WECHAT_MINI_APP_ID` 和 `WECHAT_MINI_APP_SECRET`，并在微信后台把 `market.baozenan.online` 配置为 uploadFile 合法域名。提审前需在体验版确认当前 AppID 可调用同步图片检测，以及正常、违规和接口失败三种结果的行为。

分享统计会在用户首次分享时通过微信登录取得匿名账号并写入后端。统计记录表示用户打开了分享流程。分享本身不发放免广告权益。

广告接入预留：登录后 `GET /market/ad-free` 返回当前账号免广告权益状态，广告展示前可查询。权益须由后续经过验证的激励广告、购买或管理操作单独发放；分享接口不会授予权益。部署后端前先执行 `server/sql/20261217_bead_sharing_ads.sql` 创建分享事件和权益表。

## 本地开发

- `npm ci` 安装依赖。
- `npm run dev:mp-weixin` 启动微信小程序开发构建，然后用微信开发者工具打开 `dist/dev/mp-weixin`。
- `npm run build:mp-weixin` 构建至 `dist/build/mp-weixin`。
- `npm run dev:h5` 启动浏览器预览。
- `npm run build:h5` 构建至 `dist/build/h5`。
