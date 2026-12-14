# LazySci SVA 0.3

[工作台](https://sva.lazysci.com/) · [开通与配置](docs/configuration.md)

输入主题和受众，通义千问提炼标题、中文口播稿及发布简介。确认后由百炼 Wan 3.0 标准版生成一段带人声的竖屏视频。默认 10 秒，支持 15 或 30 秒。封面单独导出。未实现自动发布、跨镜头人物锁定、精确逐字对口型或字幕合成。

## 部署

Node.js 22 或 24。SiteGround 选择 Custom、main、npm，开启 lock file。npm ci 安装，npm run build 检查，npm start 启动。使用平台 PORT，默认 3000。运行 npm test 使用模拟百炼响应。无配置时为免费模板模式。

右上角 API 设置支持本机密码和加密存储。仅 HTTPS 环境启用付费功能。草稿和最近任务编号保存在当前浏览器，旧版草稿不会自动迁移。无持久队列或费用硬上限。
