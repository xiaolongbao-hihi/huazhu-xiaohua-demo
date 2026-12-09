# 小华双语与会员服务文案改造

日期：2026-12-09。工作分支：`feature/bilingual-member-experience`。

## 结果

在现有项目上增加中文 / EN 切换，默认中文，仅语言偏好写入 localStorage。首页三入口、视觉资源、会员绑定、行程和计算逻辑保留。研究说明、原文引用、版本与技术状态集中在默认关闭的“演示资料”面板，主要回答采用确定性的双语模板。

原目录没有 Git 仓库；本轮创建本地仓库并保存原有源码基准提交，再创建功能分支。没有连接远程、推送、合并或部署。`.local`、环境变量文件及缓存不进入提交或源码包。

## 实现位置

- `src/i18n.js`：语言白名单、文案 key、术语与常见英语输入的确定性解析适配。
- `src/presentation.js`：纯展示函数，复用同一份业务数据，不执行工具、计算或翻译原始证据。
- `src/bilingual-ui.js`：切换按钮、语言持久化、历史与当前卡片隔离、输入草稿与摘要编辑保护、资料面板。
- `src/offline-language.js`：离线英语适配与升级工具；原始用户陈述留在记录与交接中。
- `src/upgrade-progress.js`：从原后端工具提取的共用升级计算；`backend/upgrade-progress.cjs` 仅负责读取快照并安装工具。
- `src/progress-data.js`：由构建脚本从快照生成，供独立 HTML 使用。
- `src/app.js`：三入口改用稳定 intent 标识。
- `src/backend.js`、`server.cjs`：受校验的 locale 传递，错误自然呈现；不重建语言切换会话。
- `backend/semantic-agent.cjs`、`semantic-prompt.md`：传递语言，验证入口提示与实际入口文字匹配，保留中文内部枚举。
- `src/care-ui.js`：关怀结果按会员会话、条件版本和关闭状态缓存，语言渲染不重复执行关怀工具。
- `src/v2.js`：选中结果接入双语展示，预览调用共用 UI。
- `build.py`：纳入所有新脚本，生成快照脚本与独立 HTML。
- `build_knowledge.py`：将没有充分依据的积分房折扣解释标记为待确认。
- `export_bilingual_preview.cjs`：生成双语文案 CSV 与静态内容预览。

## 证据与数值

`backend/grounding-prompt.md` 与 `backend/deepseek.cjs` 的原文逐字匹配规则没有改变。翻译后的展示文本不冒充原文引用。工具原始结果与模型引用留在资料面板。

检查 `knowledge/sources/Member2_Plan_v2.docx` 的会员权益表：表头为 Star / Silver / Gold / Platinum；Extra Benefits 行只有 `30% off points rooms` 与 `40% off points rooms; early check-in, upgrade`。表格没有明确优惠计算基数，因此主回答不写“现金房价七折”或“所需积分减少30%”，仅提示兑换比例待确认。没有修改该行原始 value、证据 ID、版本或核验状态。

SIM-M001 的 4 个有效房晚仍来自 2026-12-03 快照。Gold → Platinum 的差额仍为 40 − 4 = 36。快照日期及会员周期可见，未入住次数≤3等条件保留；不表示已经升级。其他会员缺少有效房晚快照时不生成差额。

## 验证

- 修改前基线：174 项 JavaScript 测试，171通过，3项 HTTP 测试因本环境禁止监听端口（EPERM）失败。
- 本轮相关 JavaScript 回归：183 项通过，包含新增12项语言、状态与请求处理测试。
- Python 数据与打包检查：31 项通过。
- 其中请求处理测试直接执行实际 server handler，验证 locale / intent 白名单、cookie会话和条件保留；它没有监听网络端口，不能替代完整 HTTP 集成测试。
- Chrome 离线界面人工检查：首页中英切换、刷新保留英文、三入口、英文权益卡、升级36晚双语切换、历史用户英文保留、摘要待提交及编辑入口、发送后输入框清空。
- 原始证据不匹配时仍由已有 DeepSeek 与知识库测试拒绝。
- 未调用真实付费 DeepSeek API；模型相关回归使用既有测试替身。

## 使用与预览

- 完整交互：项目根目录 `output/demo/Xiaohua_Demo.html`。
- 兼容副本：项目根目录 `Huazhu_Xiaohua_V2.html`。
- `docs/BILINGUAL_PREVIEW.html`：首页、权益、升级、关怀、摘要的中英文静态组件预览。它不是浏览器截图，按钮不执行操作。
- `docs/BILINGUAL_COPY.csv`：主要动态和固定文案对照。
- 服务模式继续使用既有启动脚本，密钥沿用外部配置。

## 边界与待验证项

1. 真正监听端口的 HTTP / 模型 HTTP / 升级 HTTP 三组测试仍需要在允许本地服务的环境执行。本轮未重新验证真实模型连接或线上部署。
2. 英语离线支持预设核心场景与常见城市、预算、日期、权益表达，不等价于任意自然语言理解。未覆盖或不明确的表达需要澄清；服务模式由既有语义解析补充。
3. 图片中的内嵌中文保留。`src/app.js` 的商城 `.mall-hero` 与会员 `.membership-img` 是 base64 WebP 参考图；首页背景和底部 logo 也保留原图。可翻译的页面标题、导航和相关核心权益信息由 DOM 文本提供，没有伪造英文图片。
4. 没有现成可靠英文名的门店保留资料中的店名；原始用户反馈、来源原文和诊断记录不翻译。
5. 已编辑摘要作为用户草稿保留原文；切换语言不会重写编辑内容。未编辑摘要可按新语言重新生成。
6. 窄屏已加入换行与宽度约束，并在Chrome 300%缩放触发的移动断点检查了英文首页及聊天顶部；这不等于全部手机和浏览器型号实测。浏览器语音能力仍取决于权限和平台。

## English summary

Added a persistent Chinese/English view preference, deterministic bilingual result rendering, an evidence/details panel and readable editable handover summaries. Business values and evidence verification remain shared and unchanged. Offline upgrade progress now uses the same calculation as the backend. English core-flow input is supported through a bounded adapter; the service parser receives a validated locale. No real bookings, service submissions, API billing tests, remote pushes or deployments were performed.
