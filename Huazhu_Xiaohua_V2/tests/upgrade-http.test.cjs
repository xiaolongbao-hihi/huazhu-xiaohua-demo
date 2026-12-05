'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
test('production HTTP handles screenshot upgrade wording without API/schema dependency',async()=>{
 const root=path.join(__dirname,'..'),child=spawn(process.execPath,['server.cjs'],{cwd:root,env:{...process.env,PORT:'0',XIAOHUA_ENGINE:'deepseek'}});let log='';
 try{
 const base=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('startup timeout')),15000);child.stdout.on('data',x=>{log+=x;const m=log.match(/Local: (http:\/\/127\.0\.0\.1:\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});child.on('exit',()=>{clearTimeout(timer);reject(Error('startup failed'));});});
 const s=await fetch(base+'/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({member_id:'SIM-M001'})});const cookie=s.headers.get('set-cookie').split(';')[0];
 const response=await fetch(base+'/api/turn',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({text:'我距离铂金会员还需要居住多少个晚上'})}),r=await response.json();
 a.equal(response.status,200);a.equal(r.reply.kind,'upgrade_progress');a.equal(r.reply.result.data.remaining_nights,36);a.equal(r.reply.processing_mode,'application_rule_and_calculation');a.ok(r.logs.some(x=>x.tool==='calculate_upgrade_progress'));a.ok(!r.logs.some(x=>x.tool==='deepseek_semantic_parse'));
 }finally{child.kill();}
});
