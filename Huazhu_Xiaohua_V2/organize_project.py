"""Build a reproducible data registry, current demo, and source release.

No datasets are silently merged into runtime. Historical source locations remain valid.
"""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import hashlib
import json
import shutil
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parent
PROJECT=ROOT.parent
OUTPUT=PROJECT/'output'
VERSION='classroom-2026-12-03-deepseek-v1.1'

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def write(path,text):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(text,encoding='utf-8')

def main():
    # Rebuild deterministic new datasets and current standalone; legacy build_data.py is excluded.
    for script in ['build_member_data.py','build_member2_catalogue.py','build_interaction_events.py','build_knowledge.py','build.py']:
        subprocess.run([sys.executable,str(ROOT/script)],cwd=ROOT,check=True)
    node=PROJECT/'runtime/py310-node20/bin/node'
    subprocess.run([str(node) if node.exists() else 'node',str(ROOT/'export_member_overview.cjs')],cwd=ROOT,check=True)
    subprocess.run([str(node) if node.exists() else 'node','-e',"require('./backend/upgrade-progress.cjs').installUpgradeTool({});require('node:fs').writeFileSync('data/tool-schemas.json',JSON.stringify(require('./src/core.js').schemas,null,2))"],cwd=ROOT,check=True)
    subprocess.run([str(node) if node.exists() else 'node',str(ROOT/'export_bilingual_preview.cjs')],cwd=ROOT,check=True)
    read=lambda name:json.loads((ROOT/'data'/name).read_text())
    rows=[]
    def add(id,name,count,version,mode,status,builder,note):
        p=ROOT/'data'/name
        rows.append(dict(dataset_id=id,path='data/'+name,record_count=count,version=version,
            data_mode=mode,integration_status=status,builder=builder,sha256=digest(p),notes=note))
    kb=read('kb.json');ck=read('client-knowledge.json');hotels=read('hotels.json')
    members=read('members.json');events=read('member-events.json');catalogue=read('member2-catalogue.json');interactions=read('interaction-events.json')
    add('benefit_rules','kb.json',len(kb),ck['version'],'team_research_summary','connected_to_demo','build_knowledge.py','包含新版摘要与历史规则，官方原件已核验数为0')
    add('client_research','client-knowledge.json',len(ck['records']),ck['version'],'team_research_summary','connected_to_demo','build_knowledge.py','品牌、服务及触点知识；保留原文与来源')
    add('demo_hotel_search','hotels.json',len(hotels),'2.0.0','mixed_simulated_and_historical','connected_to_demo',None,'当前搜索专用旧目录：3个模拟样本、2个历史样本；不得冒充实时目录；不可用完整重建命令覆盖成新目录')
    add('member_profiles','members.json',len(members['members']),members['meta']['version'],'simulated','connected_to_demo','build_member_data.py','含预算区间；member-context.cjs 可读取，由应用身份绑定聊天会话，授权检查后采用偏好')
    add('member_ledger','member-events.json',len(events['events']),events['meta']['version'],'simulated','connected_to_demo','build_member_data.py','会员事实计算用原台账，不与标准化互动投影重复累计')
    counts={k:len(catalogue[k]) for k in ['brands','hotels','price_observations','search_observations','conflicts']}
    add('member2_catalogue','member2-catalogue.json',counts,catalogue['meta']['version'],'historical_observation','connected_to_demo','build_member2_catalogue.py','19品牌/4样本/5历史价格；有来源，原件待核验；已接入资料查询及资料目录模式；不提供实时报价')
    add('interaction_events','interaction-events.json',len(interactions['events']),interactions['meta']['version'],'simulated','connected_to_demo','build_interaction_events.py','71原台账投影+8新增互动，不是另外79次交易；已接入当前会员的聊天查询')
    add('interaction_fixtures','interaction-fixtures.json',len(read('interaction-fixtures.json')['events']),'interaction-events-1.0.0','simulated','source_fixture',None,'8条新增互动来源，维护该文件后重建标准化数据')
    add('care_policy','care-policy.json',1,read('care-policy.json')['version'],'simulated','connected_to_demo',None,'首页主动关怀与顾客主动建议的课堂规则，不是华住官方营销政策')
    registry=dict(release_version=VERSION,generated_at=datetime.now(ZoneInfo('Asia/Shanghai')).isoformat(),
        storage_type='local_json_files',production_database=False,model_connected=False,model_status_scope='offline_static_build',service_model_status_endpoint='/api/model-status',deepseek_backend='implemented_credentials_external',datasets=rows,
        supporting_files=['data/member-data.schema.json','data/interaction-events.schema.json','data/materials.json',
            'data/source-extracts.json','data/tool-schemas.json','knowledge/sources/member2-extracts.json'],
        readme='data/README.md')
    write(ROOT/'data/datasets-manifest.json',json.dumps(registry,ensure_ascii=False,indent=2)+'\n')
    lines=['# 数据目录与接入状态','',f'整理版本：{VERSION}。当前存储为本地JSON文件，不是生产数据库。',
        '', '|数据|文件|数量|状态|说明|','|---|---|---|---|---|']
    states={'connected_to_demo':'已接入Demo','local_adapter_only':'本地适配器，已接入当前会员的聊天查询','dataset_only':'独立数据集，已接入当前会员的聊天查询','source_fixture':'构建来源'}
    for r in rows:lines.append('|'+ '|'.join([r['dataset_id'],r['path'],str(r['record_count']),states[r['integration_status']],r['notes']])+'|')
    lines+=['','## 使用原则','',
        '- 机器目录为 datasets-manifest.json，含文件哈希、数量、版本、构建脚本和接入状态。',
        '- 会员原台账与互动事件是来源及投影关系，不可合并统计为150条独立行为。',
        '- 历史资料目录与模拟搜索目录不互相覆盖；会员等级与消费记录不能证明官方权益。',
        '- 模拟/历史标记、来源、查询条件、未知值和版本必须保留；无实时业务接口。',
        '- 使用 organize_project.py 重建整理版；build_data.py 为旧初始化脚本，会覆盖知识库和 src/data.js，避免单独使用。',
        '- 团队新原件应先人工核对再替换构建源，不能仅因文件新而标为官方已核验。',
        '', '## 维护入口','',
        '会员：build_member_data.py；新目录：build_member2_catalogue.py；互动：data/interaction-fixtures.json 与 build_interaction_events.py；权益：knowledge/sources 与 build_knowledge.py。',
        '', '字段文档位于 docs/MEMBER_DATA_DICTIONARY.md、docs/MEMBER2_CATALOGUE_DICTIONARY.md、docs/INTERACTION_EVENT_DEFINITION.md。']
    write(ROOT/'data/README.md','\n'.join(lines)+'\n')
    # Archive overwritten deliverables once; preserve existing links as identical compatibility copies.
    archive=PROJECT/'previous_versions/before-project-organization'
    write(archive/'README.md','整理前文件保留在本机此目录。当前源码导出包仅含此说明，不携带旧压缩包。\n')
    canonical=OUTPUT/'demo/Xiaohua_Demo.html'
    standalone=ROOT/'dist/Huazhu_Xiaohua_V2.html'
    aliases=[PROJECT/'Huazhu_Xiaohua_V2.html',OUTPUT/'knowledge/Xiaohua_Member2_KB_Demo.html']
    for p in aliases:
        if p.exists():
            dest=archive/p.relative_to(PROJECT)
            if not dest.exists():dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
        p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(standalone,p)
    canonical.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(standalone,canonical)
    shutil.copy2(ROOT/'knowledge/小华知识库_阅读版.md',OUTPUT/'knowledge/Xiaohua_Knowledge_Base.md')
    # Older ZIPs are archived instead of left beside current deliverables.
    for p in [PROJECT/'Huazhu_Xiaohua_V2_Development.zip',OUTPUT/'knowledge/Xiaohua_Member2_Knowledge_Package.zip']:
        if p.exists():
            dest=archive/p.relative_to(PROJECT)
            dest.parent.mkdir(parents=True,exist_ok=True)
            if not dest.exists():shutil.move(str(p),str(dest))
    release=OUTPUT/'release';release.mkdir(parents=True,exist_ok=True)
    # Fresh source archive, excluding execution caches and old distribution duplicates.
    with ZipFile(release/'Xiaohua_Organized_Source.zip','w',ZIP_DEFLATED) as z:
        for p in sorted(ROOT.rglob('*')):
            if p.is_file() and not p.name.startswith('.env') and not any(x in {'__pycache__','.DS_Store','.local','.git'} for x in p.parts):
                z.write(p,Path('Huazhu_Xiaohua_V2')/p.relative_to(ROOT))
        for name in ['README.md','Start_Xiaohua.command','Open_Xiaohua_Demo.command','Rebuild_Xiaohua.command','Configure_DeepSeek.command','Check_DeepSeek.command','Check_Xiaohua_Conversation.command','Open_Xiaohua_Offline.command']:
            p=PROJECT/name
            if p.exists():z.write(p,name)
        for folder in ['member-data','hotel-brand-data','interaction-data','verification']:
            for p in sorted((OUTPUT/folder).rglob('*')):
                if p.is_file():z.write(p,p.relative_to(PROJECT))
        # New catalogue builder requires this actual source path, not an invented upstream URL.
        p=PROJECT/'MKT6013_procedure_documents/MKT6013 CRM Project 2 Plan-v2.docx'
        z.write(p,p.relative_to(PROJECT))
        z.write(canonical,canonical.relative_to(PROJECT))
        for p in aliases+[archive/'README.md']:
            z.write(p,p.relative_to(PROJECT))
    write(OUTPUT/'demo/README.md','''# 当前演示入口

DeepSeek语义版：双击项目根目录 Open_Xiaohua_Demo.command，启动本地服务并打开浏览器。
直接打开 Xiaohua_Demo.html 或 Open_Xiaohua_Offline.command 仍为离线规则演示，不调用DeepSeek。
服务版通过DeepSeek解析意图并执行本地工具，需配置密钥；未配置或失败时明确提示，不能声称模型已连接。界面和数据保留。

本地服务使用根目录 Start_Xiaohua.command，需项目环境 Node20/Python3.10；环境未随源码ZIP打包。
离线HTML没有MCP；服务版尝试真实MCP读取，失败回落本地适配器。
模拟会员、酒店品牌目录和互动已接入聊天；DeepSeek真实调用需配置密钥并验证，不能将文件存在或模拟API测试当作联通成功。
''')
    write(release/'README.md','''# 当前源码包

Xiaohua_Organized_Source.zip 包含源代码、数据、来源文档、构建脚本、单文件演示和校验材料。
不含 runtime 环境。解压后可直接打开 output/demo/Xiaohua_Demo.html；服务模式需 Node20+、Python3.10+及 requirements.txt。
导出目录中历史测试材料可能属于先前版本；本轮实际验证以 output/verification 为准。
''')
    print('Organized release:',canonical)
    print('Data registry:',ROOT/'data/datasets-manifest.json')

if __name__=='__main__':main()
