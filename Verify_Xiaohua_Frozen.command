#!/bin/zsh
set -e
project_dir="${0:A:h}"
export PATH="$project_dir/runtime/py310-node20/bin:$PATH"
if [[ -x "$project_dir/runtime/py310-node20/bin/python" ]]; then export XIAOHUA_PYTHON="$project_dir/runtime/py310-node20/bin/python"; fi
node "$project_dir/Huazhu_Xiaohua_V2/acceptance.cjs" --engine=rules --out="$project_dir/output/local-acceptance.json" || true
echo '规则/检索HTTP验收已结束；没有调用真实模型。按回车关闭。'
read
