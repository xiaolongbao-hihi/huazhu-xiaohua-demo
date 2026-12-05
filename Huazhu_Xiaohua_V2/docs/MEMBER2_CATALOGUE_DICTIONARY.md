> V2.2更新：本数据已接入聊天，当前能力、授权与来源展示见 docs/CHAT_DATA_INTEGRATION.md。下文保留初次数据构建时的范围说明。

# 成员2酒店／品牌数据字典

版本 member2-catalogue-1.0.0；机器数据为 data/member2-catalogue.json，构建脚本为 build_member2_catalogue.py。该独立数据集不覆盖原 Demo 的模拟酒店目录，不改动聊天行为。

|数据表|主键|字段与用途|
|---|---|---|
|sources|doc_id|资料文件、SHA256、版本、入库日、官方链接、原件核验状态|
|brands|brand_id|品牌名、资料明确给出的中文名、分层、团队定位解读、出处；不能作为所有门店设施保证|
|hotels|hotel_id|内部样本ID、资料名称、brand_id、城市、区域、位置描述、设施、采集日期、来源及未知条件|
|price_observations|price_id|hotel_id、金额、币种、价型、计价单位、采集日、完整查询条件、来源、限制|
|search_observations|observation_id|报告的搜索结果总数和预算内数量、价格范围；未能识别的门店不进入目录|
|conflicts|conflict_id|旧新来源、关联样本、差异主题、状态和处理方式|
|handover_required|无|Member 2 后续补件清单|

未知统一为 null，CSV 中为空。hotel_id/brand_id 均为本项目内部标识，不冒充官方酒店编号。display_name 是资料识别名称，不等于核验过的完整门店名。

source_refs 含 doc_id、source_file（相对项目根目录）、source_locator、source_quote、source_url、verification_status。定位采用 OOXML body block（0起算）、table row/column（1起算），不虚构页码。原文索引在 output/hotel-brand-data/成员2资料原文索引.json。source_file 可在本地回查；source_url 为官方网页链接，目前均未知，不能用文件路径伪充官方链接。

collected_at 为团队报告的采集日期，indexed_at/built_on 为本次整理日期；品牌分层表没有明确采集日，保留 null。2026-11-29 酒店采集日来自 §2.2/§2.6。来源哈希只证明当前本地文件与构建时一致，不证明官方信息真实或仍然有效。

价格 query_conditions 保存城市、区域、入住/离店、晚数、成人数、房间数、预算上限/下限及单位、会员等级、查询渠道、房型和原文出处。研究明确一晚、1成人、星会员、预算350元上限，但没有明确房间数、预算计价单位、价格计价单位或房型；这些字段不擅自填值。微信小程序渠道由 §2.2 结果表标题和观察路径确定。

data_mode 全为 historical_observation；verification_status 全为 team_summary_pending_original。这是有来源的团队摘要，不是官方核验完成。用户评价和之前生成的模拟会员/模拟酒店均未混入该数据集。

品牌定位 positioning 为原表的 Team Interpretation，不是品牌的官方承诺。门店 facilities 只记录 §2.6 该行明确服务；不根据品牌移植设施、不把打包早餐解释为会员免费早餐。district 未明确时为 null，位置原文可指出福田外；不通过地铁名自行推断行政区或步行距离。

华强北取消说明只保留 cancellation_observation 原文；因缺少截止日期、价型、房型和条款，executable_cancellation_policy=null。旧版额外提到不含早餐，仅为旧订单观察，不传播成新查询条件或门店永久属性。

旧新位置差异未核验是否同一门店，因此状态为 unresolved_sample_identity。当前目录选择 v2 所描述的样本，但不据文件版本新旧宣称旧数据被官方更正。362/361.62 可能是结果页与订单页显示精度不同，仅记录为待核验关系。

## 重建与验证

在项目根目录运行：

```sh
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/build_member2_catalogue.py
runtime/py310-node20/bin/python Huazhu_Xiaohua_V2/tests/member2_catalogue_test.py
```

测试验证来源定位、原文一致性、字段完整性及处理规则，不代表独立核验官方门店信息。下一步接入搜索工具时须按模拟／历史模式分别处理，不能以这批历史记录生成 live 报价。
