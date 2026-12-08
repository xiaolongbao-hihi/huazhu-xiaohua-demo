"""Build a browser-only classroom demo from the existing published source."""
from pathlib import Path
import shutil
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'Huazhu_Xiaohua_V2' / 'src'
OUT = ROOT / '_site'
OUT.mkdir(exist_ok=True)
for item in SRC.iterdir():
    if item.name == 'backend.js':
        continue
    if item.is_dir():
        shutil.copytree(item, OUT / item.name, dirs_exist_ok=True)
    else:
        shutil.copy2(item, OUT / item.name)
index = (OUT / 'index.html').read_text()
assert 'backend.js' not in index, 'Do not load local server transport on Pages'
index = index.replace('INTERACTIVE DEMO · V0.1', 'ONLINE DEMO · 浏览器规则版').replace('交互原型 V0.1', '在线课堂演示')
index = index.replace('说说你的出差订房需求', '体验订房、权益问答与出行关怀').replace('对比特点，选一家合适的酒店', '查看来源、模拟状态与交接摘要')
index = index.replace('课堂模拟原型。酒店、价格、房态和服务结果均为演示数据，不产生真实订单。', '在线规则／检索演示，不调用大模型或 MCP。会员完全虚构；酒店推荐默认使用模拟目录。无实时房价、房态、预订、退款或工单。资料规则保留来源和待核验状态。')
(OUT / 'index.html').write_text(index)
v2 = (OUT / 'v2.js').read_text()
assert "mode:'research_catalogue'" in v2
v2 = v2.replace("mode:'research_catalogue'", "mode:'simulated'", 1)
v2 = v2.replace('本地适配器 · 模型未连接 · 资料状态随答案展示', '浏览器规则／检索 · 未调用模型或 MCP · 资料状态随答案展示')
v2 = v2.replace('V2.4 · 语义接入版', 'V2.4 · 在线规则演示').replace('华住会 · 小华 V2.4 语义接入版', '华住会 · 小华在线课堂演示')
assert '语义接入版' not in v2, 'Online title must describe the browser rule adapter'
(OUT / 'v2.js').write_text(v2)
(OUT / '.nojekyll').touch()
# Catch missing script, stylesheet or local image paths before publishing.
import re
for path in re.findall(r'(?:src|href)="([^"]+)"', index):
    if path.startswith(('data:', 'http:', 'https:', '#')):
        continue
    if not (OUT / path).is_file():
        raise SystemExit('Missing preview asset: ' + path)
print('Built browser-only preview:', OUT)
