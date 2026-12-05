# 小华冻结原型｜classroom-freeze-2026-12-05-1.0.0

首先运行Open_Xiaohua_Local_Demo.command：这是明确规则/检索演示，不需要DeepSeek Key，也不会调用外部模型。服务就绪后打开终端Local地址。酒店A演示在模式选择器切“模拟目录”，B/C可用默认资料目录。

需要Node20+、Python3.10+；MCP依赖见Huazhu_Xiaohua_V2/requirements.txt。若没有MCP依赖，服务明确回退本地JSON，仍可演示；不能称MCP连接成功。包内不含runtime或真实密钥。

本机项目已经有runtime，可直接用4.7/scripts/启动冻结演示.command桥接已安装环境并启动本冻结副本。解压到其他电脑时请先准备环境；不要复制或分享私有密钥文件。

Verify_Xiaohua_Frozen.command执行28项生产HTTP规则验收。Check_Xiaohua_Live_Acceptance.command在本机网络/授权配置可用时进行真实语义与引用验收，首轮失败会停止；它会产生真实API请求。配置请运行Configure_DeepSeek.command由本人隐藏输入。

Open_Xiaohua_Demo.command保留可选DeepSeek服务入口；配置存在不等于连接/业务成功。本轮网络阻塞没有完成真实模型业务验收。

酒店价格、会员画像/房晚、关怀策略均为模拟或历史/团队摘要。36晚是固定虚构账户计算，摘要默认尚未提交，无真实预订、支付、退款、营销发送或工单。

旧的dist单文件HTML未随包交付，避免误认为直接打开HTML即可完成服务端三功能。开发源和必要资料保留；各文件哈希见FREEZE_MANIFEST.json。
