'use strict';
const {DeepSeekClient}=require('../backend/deepseek.cjs');
const plan=(intent,extra={})=>({intent,patch:{},date_change:null,benefit_topic:null,query:'',event_type:null,selection_index:null,use_profile_budget:false,needs_clarification:false,clarifying_question:null,...extra});
const envelope=(data,extra={})=>({id:'mock-response-not-a-live-api',model:'deepseek-flash-test-double',choices:[{finish_reason:'stop',message:{content:JSON.stringify(data)}}],usage:{prompt_tokens:10,completion_tokens:10,total_tokens:20},...extra});
function clientFor(plans=[],options={}){
 const requests=[];const queue=plans.slice();
 const client=new DeepSeekClient({configProvider:()=>({apiKey:'sk-TEST_ONLY_NOT_A_REAL_SECRET',model:'deepseek-flash'}),fetchImpl:async(url,init)=>{
   const body=JSON.parse(init.body);requests.push({url,body});const input=JSON.parse(body.messages[1].content);
   if(input.evidence){const answer=input.evidence.slice(0,2).map(e=>({source_id:e.source_id,quote:e.quote}));return new Response(JSON.stringify(envelope({answer})),{status:200});}
   const p=queue.shift();if(!p)throw Error('test fixture plan missing');
   return new Response(JSON.stringify(envelope(p)),{status:200});
 },...options});return {client,requests};
}
module.exports={plan,envelope,clientFor};
