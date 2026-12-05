#!/bin/zsh
set -e
project_dir="${0:A:h}"
export PATH="$project_dir/runtime/py310-node20/bin:$PATH"
if [[ -x "$project_dir/runtime/py310-node20/bin/python" ]]; then
  export XIAOHUA_PYTHON="$project_dir/runtime/py310-node20/bin/python"
else
  export XIAOHUA_PYTHON="${XIAOHUA_PYTHON:-python3}"
fi
cd "$project_dir/Huazhu_Xiaohua_V2"
"$XIAOHUA_PYTHON" --version
node --version
echo '服务就绪后，请在浏览器打开下方 Local 地址。按 Control+C 停止服务。'
node server.cjs
