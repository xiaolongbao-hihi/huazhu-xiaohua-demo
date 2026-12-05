'use strict';
const fs=require('node:fs'),path=require('node:path');
const {Session}=require('./src/core.js'),{processTurn}=require('./backend/semantic-agent.cjs'),{DeepSeekClient}=require('./backend/deepseek.cjs');
(async()=>{
 const agent=new Session({member_id:'SIM-M001',mode:'research_catalogue'}),client=new DeepSeekClient();
 const cases=[['帮我找合适的酒店','city'],['我想找酒店就好','city'],['深圳','check_in']];const results=[];
 for(const [text,field] of cases){const reply=await processTurn(agent,text,client);const passed=reply.kind==='ask'&&reply.field===field;results.push({input:text,expected_field:field,passed,reply,model_status:client.publicStatus()});console.log(JSON.stringify({input:text,passed,reply},null,2));if(reply.kind==='error')break;}
 const report={checked_at:new Date().toISOString(),transport:client.publicStatus().transport,real_api_verified:client.publicStatus().connected,passed:results.filter(x=>x.passed).length,total:cases.length,executed:results.length,results};
 const target=path.join(__dirname,'../output/verification/booking-semantic-live-check.json');fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');process.exitCode=report.passed===cases.length?0:1;
})();
