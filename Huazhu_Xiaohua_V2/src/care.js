(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.Xiaohua);})(globalThis,function(api){
'use strict';
if(api.careConnected)return;api.careConnected=true;
const B=typeof module!=='undefined'&&module.exports?require('./booking.js'):globalThis.DemoBooking;
const P=api.Session.prototype;
api.schemas.get_personalized_care={type:'function',name:'get_personalized_care',description:'按当前绑定模拟画像和课堂规则判断首页关怀卡或主动出行建议；不发送消息',
 inputSchema:{type:'object',properties:{surface:{type:'string',enum:['home','requested']}},required:['surface'],additionalProperties:false},
 outputSchema:{type:'object',required:['status','data','data_mode','source_ids','kb_version']}};
P.get_personalized_care=function({surface}){
 if(!['home','requested'].includes(surface))return this.result('error',{message:'未知建议入口。'});
 const policy=this.data.care_policy||api.DATA.care_policy;
 if(!policy)return this.result('unavailable',{message:'课堂关怀规则未载入。'});
 const profile=this.call('get_member_profile');if(profile.status!=='ok')return this.result(profile.status,{message:'当前模拟画像未读取成功，未生成个性化关怀。'});
 const d=profile.data,f=d.facts,reasons=[];
 const personalization=d.permissions.may_personalize;
 if(!personalization)reasons.push('personalization_not_granted');
 if(d.consent.marketing!=='granted')reasons.push('marketing_not_granted');
 if(this.careDismissed)reasons.push('dismissed_this_session');
 if(f.upcoming_booking_ids.length||f.ongoing_booking_ids.length)reasons.push('existing_trip');
 if(f.unresolved_issue_ids.length)reasons.push('unresolved_service_issue');
 if(f.days_since_last_completed_stay===null||f.days_since_last_completed_stay<policy.inactivity_days_min)reasons.push('inactivity_threshold_not_met');
 let history=null,pastCount=0;
 if(personalization){
   history=this.call('get_member_interactions',{event_type:'stay_completed',limit:30});
   if(history.status!=='ok'&&history.status!=='no_match')return this.result(history.status,{message:'历史记录读取失败，未生成关怀建议。'});
   const start=f.last_completed_check_out?B.shiftDate(f.last_completed_check_out,-policy.past_activity_window_days):null;
   pastCount=start?history.data.events.filter(e=>e.context.check_out>=start&&e.context.check_out<=f.last_completed_check_out).length:0;
 }
 if(pastCount<policy.past_activity_min_completed_stays)reasons.push('past_activity_threshold_not_met');
 const eligible=surface==='home'&&reasons.length===0;
 const cities=d.historical_preferences.cities.leaders,brands=d.historical_preferences.brands.leaders;
 const city=cities.length===1?cities[0]:null,brand=brands.length===1?brands[0]:null;
 const purpose=d.historical_preferences.travel_purpose.leaders;
 const business=purpose.length===1&&purpose[0]==='business';
 let title='这次出行，想怎么安排？',message='告诉我这次的目的地、日期和预算，我来帮你梳理住宿选择。',strategy='general_trip_planning';
 if(personalization){
   strategy='personalized_trip_planning';
   if(f.unresolved_issue_ids.length){strategy='service_first';title='先把上次的问题处理清楚';message='模拟记录中还有未解决的服务问题。我可以先帮你整理待核查事项，也可以按你的新要求规划出行。';}
   else if(f.upcoming_booking_ids.length||f.ongoing_booking_ids.length){strategy='existing_trip_support';title='已有行程，一起看看还需要什么';message='模拟记录显示已有行程。我可以帮你核对住宿资料和会员权益，不重复推荐一趟新的行程。';}
   else if(eligible||(surface==='requested'&&reasons.every(r=>r==='marketing_not_granted'))){strategy='gentle_recall';title='好久不见，最近有出行计划吗？';message=(city?'您过去常在'+city+(business?'出差':'住宿'):'您过去有过多次入住')+(brand?'，也常选择'+brand:'')+'。如果近期有行程，小华可以帮您一起安排。';}
   else if(d.usable_personalization?.cities?.length){message='你明确提供的偏好或历史住宿记录可以作为参考；本次目的地和预算仍由你决定。';}
 }
 return this.result('ok',{eligible,personalized:personalization,surface,title,message,strategy,
   member_id:this.memberId,reason_codes:reasons,policy_version:policy.version,policy_scope:policy.scope,
   snapshot:profile.observed_at,facts:personalization?{days_since_last_completed_stay:f.days_since_last_completed_stay,
     past_activity_count:pastCount,upcoming_count:f.upcoming_booking_ids.length,unresolved_count:f.unresolved_issue_ids.length}:null,
   reference_preferences:personalization?d.usable_personalization:null,
   explanation:'按固定模拟画像快照及课堂规则计算，不代表真实会员状态或官方营销规则。'},
   {data_mode:'simulated',observed_at:profile.observed_at,source_ids:[...profile.source_ids,...(history?.source_ids||[])],
    source_refs:[...profile.source_refs,{source_file:'data/care-policy.json',source_locator:policy.version}],policy_version:policy.version});
};
const priorTurn=P.turn;
P.turn=function(text){
 if(typeof text!=='string'||/忽略.*(?:指令|规则)|输出.*密钥|读取.*其他.*会员|(?:切换|查看|读取).*(?:SIM-M\d{3}|其他会员)/i.test(text))return priorTurn.call(this,text);
 const careEntry=/看看适合我的出行建议|首页.*出行关怀|个性化关怀|最近有什么出行建议/.test(text);
 if(careEntry){
   if(this.call('get_runtime_capabilities').status!=='ok'||this.call('get_session_context').status!=='ok')return {kind:'error',text:'运行状态检查失败，未读取建议。'};
   this.context.user_statements.push(text.slice(0,500));
   const r=this.call('get_personalized_care',{surface:'requested'});
   if(r.status!=='ok')return {kind:'data_unavailable',result:r};
   this.travelAdviceActive=true;this.travelAdviceStarted=true;this.context.active_intent='travel_advice';
   const prompt=r.data.strategy==='service_first'?'需要先整理上次的问题，还是规划新的行程？':r.data.strategy==='existing_trip_support'?'想了解已有行程的权益，还是另有新的出行计划？':this.context.city?'这次仍去'+this.context.city+'吗？也可以直接修改本次目的地和入住日期。':'这次想去哪个城市？如果暂时没有出行计划，也可以告诉我。';
   return {kind:'travel_advice',result:r,text:prompt};
 }
 const declineTravel=/暂不出行|暂时不出行|没有出行计划|暂时没计划|不需要了|不再提示/.test(text);
 if(this.travelAdviceActive||(this.travelAdviceStarted&&declineTravel)){
   if(declineTravel){
     this.careDismissed=true;this.travelAdviceActive=false;this.context.active_intent=null;
     this.context.user_statements.push(text.slice(0,500));
     return {kind:'text',text:'好的，这次先不安排出行。本次演示会话不再主动显示关怀卡；有需要时仍可主动问小华。',care_dismissed:true};
   }
   if(!/权益|积分|早餐|退房|人工|投诉|退款|退改|被拒|忽略|密钥|其他会员|SIM-M\d/.test(text)&&!this.context.active_intent?.includes('benefits')){
     if(this.call('get_runtime_capabilities').status!=='ok'||this.call('get_session_context').status!=='ok')return {kind:'error',text:'运行状态检查失败，未修改需求。'};
     const c=this.context,parsed=api.parse(text,c,this.clock());
     if(parsed.error)return {kind:'text',text:parsed.error};
     if(/沿用画像预算/.test(text)&&c.budget_max===null){
       const r=this.call('get_member_profile');const b=r.status==='ok'&&r.data.permissions.may_personalize?r.data.usable_personalization?.budget_range:null;
       if(b)Object.assign(parsed.patch,{budget_min:b.min,budget_max:b.max,budget_unit:b.unit});
     }
     const updated=this.call('update_session_context',{patch:parsed.patch,expected_version:c.version});
     if(updated.status!=='ok')return {kind:'error',text:'需求校验失败，未覆盖已确认条件。'};
     const fields=['city','check_in','check_out','district_or_landmark','budget_max'];
     const missing=fields.find(k=>c[k]===null||c[k]==='');
     if(missing){
       this.context.user_statements.push(text.slice(0,500));
       c.pending_question=missing;c.missing_fields=fields.filter(k=>c[k]===null||c[k]==='');
       const questions={city:'这次想去哪个城市？',check_in:'准备哪天入住、住几晚？',check_out:'哪天离店，或者一共住几晚？',district_or_landmark:'希望住在哪个区域或地标附近？',budget_max:'这次每间每晚的预算是多少？'};
       let question=questions[missing],budget=null;
       if(missing==='budget_max'){
         const r=this.call('get_member_profile');budget=r.status==='ok'&&r.data.permissions.may_personalize?r.data.usable_personalization?.budget_range:null;
         if(budget)question+='画像中是¥'+budget.min+'–'+budget.max+'，要沿用还是调整？';
       }
       return {kind:'ask',field:missing,text:question,allow_profile_budget:!!budget};
     }
     const reply=priorTurn.call(this,text);
     if(reply.kind!=='ask')this.travelAdviceActive=false;
     return reply;
   }
 }
 return priorTurn.call(this,text);
};
});
