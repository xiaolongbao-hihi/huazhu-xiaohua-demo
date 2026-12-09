# 双语版本公开分支验证 · 2026-12-09

## 来源与迁移

本地来源提交：`0e41e80`。远程基准：`e9b6fd622017ec7e4590bc1e764d7606be4ed37d`（main）。通过GitHub连接器从该远程提交创建功能分支，所有未涉及的远程文件与历史保留，不合并本地独立仓库历史、不强推。

比对发现73个现有文件内容一致。本次业务改动所涉及的远程文件与本地修改前基准一致；远程`tests/knowledge.test.cjs`关于公开副本缺少Word原件时跳过哈希测试的调整保持原样。根目录README保留启动、发布边界与既有线上入口，并补充双语说明。现有Pages工作流与构建脚本保持原样。

## 本次实际执行

- 在公开迁移副本执行 `node --test Huazhu_Xiaohua_V2/tests/*.test.cjs`：186项，182通过、3失败、1跳过。三个失败为HTTP / DeepSeek HTTP替身 / 升级HTTP测试，环境禁止本地服务监听端口（EPERM）；不能记为通过。Word原件哈希核验因公开副本不包含原件而跳过，不能记为通过。
- 请求处理层的无socket回归通过；不代表完整HTTP集成已验证。
- 完整本地资料执行Python检查：31项通过。
- 公开迁移副本：互动事件13项检查通过，会员schema/台账验证通过。目录原文检查`member2_catalogue_test.py`因未发布的`output/hotel-brand-data/成员2资料原文索引.json`无法导入；没有修改测试来绕过，也没有将私有附件上传。
- 独立HTML通过`build.py`重新生成，与完整本地交付一致。
- 保留的`python tools/build_pages.py`成功构建浏览器静态站点，全部引用资源存在，入口不加载backend.js，默认仍是模拟目录。
- 未调用真实付费DeepSeek API，未执行真实业务操作。
- 此前界面人工检查记录保留在双语修改说明中，不当作本次新执行的浏览器测试。

## 发布范围与限制

新增共用升级逻辑、双语展示/文案/测试，以及`Huazhu_Xiaohua_V2/dist/Huazhu_Xiaohua_V2.html`独立演示。不上传`.local`、`.env`、真实密钥、Cookie、runtime、Word/Excel团队原件、私有执行轨迹与临时产物。原冻结下载包和原发布记录不覆盖，新的增量哈希清单见`BILINGUAL_PUBLICATION_MANIFEST.json`。

当前Pages工作流只响应main推送或手动触发；本次功能分支与PR不触发自动预览。未手动部署、未合并、未修改生产设置。原线上入口在PR合并并部署成功前仍是旧版。

静态演示无DeepSeek/MCP后端连接。积分房兑换比例待确认，图片内嵌中文保留。离线英语只支持已覆盖的核心表达。
