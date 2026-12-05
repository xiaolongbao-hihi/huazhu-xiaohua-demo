'use strict';
// ONLY loaded explicitly by the test runner. Not used by Start_Xiaohua.command.
if(process.env.NODE_ENV!=='test')throw Error('DeepSeek test preload is forbidden outside test mode');
const {plan,envelope}=require('./deepseek-fixtures.cjs');const original=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
 if(url!=='https://api.deepseek.com/chat/completions')return original(url,init);
 const body=JSON.parse(init.body),input=JSON.parse(body.messages[1].content);let data;
 if(input.evidence)data={answer:input.evidence.slice(0,2).map(e=>({source_id:e.source_id,quote:e.quote}))};
 else{
   const t=input.message;
   if(t==='我的预算改成每晚300元以内')data=plan('update_trip',{patch:{budget_min:0,budget_max:300,budget_unit:'per_room_night'}});
   else if(t==='这次不去上海，改去杭州')data=plan('update_trip',{patch:{city:'杭州'}});
   else if(t==='目前没有出行安排')data=plan('decline_travel');
   else if(t==='按我以前的住宿习惯，给我一点这次出行的建议')data=plan('travel_advice');
   else if(t==='我想查自己的画像')data=plan('member_profile');
   else data=plan('chitchat');
 }
 return new Response(JSON.stringify(envelope(data)),{status:200});
};
