#!/bin/zsh
set -e
project_dir="${0:A:h}"
export PATH="$project_dir/runtime/py310-node20/bin:$PATH"
if [[ -x "$project_dir/runtime/py310-node20/bin/python" ]]; then export XIAOHUA_PYTHON="$project_dir/runtime/py310-node20/bin/python"; fi
echo '将使用本机私有配置向DeepSeek发起真实语义与引用调用；仅发送虚构课堂数据。'
node "$project_dir/Huazhu_Xiaohua_V2/acceptance.cjs" --engine=deepseek --out="$project_dir/output/live-acceptance.json" || true
echo '真实模型验收结束；首轮不可用时停止，未执行项目不得计为通过。按回车关闭。'
read
