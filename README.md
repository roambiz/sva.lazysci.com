# SVA · 懒研科技数字人口播工作台

Node 22/24 单用户测试版。输入想法和受众，通义千问直接确定标题、口播稿与简介。编辑后确认一次，阿里云 2D 数字人负责配音、竖屏合成与内嵌字幕。页面每 15 秒查询，支持打开成片、保存字幕、导出 TXT 和独立 PNG 封面。未实现渠道发布、素材混剪和多账号。

## SiteGround

在 Node.js 应用中连接 roambiz/sva.lazysci.com 的 main，根目录为仓库根。安装 npm ci，构建 npm run build，启动 npm start。使用平台 PORT，默认 3000。部署后先检查 /health 和首页，再按面板值设置 sva.lazysci.com 解析与 HTTPS。关闭页面缓存。仅在 HTTPS 下开启付费配置。

## 环境变量

仅填在服务端环境变量，勿提交密钥。修改后重启。

- 全空时只开放免费模板，草稿保存在当前浏览器，适合测试界面。请勿在共享设备保存敏感资料。
- SVA_PASSWORD 设置至少 16 位随机 ASCII 密码，登录名 sva。未满足长度时云接口保持关闭。
- DASHSCOPE_API_KEY 使用北京百炼密钥。需要工作空间专属地址时加 WORKSPACE_ID。QWEN_MODEL 默认 qwen-flash。
- ALIBABA_CLOUD_ACCESS_KEY_ID 和 ALIBABA_CLOUD_ACCESS_KEY_SECRET 使用仅有 avatar:SubmitTextTo2DAvatarVideoTask 和 avatar:GetVideoTaskInfo 权限的 RAM 用户。
- AVATAR_ENDPOINT 从官方 OpenAPI 控制台复制对应地域的公网主机名，不带协议和路径。AVATAR_REGION 默认 cn-hangzhou。AVATAR_TENANT_ID 为数字租户编号，AVATAR_APP_ID 为已开通 2D 离线视频合成的应用编号。选用已获授权的竖屏资产及默认声音，可设 AVATAR_CODE 指定形象。
- [千问文档](https://help.aliyun.com/zh/model-studio/qwen-api-via-openai-chat-completions/) · [数字人提交](https://help.aliyun.com/en/avatar/avatar/developer-reference/api-avatar-2022-01-30-submittextto2davatarvideotask) · [任务查询](https://help.aliyun.com/zh/avatar/avatar/developer-reference/api-avatar-2022-01-30-getvideotaskinfo/)

## 验收

npm test 使用模拟云端响应。真实验证先核对报价和额度，设置云端消费提醒，再用一句口播测试。确认视频画面、声音、字幕及账单。视频和字幕地址有效期 7 天，请及时保存。保留任务编号，刷新后可手动查询。同一进程按标题与稿件去重 24 小时，失败也保留。重启或多实例不共享缓存，提交超时请先查控制台。没有硬性费用上限。
