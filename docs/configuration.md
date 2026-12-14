# SVA 0.2 · 万相 3.0 中文口播

## SiteGround 设置

在 Site Tools → Node.js → Deployment Options 的 Environment variables 内逐条填写。保存并重启或重新部署。密钥只保存在服务端，禁止提交到 GitHub、聊天或截图。关闭动态页面缓存。

| Key | Value |
|---|---|
| SVA_PASSWORD | 自行生成至少 16 位随机 ASCII 密码，建议 24 位以上 |
| DASHSCOPE_API_KEY | [阿里云百炼](https://bailian.console.aliyun.com/) 华北 2 北京业务空间的 API Key |
| WORKSPACE_ID | 上述同一业务空间 ID，直接填编号，不填网址、项目名称或账号 UID |
| WAN_ENABLED | 确认计费后填 true。停用时改为 false 并重启 |
| QWEN_MODEL | 可选，默认 qwen-flash |

确认空间有 qwen-flash 与 wan3.0-video 权限和可用额度。旧 DVH 的 AVATAR_*、ALIBABA_CLOUD_ACCESS_KEY_ID 和 ALIBABA_CLOUD_ACCESS_KEY_SECRET 均不再需要，移除本应用内多余密钥。新版本无需单独 TTS、OSS 或数字人实例。

## 首条试片

1. 打开 [工作台](https://sva.lazysci.com/)，用户名 sva，密码是 SVA_PASSWORD。无痕窗口应要求登录。[状态](https://sva.lazysci.com/config) 的 text 和 video 均应为 true，只表示已读取配置。
2. 选择 10 秒，输入“外贸网站询盘少”，受众“工厂老板”。点生成选题和口播稿，消耗千问额度。也可以直接填标题与台词，跳过千问。
3. 示例台词“网站没有询盘？先用手机提交一次表单，看看销售能否收到邮件。”每秒按 4 字符限制，超长时精简或改时长。模型可能改词、漏词或加入不需要的声音，请人工复核。
4. 点击生成竖屏口播，确认后才提交。按视频 0.30 元/秒估算，10、15、30 秒约 3、4.5、9 元。实际费用按账户账单结算，文案另计。无硬性消费上限，提前设置云端额度与提醒。
5. 保留任务编号。页面每 15 秒查询。刷新后可填入编号手动查询。24 小时内打开视频并保存。封面单独下载，视频无内嵌字幕。确认声音、清晰度、台词与成本后再扩量。

提交超时请先核对百炼任务，避免重复付费。相同稿件和时长在同一进程中复用任务最多 24 小时，重启或多实例不共享。已失败任务需要更改台词再提交。旧 DVH 编号不能查询。工作空间、密钥地域、额度和权限有误时请对照页面错误码核查。

[官方文生视频调用示例](https://help.aliyun.com/zh/model-studio/text-to-video-guide) · [模型计费](https://help.aliyun.com/zh/model-studio/model-pricing)
