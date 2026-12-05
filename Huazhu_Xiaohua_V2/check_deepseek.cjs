'use strict';
const fs=require('node:fs'),path=require('node:path'),{DeepSeekClient}=require('./backend/deepseek.cjs');
(async()=>{
 const client=new DeepSeekClient();let report;
 try{const r=await client.verify();report={...r,real_api_verified:r.transport==='deepseek_https',test:'single_minimal_json_healthcheck',user_records_sent:false};}
 catch(e){report={status:e.status||'error',error_code:e.code||'verification_failed',real_api_verified:false,user_records_sent:false};}
 report.checked_at=new Date().toISOString();report.api_request_attempts=client.state.request_count;
 const out=path.join(__dirname,'../output/verification');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'deepseek-live-check.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
 if(!report.real_api_verified){console.log('尚未证明真实API可调用；请检查本机配置、余额或网络。密钥不会被输出。');process.exitCode=1;}
})();
