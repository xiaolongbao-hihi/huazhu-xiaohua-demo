'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
test('semantic HTTP path uses model JSON, protects identity, and labels mocked transport',async()=>{
 const root=path.join(__dirname,'..');const child=spawn(process.execPath,['--require',path.join(__dirname,'deepseek-http-preload.cjs'),'server.cjs'],{cwd:root,env:{...process.env,NODE_ENV:'test',PORT:'8782',XIAOHUA_ENGINE:'deepseek',DEEPSEEK_API_KEY:'sk-TEST_ONLY_NOT_A_REAL_SECRET'}});
 let output='';try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('startup timeout')),20000);child.stdout.on('data',x=>{output+=x;if(output.includes('Local:')){clearTimeout(timer);resolve();}});child.on('exit',()=>reject(Error('server startup failed')));});
  const base='http://127.0.0.1:8782';const create=async member_id=>{const r=await fetch(base+'/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({member_id})});a.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
  const one=await create('SIM-M001'),two=await create('SIM-M002');
  const turn=async(cookie,text)=>(await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({text})})).json());
  let r=await turn(one,'我的预算改成每晚300元以内');a.equal(r.context.budget_max,300);a.equal(r.reply.semantic_intent,'update_trip');
  r=await turn(one,'这次不去上海，改去杭州');a.equal(r.context.city,'杭州');
  r=await turn(one,'按我以前的住宿习惯，给我一点这次出行的建议');a.equal(r.reply.kind,'travel_advice');
  r=await turn(one,'目前没有出行安排');a.equal(r.reply.care_dismissed,true);
  r=await turn(two,'我想查自己的画像');a.equal(r.reply.result.data.member.member_id,'SIM-M002');a.ok(r.reply.grounded_answer.length);
  a.equal(r.model_status.transport,'test_double');a.equal(r.model_status.connected,false);
  const logs=await(await fetch(base+'/api/logs',{headers:{cookie:one}})).json();a.equal(logs.context.budget_max,300);
  a.ok(!JSON.stringify(r).includes('sk-TEST_ONLY'));
  a.equal((await fetch(base+'/api/model-status')).status,401);
 }finally{child.kill();}
});
