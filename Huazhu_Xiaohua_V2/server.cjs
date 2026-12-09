const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync,execFile}=require('node:child_process');
const {Session,schemas}=require('./src/core.js');
const {DeepSeekClient}=require('./backend/deepseek.cjs'),{processTurn,explicitUpgradePlan}=require('./backend/semantic-agent.cjs');
const I=require('./src/i18n.js');
const modelClient=new DeepSeekClient();const semanticEnabled=process.env.XIAOHUA_ENGINE!=='rules';
const modelStatus=()=>({...modelClient.publicStatus(),enabled:semanticEnabled,connected:semanticEnabled&&modelClient.publicStatus().connected});
function bindModel(agent){require('./backend/upgrade-progress.cjs').installUpgradeTool(agent);agent.runtimeModelStatus=modelStatus;return agent;}
console.log('Chat engine:',semanticEnabled?'DeepSeek semantic API (credential/connection status checked at request time)':'explicit rules-only mode');
let data,transport='local_adapter';try{data=JSON.parse(execFileSync(process.env.XIAOHUA_PYTHON||'python',['mcp_probe.py','--export'],{cwd:__dirname,timeout:12000,stdio:['ignore','pipe','pipe']}));transport='mcp_stdio_data';console.log('MCP initialized; resources discovered and read.');}catch{console.log('MCP unavailable; explicit local adapter fallback.');}
const sessions=new Map();const PORT=Number(process.env.PORT||8765),HOST=process.env.HOST||'127.0.0.1';
const server=http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/')){if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return json(403,{status:'unauthorized'});
 let cookie=req.headers.cookie?.match(/(?:^|; )xiaohua=([a-f0-9]{64})(?:;|$)/)?.[1],record=cookie&&sessions.get(cookie);
 if(req.method==='POST'&&u.pathname==='/api/session'){
 let config={};try{let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2048)return json(413,{status:'error'});}config=JSON.parse(raw||'{}');}catch{return json(400,{status:'error'});}
 if(config.locale!==undefined&&!I.validLocale(config.locale))return json(400,{status:'error',message:'invalid_locale'});
 const member_id=config.member_id===undefined?'SIM-M001':config.member_id;const mode=config.mode||'research_catalogue';
 if(!['simulated','historical_observation','research_catalogue'].includes(mode)||!require('./data/members.json').members.some(m=>m.member_id===member_id))return json(400,{status:'unauthorized'});
 cookie=crypto.randomBytes(32).toString('hex');record={agent:bindModel(new Session({data,member_id,mode})),at:Date.now()};record.locale=config.locale||'zh-CN';record.agent.transport=transport;sessions.set(cookie,record);res.setHeader('Set-Cookie',`xiaohua=${cookie}; HttpOnly; SameSite=Strict; Path=/`);return json(200,{status:'ok',context:record.agent.context,member_id:record.agent.memberId,mode:record.agent.mode,transport,model_status:modelStatus()});}
 if(!record||Date.now()-record.at>3600000)return json(401,{status:'unauthorized'});record.at=Date.now();
 if(req.method==='GET'&&u.pathname==='/api/model-status')return json(200,modelStatus());
 if(req.method==='GET'&&u.pathname==='/api/tools')return json(200,schemas);
 if(req.method==='GET'&&u.pathname==='/api/logs')return json(200,{context:record.agent.context,logs:record.agent.logs});
 if(req.method!=='POST')return json(405,{status:'error'});
 let body='';try{for await(const chunk of req){body+=chunk;if(body.length>16384){json(413,{status:'error'});return;}}body=JSON.parse(body||'{}');}catch{return json(400,{status:'error'});}
 if(u.pathname==='/api/turn'){if(body.locale!==undefined&&!I.validLocale(body.locale))return json(400,{status:'error',message:'invalid_locale'});if(body.intent_hint!==undefined&&body.intent_hint!==null&&!Object.hasOwn(I.entryText,body.intent_hint))return json(400,{status:'error',message:'invalid_intent_hint'});if(record.busy)return json(409,{status:'conflict',message:'当前会话正在处理上一条消息'});if(typeof body.text!=='string'||body.text.length>500)return json(400,{status:'error'});if(!['simulated','historical_observation','research_catalogue',undefined].includes(body.mode))return json(400,{status:'error'});if(body.mode&&body.mode!==record.agent.mode){record.agent=bindModel(new Session({data,mode:body.mode,member_id:record.agent.memberId}));record.agent.transport=transport;}
 record.locale=body.locale||'zh-CN';record.busy=true;try{if(body.selected_hotel_id)record.agent.selectHotel(body.selected_hotel_id);const reply=(semanticEnabled||explicitUpgradePlan(body.text))?await processTurn(record.agent,body.text,modelClient,{intent_hint:body.intent_hint,locale:record.locale}):record.agent.turn(body.text);return json(200,{reply,context:record.agent.context,logs:record.agent.logs,transport,model_status:modelStatus()});}catch{return json(500,{status:'error',message:'请求未完成，未输出未验证结果'});}finally{record.busy=false;}}
 if(u.pathname==='/api/fault'){if(!['search_hotels','retrieve_benefit_rules'].includes(body.name)||!['unavailable','timeout',null].includes(body.status))return json(400,{status:'error'});record.agent.faults[body.name]=body.status;return json(200,{status:'ok'});}
 if(u.pathname==='/api/tool')return json(200,record.agent.call(body.name,body.args));
 return json(404,{status:'error'});
 }
 const root=path.join(__dirname,'src');const name=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));const target=path.resolve(root,name);if(!target.startsWith(root+path.sep))return json(403,{status:'unauthorized'});
 try{let bytes=fs.readFileSync(target);if(name==='index.html')bytes=bytes.toString().replace('</body>','<script src="backend.js"></script></body>');res.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[path.extname(target)]||'application/octet-stream'});res.end(bytes);}catch{return json(404,{status:'error'});}
});
let listeningPort=PORT;
server.on('error',e=>{if(e.code==='EADDRINUSE'&&!process.env.PORT&&listeningPort<PORT+5){console.log(`Port ${listeningPort} occupied; trying ${listeningPort+1}.`);server.listen(++listeningPort,HOST);}else{console.error('Local server could not start:',e.code||e.message);process.exit(1);}});
server.on('listening',()=>{const url=`http://${HOST}:${server.address().port}`;console.log(`Local: ${url}`);if(process.env.XIAOHUA_OPEN_BROWSER==='1'&&process.platform==='darwin')execFile('open',[url],()=>{});});
server.listen(listeningPort,HOST);
setInterval(()=>{for(const [key,val]of sessions)if(Date.now()-val.at>3600000)sessions.delete(key);},60000).unref();
