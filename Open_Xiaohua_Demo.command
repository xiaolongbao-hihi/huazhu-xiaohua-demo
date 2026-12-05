#!/bin/zsh
set -e
project_dir="${0:A:h}"
export XIAOHUA_OPEN_BROWSER=1
exec "$project_dir/Start_Xiaohua.command"
