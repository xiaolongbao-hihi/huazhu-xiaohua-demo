#!/bin/zsh
set -e
project_dir="${0:A:h}"
python_bin="$project_dir/runtime/py310-node20/bin/python"
if [[ ! -x "$python_bin" ]]; then python_bin="${XIAOHUA_PYTHON:-python3}"; fi
"$python_bin" "$project_dir/Huazhu_Xiaohua_V2/configure_deepseek.py"
echo '按回车关闭窗口。'
read
