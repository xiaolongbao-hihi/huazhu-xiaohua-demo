"""Local hidden input; never place an API key in chat, HTML, archives or logs."""
import getpass
import json
import os
from pathlib import Path
import re

root=Path(__file__).resolve().parent
print('配置小华 DeepSeek API。密钥不会回显，不会写入前端或源码导出包。')
key=getpass.getpass('请粘贴你的 DeepSeek API Key，然后回车（输入不可见）：').strip()
if not re.fullmatch(r'[A-Za-z0-9_.-]{16,256}',key):
    raise SystemExit('密钥格式不符合预期，未保存；请核对复制内容。')
folder=root/'.local'
folder.mkdir(mode=0o700,exist_ok=True)
os.chmod(folder,0o700)
target=folder/'deepseek.json'
fd=os.open(str(target),os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
with os.fdopen(fd,'w') as f:
    json.dump({'api_key':key,'model':'deepseek-flash'},f)
os.chmod(target,0o600)
key=None
print('密钥已保存到本机私有配置。此步骤尚未证明API可调用。')
print('接入代码就绪后，运行 Check_DeepSeek.command 做一次真实调用验证。')
