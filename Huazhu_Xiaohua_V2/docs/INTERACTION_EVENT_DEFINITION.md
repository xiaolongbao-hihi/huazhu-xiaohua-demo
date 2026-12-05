> V2.2更新：本数据已接入聊天，当前能力、授权与来源展示见 docs/CHAT_DATA_INTEGRATION.md。下文保留初次数据构建时的范围说明。

# 模拟互动事件：定义与数据口径 v1.0.0

依据本轮附件：event_id、member_id、事件类型、日期、品牌、模拟消费或反馈、来源标签。定义先于数据构建，以下口径作为实现与验收依据。

一条事件表示一位模拟会员在确定时间发生的一次行为、状态变化或明确反馈；不把多个会员或多次行为合并成一条。所有数据均为课堂虚构，无真实顾客记录，不代表真实营销曝光、入住交易或服务处理。

## 字段定义

|字段|定义与空值规则|
|---|---|
|event_id|唯一事件ID；原台账沿用 EV-ID，新增互动使用 IX-ID，重建时不随机变化|
|member_id|关联 data/members.json 的 member_id，不创建无画像的会员|
|event_type|下表枚举，不用自由文本推断事件类型|
|event_date|Asia/Shanghai 自然日 YYYY-MM-DD；与 occurred_at 一致|
|occurred_at|带 +08:00 的事件时间，不晚于固定模拟快照|
|brand|事件明确关联的品牌；无品牌或有多个品牌时为 null，不用该会员历史最爱品牌填空|
|simulated_consumption|仅 stay_completed 可有金额：amount、currency=CNY、basis=completed_stay_total；未知为 null；不是实时房价|
|feedback|明确反馈或问题原文及类型：kind、text、rating（未提供为 null）；不自动推断情绪或业务事实|
|source_tag|simulated_member_ledger（原模拟台账）或 simulated_interaction_fixture（本轮新增课堂案例）|
|source_ref|来源文件、JSON位置、原始事件ID及文件SHA256，可回查；不把模拟来源伪称为Member 2调研或官方记录|
|context|事件原有业务条件；浏览/提问/偏好声明不证明已下单或已入住|
|data_mode / is_simulated / version|simulated / true / interaction-events-1.0.0|

金额消费仅按已完成入住记录提取。同一订单的 stay_booked 不再记录为已消费，booking_cancelled 也不计消费；因此不能把预订、完成入住和取消重复求和。未来订单的下单事件可以发生在快照前，但不能生成未来已完成事件。消费金额是整次入住模拟实付，不等于预算区间或每晚报价。

## 事件范围

|类别|event_type|用途与限制|
|---|---|---|
|账户与授权|member_registered、consent_changed|解释新会员与授权状态；属于辅助事件，不是营销参与行为|
|偏好|preference_declared|保存用户明确给出的预算区间等偏好，不代表购买|
|订单与入住|stay_booked、booking_cancelled、stay_completed|区分未来订单、取消和实际已完成入住|
|服务|service_issue_opened、service_issue_resolved|区分用户陈述和系统状态；本轮没有新增已解决事件|
|浏览|hotel_viewed|顾客浏览模拟酒店信息；不证明出行计划已确定|
|权益咨询|benefit_question|顾客提出问题；问题中的权益或优惠不因此成为事实|
|入住反馈|stay_feedback|用户对既有模拟入住的明确反馈，保留关联 order_id；不默认评分|
|营销偏好反馈|marketing_feedback|用户表达不愿接收推荐；不虚构曾发送、展示或点击营销消息|

## 本轮构建范围

从已有 71 条模拟会员台账生成标准化记录，另增加 8 条浏览、咨询及反馈案例，合计 79 条。保留 source_tag 区别；新增互动存独立样本文件，不改原台账，不改变已完成入住次数、120天间隔或现有授权快照。

固定快照为 2026-12-03 12:00:00 Asia/Shanghai。排序为 occurred_at、event_id。未知为 null，不把无反馈解释为满意，也不把未入住定义为流失。品牌取自事件原文，或已有被关联订单，不依据当前画像任意补值。

事件保留不等于允许用于营销。后续使用须由应用绑定会员身份，再读取当时的授权；当前会话明确条件优先于历史偏好。拒绝/撤回/未知授权均不得被互动行为覆盖。本轮不接入聊天页面、生成营销内容或发送消息。

## 输出与复现

机器数据：data/interaction-events.json；结构约束：data/interaction-events.schema.json；新增案例来源：data/interaction-fixtures.json。中文 CSV、总览和验证记录在 output/interaction-data。

```sh
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/build_interaction_events.py
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/tests/interaction_events_test.py
```
