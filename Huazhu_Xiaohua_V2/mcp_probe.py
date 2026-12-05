import asyncio,json,sys
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
async def main():
 root=Path(__file__).resolve().parent
 async with stdio_client(StdioServerParameters(command=sys.executable,args=[str(root/'mcp_server.py')])) as (read,write):
  async with ClientSession(read,write) as c:
   await c.initialize();resources=await c.list_resources();tools=await c.list_tools();manifest=await c.call_tool('get_data_manifest',{})
   cat=await c.read_resource('xiaohua://catalogue');kb=await c.read_resource('xiaohua://rules');mat=await c.read_resource('xiaohua://materials')
   result={'resources':[str(r.uri) for r in resources.resources],'tools':[t.name for t in tools.tools],'hotels':json.loads(cat.contents[0].text),'kb':json.loads(kb.contents[0].text),'materials':json.loads(mat.contents[0].text),'version':'2.0.0'}
   research=await c.read_resource('xiaohua://client-research')
   result['client_knowledge']=json.loads(research.contents[0].text)
   for key,uri in [('members','xiaohua://demo-members'),('member_events','xiaohua://demo-member-ledger'),('member2_catalogue','xiaohua://member2-catalogue'),('interaction_events','xiaohua://demo-interactions')]:
    resource=await c.read_resource(uri);result[key]=json.loads(resource.contents[0].text)
   if '--export' in sys.argv: print(json.dumps(result,ensure_ascii=False))
   else:print(json.dumps({'status':'ok','resource_count':len(result['resources']),'tools':result['tools'],'rules_read':len(result['kb']),'hotels_read':len(result['hotels']),'initialize_and_call':not manifest.isError},ensure_ascii=False))
if __name__=='__main__':asyncio.run(main())
