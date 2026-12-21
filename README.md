# LazySci SVA 0.5

v0.5 支持含英文句点的 Token Plan Key，输入时只在浏览器检查格式，点击开始后才提交。
[短剧工作台](https://sva.lazysci.com/film) · [口播工作台](https://sva.lazysci.com/)

## 小挖掘机篇 EP01

Windows x64 安装 Node.js 22 或 24，解压并双击 start.cmd。首次启动通过 npm ci 安装 FFmpeg，需要网络。其他平台运行 npm ci 后执行 node local.js。打开 http://127.0.0.1:18737/film ，使用北京 Token Plan 专用 sk-sp- 密钥。无需手动上传素材。保留命令行窗口，电脑不要休眠。

点击生成会消耗额度。按序生成 18 个 HappyWan 有声镜头，合计请求 122 秒。逐镜下载、统一画幅、按预定时长裁切、硬切拼接、加剧本字幕与提示字，另加 1 秒文字落版。下载 EP01.mp4 和 EP01.srt。没有语音识别或独立配乐，语速、台词偏差和真人一致性需看片检查。字幕按剧本分配，不保证逐字同步。

同一 Key 同一数据目录复用一份进度。浏览器保存访问凭证，勿在共用设备保留站点数据。服务器运行期间使用 Key，不把 Key 写入进度文件。暂停会等当前镜下载完。重启后用同一 Key 续跑。若提交结果未知，在百炼核对后填写任务编号，仅当确认未创建任务时填 RETRY。已失败的镜头重新提交会再次消耗额度。任务编号和下载链接会过期，请及时续跑。切换设备、服务或密钥前先检查任务，避免重复付费。

## 部署

Node.js 22/24 单实例常驻，HTTPS 反代保留 Host，npm ci --include=optional，npm run build，npm start。沿用 PORT 和可选 SVA_PASSWORD（用户名 sva）。建议设密码并将 SVA_DATA 指向站点目录外的持久可写目录，默认 .sva-data。需要支持启动子进程，可用 FFMPEG_PATH 指向含 libass 和 libx264 的 FFmpeg。勿将素材、进度或成片目录作为静态目录公开。运行期间不要重新部署。站点收到密钥后转发至百炼，仅在信任部署环境时使用。不同实例之间不共享锁。原片和结果保留在数据目录，归档后自行清理。

npm test 运行基本检查。设置 SVA_TEST_VIDEO 为至少 8 秒带音轨的本地测试 MP4 可模拟生成、续跑与剪辑，不访问付费 API。字幕使用 Noto Sans CJK SC 子集，许可见 film/OFL.txt。

## 原口播工作台

[工作台](https://sva.lazysci.com/) · [开通与配置](docs/configuration.md)

输入主题和受众，通义千问提炼标题、中文口播稿及发布简介。确认后由百炼 Wan 3.0 标准版生成一段带人声的竖屏视频。默认 10 秒，支持 15 或 30 秒。封面单独导出。口播页不含短剧字幕与合成功能。

## 部署

Node.js 22 或 24。SiteGround 选择 Custom、main、npm，开启 lock file。npm ci 安装，npm run build 检查，npm start 启动。使用平台 PORT，默认 3000。运行 npm test 使用模拟百炼响应。无配置时为免费模板模式。

右上角 API 设置支持本机密码和加密存储。仅 HTTPS 环境启用付费功能。草稿和最近任务编号保存在当前浏览器，旧版草稿不会自动迁移。无持久队列或费用硬上限。

