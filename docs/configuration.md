# SVA 0.1 首次配置与试片

2026-12-14 核对。先查 [阿里云下线公告](https://www.aliyun.com/notice/118726)。当前视频模块使用 DVH 2D 离线合成。2026-11-30 已停止新购，2027-11-30 停服。没有有效实例时只做第一阶段。百炼额度不能开通 DVH。不要为了启用按钮填写虚假凭据。

## 1　先验证选题和脚本

在 SiteGround 的 sva.lazysci.com 项目中进入 Site Tools → Node.js → Deployment Options，找到 Environment variables。每行单独添加一个 Key 和 Value，值不加引号，不要把密钥发到聊天或公开仓库。保存后重新部署或重启应用。无需更改 DNS 或构建命令。

| Key | Value |
|---|---|
| SVA_PASSWORD | 自行生成至少 16 位随机 ASCII 密码，建议 24 位以上 |
| DASHSCOPE_API_KEY | [百炼控制台](https://bailian.console.aliyun.com/) 北京地域 API Key |
| WORKSPACE_ID | 使用北京业务空间专属地址时填写对应空间 ID，不填完整 URL |
| QWEN_MODEL | 可省略，默认 qwen-flash，需有调用权限 |

打开 [工作台](https://sva.lazysci.com/)，用户名 sva，密码为上面的 SVA_PASSWORD。用无痕窗口确认首页要求登录。仅通过 HTTPS 使用，关闭站点页面缓存。

打开 [配置状态](https://sva.lazysci.com/config)。text 为 true 表示文本配置被读取，不能证明密钥有效。输入“工厂网站有访问却没有询盘”，受众填“外贸负责人”，点击“生成选题和口播稿”。检查标题、口播、发布简介。失败时核对空间 ID、密钥地域和模型权限。详见[百炼调用文档](https://help.aliyun.com/zh/model-studio/qwen-api-via-openai-chat-completions/)。

## 2　仅适用于已有有效 DVH 实例

确认开发者中心的实例支持 2D 文本离线视频合成，已配置可用的授权竖屏形象和声音。使用专用 RAM 用户，仅授予 avatar:SubmitTextTo2DAvatarVideoTask 和 avatar:GetVideoTaskInfo 权限。在同一环境变量区域增加下列配置。

| Key | Value |
|---|---|
| ALIBABA_CLOUD_ACCESS_KEY_ID | RAM 用户 AccessKey ID |
| ALIBABA_CLOUD_ACCESS_KEY_SECRET | 配套 AccessKey Secret |
| AVATAR_TENANT_ID | 数字人开放平台的数字租户 ID |
| AVATAR_APP_ID | 对应实例的 App ID |
| AVATAR_ENDPOINT | avatar.cn-zhangjiakou.aliyuncs.com，不加协议和斜杠 |
| AVATAR_REGION | cn-zhangjiakou，与上面的官方示例地域配套，显式覆盖程序默认值 |
| AVATAR_CODE | 可选，指定已授权的竖屏形象编码 |

以[官方接入说明](https://help.aliyun.com/en/avatar/avatar/getting-started/integrate-server-api)及实际实例为准。保存并重启，检查 video 为 true。该标记只验证配置存在和域名格式。

## 3　验收与控费

先检查套餐、剩余额度及最小计费单位。应用无硬性费用上限。手动输入标题“询盘测试”和一句口播“先用手机提交一次询盘，看看销售能不能收到邮件。”点击“合成带字幕视频”并确认费用。保留任务编号。页面每 15 秒查询，重新打开可填编号点“查询进度”。超时先到控制台核对，请勿直接重复提交。

完成后核对竖屏画面、声音、字幕和实际扣费。打开视频并保存，另行下载封面。结果链接有效期 7 天。浏览器只保存最近任务与草稿。当前需要人工确认合成，未接入自动发布。

[视频提交](https://help.aliyun.com/en/avatar/avatar/developer-reference/api-avatar-2022-01-30-submittextto2davatarvideotask) · [查询任务](https://help.aliyun.com/zh/avatar/avatar/developer-reference/api-avatar-2022-01-30-getvideotaskinfo/)
