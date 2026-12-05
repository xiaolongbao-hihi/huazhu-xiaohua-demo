# 数据目录与接入状态

整理版本：classroom-2026-12-03-deepseek-v1.1。当前存储为本地JSON文件，不是生产数据库。

|数据|文件|数量|状态|说明|
|---|---|---|---|---|
|benefit_rules|data/kb.json|47|已接入Demo|包含新版摘要与历史规则，官方原件已核验数为0|
|client_research|data/client-knowledge.json|36|已接入Demo|品牌、服务及触点知识；保留原文与来源|
|demo_hotel_search|data/hotels.json|5|已接入Demo|当前搜索专用旧目录：3个模拟样本、2个历史样本；不得冒充实时目录；不可用完整重建命令覆盖成新目录|
|member_profiles|data/members.json|8|已接入Demo|含预算区间；member-context.cjs 可读取，由应用身份绑定聊天会话，授权检查后采用偏好|
|member_ledger|data/member-events.json|71|已接入Demo|会员事实计算用原台账，不与标准化互动投影重复累计|
|member2_catalogue|data/member2-catalogue.json|{'brands': 19, 'hotels': 4, 'price_observations': 5, 'search_observations': 1, 'conflicts': 3}|已接入Demo|19品牌/4样本/5历史价格；有来源，原件待核验；已接入资料查询及资料目录模式；不提供实时报价|
|interaction_events|data/interaction-events.json|79|已接入Demo|71原台账投影+8新增互动，不是另外79次交易；已接入当前会员的聊天查询|
|interaction_fixtures|data/interaction-fixtures.json|8|构建来源|8条新增互动来源，维护该文件后重建标准化数据|
|care_policy|data/care-policy.json|1|已接入Demo|首页主动关怀与顾客主动建议的课堂规则，不是华住官方营销政策|

## 使用原则

- 机器目录为 datasets-manifest.json，含文件哈希、数量、版本、构建脚本和接入状态。
- 会员原台账与互动事件是来源及投影关系，不可合并统计为150条独立行为。
- 历史资料目录与模拟搜索目录不互相覆盖；会员等级与消费记录不能证明官方权益。
- 模拟/历史标记、来源、查询条件、未知值和版本必须保留；无实时业务接口。
- 使用 organize_project.py 重建整理版；build_data.py 为旧初始化脚本，会覆盖知识库和 src/data.js，避免单独使用。
- 团队新原件应先人工核对再替换构建源，不能仅因文件新而标为官方已核验。

## 维护入口

会员：build_member_data.py；新目录：build_member2_catalogue.py；互动：data/interaction-fixtures.json 与 build_interaction_events.py；权益：knowledge/sources 与 build_knowledge.py。

字段文档位于 docs/MEMBER_DATA_DICTIONARY.md、docs/MEMBER2_CATALOGUE_DICTIONARY.md、docs/INTERACTION_EVENT_DEFINITION.md。
