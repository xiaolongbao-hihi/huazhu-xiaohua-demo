# 华住会课堂模拟 CRM Agent「小华」

MKT6013 Member 6 双语会员服务版；保留原冻结版历史。本仓库为课堂原型，与华住官方生产系统无连接。

## 在线网页演示

**[点击打开小华在线课堂演示](https://xiaolongbao-hihi.github.io/huazhu-xiaohua-demo/)**

无需安装、无需 API Key。复用当前项目的浏览器规则／检索适配器，默认采用模拟目录，保留酒店推荐、带来源的权益问答、顾客出行关怀与交接摘要。会员及业务结果均为课堂模拟。

此网页不运行 Node/Python 后端，不连接 DeepSeek 或 MCP；模型语义理解请使用下方本机入口；有效房晚升级差额计算已由浏览器与后端共用。在线版不会生成真实预订、退款或客服工单。原冻结版源文件不因部署而改写。

## 本次双语更新

首页及聊天顶部支持中文 / EN，保存语言偏好。切换保留会员与行程条件，历史消息保持原文，当前卡片与后续回答采用所选语言。原始证据、版本和技术状态集中在演示资料面板。

- [修改说明](Huazhu_Xiaohua_V2/docs/BILINGUAL_CHANGELOG.md)
- [双语文案表](Huazhu_Xiaohua_V2/docs/BILINGUAL_COPY.csv)
- [静态组件预览（下载后打开）](Huazhu_Xiaohua_V2/docs/BILINGUAL_PREVIEW.html)
- [本次公开分支验证](BILINGUAL_UPLOAD_CHECKS.md)

静态网页仍不连接DeepSeek或MCP；离线英语适配覆盖核心场景，不代表任意英语问法均可识别。图片内嵌中文保留。

## 三条主要功能

- **酒店推荐**：收集本次城市、区域、日期和每晚预算，从目录筛选；支持“改成两晚”并保留其他条件。选择只到预订信息预览。
- **有来源的会员权益问答**：检索本地规则、展示来源和待核验状态；读取绑定的虚构会员，以独立有效房晚计算升级差额。资料不足时生成“尚未提交”的交接摘要。
- **顾客端个性化出行关怀**：读取已授权的模拟画像和事件；符合课堂条件才出现首页关怀卡，再确认本次城市、日期及是否沿用预算。

## 启动（Mac）

需要 Node 20+、Python 3.10+。建议在仓库根目录运行：

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r Huazhu_Xiaohua_V2/requirements.txt
export XIAOHUA_PYTHON="$PWD/.venv/bin/python"
zsh Open_Xiaohua_Local_Demo.command
```

打开终端打印的 `Local` 地址；不要直接双击旧HTML。酒店演示先选择“模拟目录”。退出时在对应终端按 `Control+C`。

本入口明确使用**规则／检索演示**，无需API Key。MCP依赖不可用时会明确降级到本地JSON适配器。

## 可选 DeepSeek 接入

`Open_Xiaohua_Demo.command` 保留模型入口；`Configure_DeepSeek.command` 提供本机隐藏输入配置。也支持后端环境变量（详见 `Huazhu_Xiaohua_V2/docs/DEEPSEEK_INTEGRATION.md`）。不要提交实际密钥、`.local` 或 `.env`。模型负责语义理解和已有引文选择，日期、筛选、升级差额与关怀条件由程序计算。

当前冻结版有真实本地规则端到端运行证据；原验收环境的真实模型业务请求因网络不可用失败。配置或一次健康检查成功不代表完整模型业务已经验收通过。

## 验证与演示

```sh
node --test Huazhu_Xiaohua_V2/tests/*.test.cjs
zsh Verify_Xiaohua_Frozen.command
```

三条可复现脚本见 `demo-scripts/`。冻结交付原记录为174项自动测试（171逻辑+3HTTP）、28项本地生产HTTP检查、冻结副本同28项重放及10项浏览器检查；分组有重叠，不是大模型成功率。此GitHub精简副本的本次复核见 `PUBLICATION_CHECKS.md`。

## 数据和边界

所有会员身份、有效房晚及关怀策略均为课堂模拟；酒店价格为模拟或有日期条件的历史观察，**没有实时房价、房态或真实预订**。示例“还差36晚”来自固定虚构账户4有效房晚与团队摘要门槛40晚，不是官方实时资格。会员规则官方原件尚未核验，不保证早餐、升级、退款或延迟退房。

仓库不包含密钥、Cookie、私有配置、运行环境和团队原始Word/Excel附件；保留运行所需结构化摘录、资料状态与来源索引。引用的团队原件不会在此公开副本中下载；离线重建数据需要小组持有的原件。`PUBLICATION_MANIFEST.json`记录本次发布文件哈希及排除范围，原冻结版未被改写。

没有真实付款、退款、客服工单、短信或营销发送。品牌、Logo与展示图片仅用于课堂界面模拟；本仓库不另行授予第三方素材使用许可。
