#!/bin/zsh
set -e
project_dir="${0:A:h}"
export PATH="$project_dir/runtime/py310-node20/bin:$PATH"
node "$project_dir/Huazhu_Xiaohua_V2/check_deepseek.cjs" || true
echo '上方仅显示连接结果，不显示密钥。按回车关闭。'
read
