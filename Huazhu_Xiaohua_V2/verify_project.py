"""Run actual local checks and write current status without borrowing historical results."""
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent/'output/verification'

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    env=dict(os.environ)
    runtime=ROOT.parent/'runtime/py310-node20/bin'
    env['PATH']=str(runtime)+os.pathsep+env.get('PATH','')
    env['XIAOHUA_PYTHON']=sys.executable
    node=str(runtime/'node') if (runtime/'node').exists() else 'node'
    jobs=[('logic',[node,'--test','tests/core.test.cjs','tests/knowledge.test.cjs','tests/summary-ui.test.cjs','tests/member-context.test.cjs','tests/connected-data.test.cjs','tests/care.test.cjs','tests/deepseek.test.cjs']),
          ('http',[node,'--test','tests/http.test.cjs']),
          ('deepseek_http_mock',[node,'--test','tests/deepseek-http.test.cjs']),
          ('member_schema',[sys.executable,'tests/validate_member_data.py']),
          ('catalogue',[sys.executable,'tests/member2_catalogue_test.py']),
          ('interactions',[sys.executable,'tests/interaction_events_test.py']),
          ('organization',[sys.executable,'tests/project_organization_test.py']),
          ('mcp',[sys.executable,'mcp_probe.py'])]
    def run(job):
        name,command=job
        try:
            p=subprocess.run(command,cwd=ROOT,env=env,text=True,capture_output=True,timeout=50)
            log=p.stdout+'\n'+p.stderr;code=p.returncode
        except subprocess.TimeoutExpired as e:
            log='TIMEOUT after 50 seconds\n'+str(e.stdout or '')+str(e.stderr or '');code=124
        (OUT/(name+'.txt')).write_text(log,encoding='utf-8')
        count=re.search(r'# tests (\d+)',log) or re.search(r'Ran (\d+) tests?',log)
        return dict(check=name,status='passed' if code==0 else 'failed',exit_code=code,
            test_count=int(count[1]) if count else None,log=name+'.txt')
    with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(run,jobs))
    record=dict(executed_at=datetime.now(ZoneInfo('Asia/Shanghai')).isoformat(),checks=results,
        browser_visual_test='service_browser_smoke_see_browser-smoke.md',voice_test='not_run',model_live_verified_in_this_test_run=False,deepseek_test_scope='mock_transport_only; real credentials intentionally not required')
    (OUT/'results.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    lines=['# 项目整理与实际验证','',f'执行时间：{record["executed_at"]}。','',
        '## 本轮已整理','',
        '- data/README.md 与 datasets-manifest.json 汇总9组数据与规则配置，列明数量、版本、来源模式、哈希与接入状态。',
        '- 语义版入口为根目录 Open_Xiaohua_Demo.command，需后端与密钥；output/demo/Xiaohua_Demo.html及Open_Xiaohua_Offline.command为离线规则演示。',
        '- 根目录README、源码README及重建脚本已统一；旧压缩包移入 previous_versions/before-project-organization，旧文件保留备份。',
        '- output/release/Xiaohua_Organized_Source.zip 为当前源码包，不含运行环境。',
        '', '## 实际测试','', '|检查|数量|结果|原始日志|','|---|---|---|---|']
    labels={'logic':'现有逻辑回归','deepseek_http_mock':'DeepSeek语义HTTP（模拟API响应）','http':'HTTP会话及工具集成','member_schema':'画像Schema与跨记录校验',
        'catalogue':'成员2目录来源校验','interactions':'互动事件校验','organization':'整理结构与导出包校验','mcp':'真实MCP握手／发现／读取'}
    for r in results:lines.append(f'|{labels[r["check"]]}|{r["test_count"] if r["test_count"] is not None else "不计算题目通过率"}|{r["status"]}|{r["log"]}|')
    lines+=['','结果来自本轮实际执行；失败与限制保留在原始日志，不引用历史测试充当本轮结果。HTTP为1个集成测试，包含多个断言，不将断言数另计为测试题数。',
        '', '## 接入状态与限制','',
        '已接入Demo：47条权益摘要、36条Client Research、原有5条模拟/历史目录，以及8份模拟会员画像、71条事实台账、19品牌/4样本/5历史价资料目录与79条标准化互动。含首页关怀工具，共12个逻辑工具。',
        '', '画像由应用选择的模拟身份绑定，未知/拒绝个性化授权不自动采用偏好。资料目录不确认当前价格或预算满足；聊天查询互动只读当前会员。71与79存在投影关系，不重复累计消费。',
        '', '已实现DeepSeek HTTPS语义解析、工具分发及引用式RAG回答；该自动测试采用明确标记的模拟API响应，不证明真实DeepSeek已联通。用户选择稍后配置密钥；真实调用仍待配置和单独验证。无真实CRM或交易，官方原件已核验数仍为0。',
        '', '服务版桌面浏览器冒烟及手机组件截图已检查，见browser-smoke.md、care-browser-smoke.md和deepseek-browser-smoke.md；未测试所有手机尺寸、真实手机与真实语音。源码包不含runtime；在其他电脑使用本地服务需另备Node20+、Python3.10+与requirements依赖。',
        '', '## 未通过检查','']
    failed=[r for r in results if r['status']!='passed']
    lines += [f'- {r["check"]}：退出码{r["exit_code"]}，见{r["log"]}。' for r in failed] or ['本轮自动检查无失败项。']
    (OUT/'整理报告.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(json.dumps(results,ensure_ascii=False))
    return 1 if failed else 0

if __name__=='__main__':raise SystemExit(main())
