'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const CONFIG=path.join(__dirname,'../.local/deepseek.json');
const INTENTS=['membership_progress','hotel_recommendation','update_trip','benefit_question','catalogue_question','member_profile','member_interactions','travel_advice','decline_travel','handover','clarify','chitchat','out_of_scope'];
const TOPICS=['breakfast','checkout','points','points_posting','points_eligibility','upgrade','retain','discount','join','extra','overview','points_redemption','points_expiry','other'];
const FIELDS={city:'string',district_or_landmark:'string',budget_min:'number',budget_max:'number',budget_unit:['total','per_room_night'],rooms:'integer',guests:'integer',travel_purpose:'string',membership_tier:['星会员','银会员','金会员','铂金会员'],preferences:'array',booking_channel:['official','ota']};
const PLAN_KEYS=['intent','patch','date_change','benefit_topic','query','event_type','selection_index','use_profile_budget','needs_clarification','clarifying_question'];
class ModelError extends Error{constructor(code,status='error'){super(code);this.code=code;this.status=status;}}
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clean=s=>String(s).replace(/sk-[A-Za-z0-9_.-]{12,}/g,'[REDACTED_API_KEY]');
function validatePlan(p){
 const fail=()=>{throw new ModelError('invalid_semantic_plan');};
 if(!plain(p)||PLAN_KEYS.some(k=>!Object.hasOwn(p,k))||Object.keys(p).some(k=>!PLAN_KEYS.includes(k)&&k!=='target_membership_tier')||!INTENTS.includes(p.intent)||!plain(p.patch))fail();
 if(p.target_membership_tier!=null&&!['星会员','银会员','金会员','铂金会员'].includes(p.target_membership_tier))fail();
 for(const [k,v]of Object.entries(p.patch)){
   if(!Object.hasOwn(FIELDS,k))fail();const t=FIELDS[k];if(v===null)continue;
   if(Array.isArray(t)){if(!t.includes(v))fail();}
   else if(t==='integer'){if(!Number.isInteger(v)||v<1||v>20)fail();}
   else if(t==='number'){if(!Number.isFinite(v)||v<0||v>100000)fail();}
   else if(t==='array'){if(!Array.isArray(v)||v.length>10||v.some(x=>typeof x!=='string'||x.length>60))fail();}
   else if(typeof v!=='string'||!v.trim()||v.length>80)fail();
 }
 if(p.date_change!==null){
   const d=p.date_change;if(!plain(d)||Object.keys(d).some(k=>!['check_in','check_out','nights'].includes(k))||!['check_in','check_out','nights'].every(k=>Object.hasOwn(d,k)))fail();
   if(d.nights!==null&&(!Number.isInteger(d.nights)||d.nights<1||d.nights>30))fail();
   for(const k of ['check_in','check_out']){
     const v=d[k];if(v===null)continue;if(!plain(v))fail();
     if(v.type==='absolute'){if(Object.keys(v).sort().join(',')!=='date,type'||typeof v.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.date))fail();}
     else if(v.type==='relative_day'){if(Object.keys(v).sort().join(',')!=='offset_days,type'||!Number.isInteger(v.offset_days)||v.offset_days<0||v.offset_days>365)fail();}
     else if(v.type==='weekday'){if(Object.keys(v).sort().join(',')!=='type,week,weekday'||!Number.isInteger(v.weekday)||v.weekday<1||v.weekday>7||!['this','next','upcoming'].includes(v.week))fail();}
     else fail();
   }
 }
 if(p.benefit_topic!==null&&!TOPICS.includes(p.benefit_topic))fail();
 if(typeof p.query!=='string'||p.query.length>300||p.selection_index!==null&&(!Number.isInteger(p.selection_index)||p.selection_index<1||p.selection_index>30))fail();
 const eventTypes=['member_registered','consent_changed','preference_declared','stay_booked','booking_cancelled','stay_completed','service_issue_opened','service_issue_resolved','hotel_viewed','benefit_question','stay_feedback','marketing_feedback'];
 if(p.event_type!==null&&!eventTypes.includes(p.event_type))fail();
 if(typeof p.use_profile_budget!=='boolean'||typeof p.needs_clarification!=='boolean'||p.clarifying_question!==null&&(typeof p.clarifying_question!=='string'||p.clarifying_question.length>200))fail();
 if(p.needs_clarification&&!p.clarifying_question)fail();
 if(p.patch.budget_min!=null&&p.patch.budget_max!=null&&p.patch.budget_min>p.patch.budget_max)fail();
 return p;
}
function configuration(){
 let local={};if(fs.existsSync(CONFIG)){try{local=JSON.parse(fs.readFileSync(CONFIG,'utf8'));}catch{throw new ModelError('invalid_local_configuration');}}
 return {apiKey:process.env.DEEPSEEK_API_KEY||local.api_key||'',model:process.env.DEEPSEEK_MODEL||local.model||'deepseek-flash',source:process.env.DEEPSEEK_API_KEY?'environment':local.api_key?'private_file':'missing'};
}
class DeepSeekClient{
 #fetch;#config;#timeout;#live;#signature='';
 constructor({fetchImpl=globalThis.fetch,configProvider=configuration,timeoutMs=25000}={}){this.#fetch=fetchImpl;this.#config=configProvider;this.#timeout=timeoutMs;this.#live=fetchImpl===globalThis.fetch&&process.env.NODE_ENV!=='test';this.state={connected:false,last_verified_at:null,last_error:null,semantic_status:'not_run',generation_status:'not_run',request_count:0};}
 #load(){const c=this.#config();const signature=crypto.createHash('sha256').update(String(c.apiKey)+'|'+c.model).digest('hex');if(signature!==this.#signature){this.#signature=signature;this.state.connected=false;this.state.last_verified_at=null;this.state.last_error=null;}return c;}
 publicStatus(){let c;try{c=this.#load();}catch{return {provider:'deepseek',configured:false,connected:false,error:'invalid_local_configuration'};}
  return {provider:'deepseek',model:c.model,configuration_source:c.source||'injected',configured:!!c.apiKey,...this.state,connected:this.state.connected&&this.#live,transport:this.#live?'deepseek_https':'test_double',endpoint:'https://api.deepseek.com',mode:'semantic_json_and_grounded_extracts'};}
 async json(messages,{stage='semantic',maxTokens=1500}={}){
  const c=this.#load();if(!c.apiKey)throw new ModelError('missing_api_key','unavailable');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),this.#timeout);
  const started=Date.now();this.state.request_count++;
  try{
   const response=await this.#fetch('https://api.deepseek.com/chat/completions',{method:'POST',redirect:'error',signal:controller.signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.apiKey},
    body:JSON.stringify({model:c.model,messages:messages.map(m=>({role:m.role,content:clean(m.content)})),thinking:{type:'disabled'},response_format:{type:'json_object'},max_tokens:maxTokens,stream:false})});
   if(!response.ok)throw new ModelError(({401:'authentication_failed',402:'insufficient_balance',429:'rate_limited'}[response.status]||'provider_http_'+response.status),response.status===401?'unauthorized':response.status===402?'missing_data':'unavailable');
   const body=await response.json();const choice=body.choices?.[0];
   if(!choice||typeof choice.message?.content!=='string')throw new ModelError('invalid_provider_response');
   this.state.connected=true;this.state.last_verified_at=new Date().toISOString();
   if(choice.finish_reason!=='stop')throw new ModelError('incomplete_model_response');
   if(!choice.message.content.trim())throw new ModelError('empty_model_response');
   let parsed;try{parsed=JSON.parse(choice.message.content);}catch{throw new ModelError('invalid_model_json');}
   this.state.last_error=null;
   return {data:parsed,metadata:{provider:'deepseek',transport:this.#live?'deepseek_https':'test_double',model:body.model||c.model,request_id:body.id||null,usage:body.usage||null,latency_ms:Date.now()-started,stage}};
  }catch(error){
   const e=error instanceof ModelError?error:new ModelError(controller.signal.aborted?'model_timeout':'network_unavailable',controller.signal.aborted?'timeout':'unavailable');
   if(['model_timeout','network_unavailable','authentication_failed','insufficient_balance','rate_limited'].includes(e.code)||e.code.startsWith('provider_http_'))this.state.connected=false;
   this.state.last_error=e.code;throw e;
  }finally{clearTimeout(timer);}
 }
 async parseSemantic(input){
  try{const messages=[{role:'system',content:fs.readFileSync(path.join(__dirname,'semantic-prompt.md'),'utf8')},{role:'user',content:JSON.stringify(input)}];
   for(let attempt=0;attempt<2;attempt++){
    try{const r=await this.json(messages,{stage:'semantic'});validatePlan(r.data);this.state.semantic_status='ok';r.metadata.schema_attempts=attempt+1;return r;}
    catch(e){if(attempt!==0||!['invalid_semantic_plan','invalid_model_json'].includes(e.code))throw e;
     messages.push({role:'user',content:'Your previous output failed JSON/schema validation. Return the complete required JSON object with every required key. Unknown values must be null, patch must be {} when no new conditions are given. Do not invent missing trip fields. Recognizing a hotel request does not require city, dates or budget. Do not execute any operation.'});}
   }}
  catch(e){this.state.semantic_status=e.code||'error';throw e;}
 }
 async groundedAnswer(question,evidence){
  try{
   const r=await this.json([{role:'system',content:fs.readFileSync(path.join(__dirname,'grounding-prompt.md'),'utf8')},{role:'user',content:JSON.stringify({question,evidence:evidence.map(({source_id,quote})=>({source_id,quote}))})}],{stage:'grounding',maxTokens:1800});
   const d=r.data;
   if(!plain(d)||Object.keys(d).join(',')!=='answer'||!Array.isArray(d.answer)||d.answer.length<1||d.answer.length>4)throw new ModelError('invalid_grounded_answer');
   const seen=new Set();for(const a of d.answer){if(!plain(a)||Object.keys(a).sort().join(',')!=='quote,source_id'||seen.has(a.source_id)||!evidence.some(e=>e.source_id===a.source_id&&e.quote===a.quote))throw new ModelError('unsupported_grounded_claim');seen.add(a.source_id);}
   this.state.generation_status='ok';return r;
  }catch(e){this.state.generation_status=e.code||'error';throw e;}
 }
 async verify(){
  const r=await this.json([{role:'system',content:'Return only valid json: {"ok":true}. This is a connection test, no user records.'},{role:'user',content:'Return json {"ok":true}.'}],{stage:'healthcheck',maxTokens:128});
  if(r.data?.ok!==true)throw new ModelError('healthcheck_content_mismatch');return {status:'ok',...r.metadata,verified_at:this.state.last_verified_at};
 }
}
module.exports={DeepSeekClient,ModelError,validatePlan,configuration,clean,INTENTS,TOPICS,FIELDS};
