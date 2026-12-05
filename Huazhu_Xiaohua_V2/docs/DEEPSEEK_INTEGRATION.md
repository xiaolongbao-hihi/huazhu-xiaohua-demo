# V2.4 DeepSeek接入

## 当前交付与边界

已经实现官方DeepSeek HTTPS客户端、语义JSON解析、业务字段校验、应用侧工具分发、基于检索证据的引用式回答、错误状态与前端连接状态显示。

用户本轮选择“稍后配置，先完成接入”。当前尚无密钥，因此不能声称真实DeepSeek已联通。自动测试使用显式标注的模拟API响应，不衡量真实模型理解正确率。真实状态以运行 Check_DeepSeek.command 的结果以及服务 /api/model-status 为准。

本版不是向量检索：沿用现有小规模结构化/关键词知识检索，大模型将问题解析为受控意图和检索主题。回答整理阶段让模型读取实际工具证据，选择可直接引用的内容；程序拒绝不存在或改写过的引用。没有开放无来源自由生成、真实预订、退款、支付、营销发送或工单提交。

## 使用顺序

1. 双击项目根目录 Configure_DeepSeek.command，在本机终端隐藏输入密钥。不要发送到聊天中。
2. 双击 Check_DeepSeek.command，只向官方API发送一次最小JSON验证，不发送会员记录；检查 real_api_verified 是否为true。
3. 双击 Open_Xiaohua_Demo.command，启动本地服务并打开浏览器。服务读取私有配置，也支持 DEEPSEEK_API_KEY 和 DEEPSEEK_MODEL 环境变量；环境变量优先。
4. 进入小华，首次成功调用后显示“DeepSeek已连接”。有密钥但未成功返回时只显示待验证/不可用，不把配置存在当成连接成功。

直接打开 output/demo/Xiaohua_Demo.html 或 Open_Xiaohua_Offline.command 仍是离线规则演示，不能调用真实DeepSeek。源码包不携带密钥或runtime环境。

## 接口与安全配置

官方端点：https://api.deepseek.com/chat/completions；默认模型：deepseek-flash。使用Node20原生fetch，不需要额外安装SDK。

采用官方JSON Output：response_format={type:json_object}、提示中明确json和示例；应用自行做字段、枚举、日期、预算、权限与证据校验。JSON合法不代表内容一定正确。显式关闭思考模式以避免将reasoning_content写入日志；不记录模型思维链。

密钥只在后端读取，路径为 Huazhu_Xiaohua_V2/.local/deepseek.json（目录权限700、文件600），或后端环境变量。私有文件不加密，但限制当前系统用户访问；前端、模型输入、日志、源码ZIP和静态HTML均不包含真实密钥。构建脚本明确排除.local及.env文件；.gitignore也排除它们。

服务只请求固定官方HTTPS域名，禁止跟随重定向，不能由网页传入任意模型地址；密钥不作为URL参数。配置在下一次请求时重新读取，保存后无需改代码。模型请求输入中的sk-形式密钥会被脱敏。

## 处理流程

消息及当前必要上下文 → DeepSeek意图JSON → 严格校验 → 更新独立会话 → 直接分发既有工具 → 证据集合 → DeepSeek引用选择 → 原记录/原引文校验 → 卡片及来源展示。

语义路径不会再次调用 Session.turn 的旧关键词路由。模型不能传入member_id、session_id或酒店ID；身份仍由应用绑定。酒店指代只允许结果集中的序号，失效序号拒绝处理。

当前语义字段：意图、变化字段patch、日期操作date_change、权益主题、检索query、事件类型、酒店序号、是否明确沿用画像预算、是否需要澄清。不存在信息留空；未提及字段不清除。相对日期和晚数由程序按Asia/Shanghai计算。API响应期间版本变化则拒绝覆盖；同一HTTP会话同时只处理一轮。

应用保留12项逻辑工具和8项MCP数据资源。当前API使用JSON语义计划，由应用分发工具；没有伪称已使用DeepSeek原生tool_calls协议。MCP为服务读取资料，DeepSeek为语义及证据选择，两条连接分别记录。

## 两阶段调用和失败行为

|阶段|工作与限制|
|---|---|
|语义解析|每轮一次；接收当前用户消息、有限历史、已确认条件及结果序号，不上传全部会员表|
|引用式回答|有可用工具证据才额外调用一次；只允许选择已有source_id和完全相同的quote，不接受无依据改写|
|来源校验|应用侧检查当前会员记录、目录原记录或权益原片段；团队摘要仍待核验，历史价格仍非当前价|
|无密钥/401/402/429/超时/网络错误|明确提示；不偷偷回到关键词模式或声称查询成功|
|格式错误/拒绝/空白/截断响应|拒绝错误解析；条件不被无效计划覆盖|
|第二阶段失败|保留已经执行的工具结果，并明确“模型引用整理未完成”|

每个请求默认25秒超时，不自动重试；一轮最多2次API请求。最小验证为1次。真实消耗取决于DeepSeek实际计费；本版没有承诺固定费用。测试不使用付费真实API。

## 状态及日志

- /api/model-status（需当前会话Cookie）只返回provider、model、configured、connected、transport、最近验证时间、错误码和阶段状态；不返回密钥。
- 只有真实HTTPS响应成功才可标记connected；test_double永远不标真实联通。
- 工具日志增加deepseek_semantic_parse、deepseek_grounded_answer，保留请求ID、用量、耗时和Prompt版本；错误只记录安全错误码。
- check_deepseek.cjs 的报告在 output/verification/deepseek-live-check.json。它与自动化模拟测试分开，不能拿模拟通过代替真实验证。

## 可复现测试输入

先提供“深圳福田，周五住一晚，每晚350元以内”，再分别验证：

- “我的预算改成每晚300元以内”：应修改本次预算，不查看画像。
- “这次不去上海，改去杭州”：应选择杭州并清除旧区域。
- “目前没有出行安排”：应停止出行建议并暂停本次关怀。
- “按我以前的住宿习惯，给我一点这次出行的建议”：应进入travel_advice。
- “改成两晚，还是原来预算”：保留城市与计价单位，程序计算离店日。
- “第二家退改怎么办”：绑定当前结果，未知条款整理尚未提交的交接摘要。

真实模型的这些输入仍须在配置后实际运行，才可报告理解通过率；本轮mock测试只证明程序会正确执行对应模型计划。

## 代码与验证

backend/deepseek.cjs 为官方客户端与计划校验；backend/semantic-agent.cjs 为执行编排；两个Prompt文件位于backend目录。测试为 tests/deepseek.test.cjs（注入模拟响应）及 deepseek-http.test.cjs（明确test模式的服务集成）。

运行 verify_project.py 执行全部自动检查；只在主动运行 Check_DeepSeek.command 时做独立真实调用验证。真实API未配置时，服务模式无法完成自然语言理解，离线演示仍可使用。

官方核对文档：

- https://api-docs.deepseek.com/zh-cn/
- https://api-docs.deepseek.com/zh-cn/guides/json_mode/
- https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/
