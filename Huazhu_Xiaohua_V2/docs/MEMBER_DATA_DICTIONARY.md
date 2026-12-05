> V2.2更新：本数据已接入聊天，当前能力、授权与来源展示见 docs/CHAT_DATA_INTEGRATION.md。下文保留初次数据构建时的范围说明。

# 模拟会员与事件数据 v1.1.0

本轮新增数据层，不更改原有 Demo。所有人物、订单、金额、等级和事件均为完全虚构的课堂样本；不来自真实会员，也不代表官方权益、房价或营销规则。固定快照为 2026-12-03 12:00:00 Asia/Shanghai，用于可复现演示，不冒充实时查询。

## 文件与用途

|文件|用途|
|---|---|
|data/members.json|8 个模拟会员在快照时的基础资料、授权、明确偏好|
|data/member-events.json|71 条按发生时间排序的事件，独立 event_id 可回查|
|data/member-data.schema.json|JSON Schema 2020-12；字段、枚举、空值及不同事件的结构|
|src/member-context.cjs|Node 本地只读适配器；按应用绑定的会员读取、回放和计算事实|
|build_member_data.py|固定日期生成样本；重新运行会覆盖这两份样本 JSON|
|export_member_overview.cjs|从实际 JSON 和读取结果生成中文 Markdown/CSV 总览|

## 画像字段

|字段|定义及规则|
|---|---|
|member_id / display_name|SIM-M001 等模拟 ID、模拟显示名；不存姓名、电话、证件或地址|
|scenario|仅供开发者挑选样本，不能作为事实推理证据或官方分群标签|
|membership_tier|模拟等级，未知为 null；不得由入住数推断等级或权益|
|points_balance|当前样本全部 null，不能默认为 0 或推算积分|
|registered_on|模拟注册日期，上海日期|
|snapshot_at / timezone|快照时刻和时区|
|consent.personalization|个性化授权：granted / denied / withdrawn / unknown|
|consent.marketing|独立营销授权，枚举同上；未知或撤回均不允许个性化营销|
|declared_preferences|明确声明的 cities、brands、travel_purpose、budget_range；未知为 null|
|is_simulated / source / version|true / classroom_fixture / member-demo-1.1.0|

budget_range 为明确声明的预算区间：min、max（正数，min ≤ max）、currency=CNY、unit=per_room_night，统一为人民币每间每晚；未知时整个字段为 null。它不是历史消费均值或当前房价。当前对话中用户明确给出的城市、日期、预算始终优先于画像。画像不替代当前会话状态，也不自动把对话信息写成长期偏好；本轮没有长期偏好写入接口。

## 事件公共字段

event_id 唯一；member_id 关联画像；event_type 为下表枚举；occurred_at 使用带 +08:00 时区的 ISO 时间；details 为类型对应的载荷。is_simulated、source、version 与画像一致。

|event_type|details 与业务含义|
|---|---|
|member_registered|空对象；同一会员只允许一次注册|
|consent_changed|purpose: personalization/marketing；status: 四种授权状态|
|preference_declared|完整偏好对象，用 null 表示未明确的字段|
|stay_booked|模拟订单，不能据此算已完成入住；未来日期可存在|
|stay_completed|仅已完成入住；日期、金额等与对应订单保持一致|
|booking_cancelled|order_id、reason；取消后不能计作已完成或有效未来订单|
|service_issue_opened|issue_id、category、user_statement、status=open；用户陈述未经业务核实|
|service_issue_resolved|相同问题 ID，status=resolved；当前样本未使用，不能宣称已验证真实处理|

入住载荷：order_id、city、brand、property_id（样本均 null，不虚构具体门店）、check_in、check_out、nights、travel_purpose（business/leisure/other）、booking_channel（simulated_app）、amount_paid_cny（人民币模拟实付，未知为 null）、price_mode（simulated）。金额不构成当前报价；积分获取规则不在此数据集内。

## 读取与派生事实

```js
const {createMemberContext} = require('./src/member-context.cjs');
// 会员身份由应用选定；read 不接受聊天传来的 member_id。
const reader = createMemberContext('SIM-M001');
console.log(reader.read());
console.log(reader.read({as_of:'2026-11-20T12:00:00+08:00'}));
```

|输出|计算方法|
|---|---|
|completed_stay_count|仅统计快照前 stay_completed；订单、取消订单均不计入|
|last_completed_check_out|已完成入住的最后离店日期，无历史为 null|
|days_since_last_completed_stay|上海自然日减最后离店日，不用下单日期；无历史为 null|
|completed_stays_last_180_days|离店日距 as_of 为 0–180 天（含边界）的已完成记录|
|historical_preferences|按已完成记录频次统计城市、品牌、目的；保留 counts、并列 leaders、source_event_ids，不强行打破并列|
|declared_preferences|按 as_of 前 preference_declared 回放；不读取未来声明|
|usable_personalization|仅明确同意个性化时提供；明确声明优先，历史不足时为 null；不推算预算|
|upcoming_booking_ids|未取消、未完成且入住日大于 as_of 上海日期的订单|
|ongoing_booking_ids|未取消、未完成且入住日不晚于当天、离店日在当天之后的订单|
|unresolved_issue_ids|已开启但无解决事件的问题 ID|
|permissions|may_personalize；may_present_personalized_marketing（需要两项授权均 granted）|

read 返回 status、data_mode=simulated、observed_at、source_ids、data_version、kb_version=null 和 data。unknown 身份/试图覆盖身份返回 unauthorized；错误时间返回 error；早于注册或晚于资料快照返回 missing_data。数据版本与权益知识库版本分开，不能用画像证明会员权益。

适配器由可信应用代码调用；保留原始事件供内部审计，不能把全部事件直接给顾客或模型。它尚未接入后端鉴权、聊天工具或 MCP，不能当作生产权限系统。后续接入须由服务端绑定模拟身份，并只把已授权的必要字段装配给模型。不同会员可共用全局合成样本，返回结果独立克隆，修改返回对象不会污染其他读取。

## 下一步接口边界

当前已能提供“过去上海全季商务入住”“距最后退房 120 天”“已有未来订单”“授权未知”“有未解决问题”等可回查事实。尚未制定召回阈值、营销策略或生成文案，也不发送通知。本轮不将 120 天定义为华住官方流失标准。

只记录模拟应用内事件，不能判断会员是否通过其他平台入住。会员等级仅作模拟输入；早餐、积分和退房等事实仍需独立知识库的适用规则与来源。

## 复现与验证（项目根目录运行）

```sh
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/build_member_data.py
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/tests/validate_member_data.py
runtime/py310-node20/bin/node --test Huazhu_Xiaohua_V2/tests/member-context.test.cjs
runtime/py310-node20/bin/node Huazhu_Xiaohua_V2/export_member_overview.cjs
```

Python 校验依赖 jsonschema（当前项目环境已安装）。测试报告位于 output/member-data/测试结果.md。界面与后端集成本轮未实现，因此不报告 UI 或真实营销效果。

## v1.1.0 预算变更

原单值 budget_per_night 已替换为 budget_range；该独立数据模块尚未接入聊天页面，无现有聊天调用需要迁移。新增 5 条预算声明事件，原有 event_id 保持稳定。会员 04 的原模拟预算声明更新为 350–500 元/间晚，并记录版本变化；v1.0.0 原数据已保留于 previous_versions/member-data-1.0.0。其他预算：01/05/07 为 300–450、02 为 400–650、08 为 250–400；03/06 未知。均为演示设定，不按等级推断。
