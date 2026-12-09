# 双语会员服务版 · 2026-12-09

首页和聊天顶部可切换中文 / EN，仅保存语言偏好。历史消息保留原文，当前卡片使用所选语言；原始证据、版本、技术状态可在“演示资料”中查看。核心数据和升级计算两种语言共用。

- 公开副本独立交互入口：`dist/Huazhu_Xiaohua_V2.html`；完整本地项目入口为 `../output/demo/Xiaohua_Demo.html`。
- 改动、测试和边界：`docs/BILINGUAL_CHANGELOG.md`。
- 五类页面静态预览（非运行截图）：`docs/BILINGUAL_PREVIEW.html`。
- 文案对照：`docs/BILINGUAL_COPY.csv`。
- 新增回归：`tests/bilingual*.test.cjs`；原有回归继续保留。
- 重建仍用 `organize_project.py`，同时生成独立HTML和静态预览。

当前环境禁止监听端口，真实HTTP和付费模型连接未重新验证。离线英语适配覆盖核心场景，不代表任意英语问法都可识别。积分房优惠基数仍待确认。原始证据逐字校验保持不变。

---

> V2.4当前接入与启用步骤见 docs/DEEPSEEK_INTEGRATION.md。下文保留数据与历史版本导航；实时模型状态以服务API及实际验证为准。

# 小华：当前开发目录

当前统一演示入口：项目根目录的 Open_Xiaohua_Demo.command，或 output/demo/Xiaohua_Demo.html。

## 本轮导航

- data/README.md：数据总目录和接入状态。
- data/datasets-manifest.json：版本、数量、哈希和构建来源。
- docs/MEMBER_DATA_DICTIONARY.md：模拟会员及预算。
- docs/MEMBER2_CATALOGUE_DICTIONARY.md：有来源的品牌、酒店、历史价格。
- docs/INTERACTION_EVENT_DEFINITION.md：模拟互动定义。
- docs/SYSTEM_PROMPT_V2.md：当前规则/检索演示的系统设计Prompt；浏览器未连接模型。
- ../output/verification/整理报告.md：当前实际验证，以此为准；其他docs日志保留各轮历史。

## 重建与检查

项目根目录运行 Rebuild_Xiaohua.command，或使用项目Python执行 organize_project.py。
执行 verify_project.py 运行逻辑、数据、HTTP、MCP和打包检查；日志写入 output/verification。
首次在新电脑使用服务模式需要 Node20+、Python3.10+及 requirements.txt；本机已有项目runtime。
不要单独运行旧初始化 build_data.py，避免覆盖已整理知识库。

## 当前功能边界

规则/关键词检索演示；酒店推荐、来源权益问答、未提交交接摘要已接入。47条权益摘要、36条Client Research、5条旧搜索目录（3模拟、2历史）。会员画像、预算、品牌门店目录与互动已接入聊天；身份由应用绑定，偏好使用受授权限制。默认资料目录不提供当前价格，不声称满足预算。无营销自动发送、模型或真实业务接口。

## 可复现对话

1. “深圳福田，周五住一晚，每晚350元以内，出差，星会员，1间1成人” → “改成两晚” → “还是原来的预算” → “第二家是什么退改政策？”
2. 新对话：“金会员早餐和退房时间” → 展开来源；检查摘要待核验标签和冲突提示。
3. “酒店不给我早餐，请转人工” → 查看、修改和复制摘要；状态应为尚未提交。

相对日期按运行时Asia/Shanghai计算。历史房价不能用于当前查询；规则未有官方原件，不承诺门店权益。不进行真实预订、付款、退款或工单提交。新数据存在不等于功能已接入。

## V2.2 接入与演示

详见 docs/CHAT_DATA_INTEGRATION.md；默认资料目录模式及SIM-M001，顶部可切换8位模拟会员。旧三家示例需在模式选择中切换“模拟目录”。11项工具Schema在data/tool-schemas.json；服务MCP资源为8项。

## V2.3 首页关怀

当前主入口与自动关怀规则见 docs/HOMEPAGE_CARE_V23.md。规则为课堂模拟配置；默认会员01显示首页卡片，05/06/07/08等抑制主动关怀。当前12项应用工具、8项MCP资源，新增21项care测试。
