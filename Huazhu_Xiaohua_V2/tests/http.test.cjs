const {test}=require('node:test'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
test('HTTP: authenticated sessions, turn tools, isolation, schemas, denied unknown session and cross-origin',async()=>{const child=spawn(process.execPath,['server.cjs'],{cwd:require('node:path').join(__dirname,'..'),env:{...process.env,PORT:'0',XIAOHUA_ENGINE:'rules'}});let text='';try{await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('startup timeout')),20000);child.stdout.on('data',d=>{text+=d;if(text.includes('Local:')){clearTimeout(t);resolve();}});child.on('exit',c=>reject(Error('server exited '+c)));});
 const base=text.match(/Local: (http:\/\/127\.0\.0\.1:\d+)/)[1];const session=async(member_id)=>{const r=await fetch(base+'/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({member_id})});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};const a=await session('SIM-M001'),b=await session('SIM-M002');
 assert.equal((await fetch(base+'/api/logs')).status,401);assert.equal((await fetch(base+'/api/logs',{headers:{cookie:'xiaohua='+'a'.repeat(64)}})).status,401);
 const t=await fetch(base+'/api/turn',{method:'POST',headers:{cookie:a,'content-type':'application/json'},body:JSON.stringify({text:'深圳福田周五住一晚每晚350元以内'})});const data=await t.json();assert.equal(data.reply.result.status,'ok');assert.equal(data.transport,'mcp_stdio_data');
 const other=await(await fetch(base+'/api/logs',{headers:{cookie:b}})).json();assert.equal(other.context.city,null);
 assert.equal((await fetch(base+'/api/logs',{headers:{cookie:a,origin:'https://example.invalid'}})).status,403);
 const schemas=await(await fetch(base+'/api/tools',{headers:{cookie:a}})).json();assert.equal(Object.keys(schemas).length,13);
 const research=await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie:a,'content-type':'application/json'},body:JSON.stringify({text:'积分能换什么'})})).json();assert.equal(research.reply.kind,'knowledge');assert.equal(research.reply.result.data.authoritative,false);assert.ok(research.reply.result.data.records[0].source_quote);

 const tool=async(cookie,name,args={})=>(await(await fetch(base+'/api/tool',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({name,args})})).json());
 assert.equal((await tool(a,'get_member_profile')).data.member.member_id,'SIM-M001');
 assert.equal((await tool(b,'get_member_profile')).data.member.member_id,'SIM-M002');
 const history=await tool(b,'get_member_interactions',{event_type:null,limit:30});assert.ok(history.data.events.every(e=>e.member_id==='SIM-M002'));
 assert.equal((await tool(a,'get_member_profile',{member_id:'SIM-M002'})).status,'error');
 const invalid=await fetch(base+'/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({member_id:'other'})});assert.equal(invalid.status,400);
 const profileReply=await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie:b,'content-type':'application/json'},body:JSON.stringify({text:'我的画像',mode:'simulated'})})).json();
 assert.equal(profileReply.reply.kind,'member_profile');assert.equal(profileReply.reply.result.data.member.member_id,'SIM-M002');
 const current=await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie:a,'content-type':'application/json'},body:JSON.stringify({text:'华强北有洗衣吗'})})).json();assert.equal(current.reply.kind,'catalogue');assert.equal(current.reply.result.data.current_quote_available,false);

 const homeCare=await tool(a,'get_personalized_care',{surface:'home'});assert.equal(homeCare.data.eligible,true);
 const advice=await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie:a,'content-type':'application/json'},body:JSON.stringify({text:'看看适合我的出行建议'})})).json();assert.equal(advice.reply.kind,'travel_advice');
 const declined=await(await fetch(base+'/api/turn',{method:'POST',headers:{cookie:a,'content-type':'application/json'},body:JSON.stringify({text:'暂不出行'})})).json();assert.equal(declined.reply.care_dismissed,true);
 assert.equal((await tool(a,'get_personalized_care',{surface:'home'})).data.eligible,false);
 }finally{child.kill();}});
