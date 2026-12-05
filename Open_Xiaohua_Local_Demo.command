#!/bin/zsh
set -e
project_dir="${0:A:h}"
export XIAOHUA_ENGINE=rules
export XIAOHUA_OPEN_BROWSER=1
echo '本次为明确规则／检索演示，不调用DeepSeek，不代表大模型语义验收。'
exec "$project_dir/Start_Xiaohua.command"
