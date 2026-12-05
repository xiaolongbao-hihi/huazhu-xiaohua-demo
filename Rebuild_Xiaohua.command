#!/bin/zsh
set -e
project_dir="${0:A:h}"
export PATH="$project_dir/runtime/py310-node20/bin:$PATH"
python_bin="$project_dir/runtime/py310-node20/bin/python"
if [[ ! -x "$python_bin" ]]; then
  python_bin="${XIAOHUA_PYTHON:-python3}"
fi
cd "$project_dir"
"$python_bin" Huazhu_Xiaohua_V2/organize_project.py
echo '整理完成：output/demo/Xiaohua_Demo.html'
