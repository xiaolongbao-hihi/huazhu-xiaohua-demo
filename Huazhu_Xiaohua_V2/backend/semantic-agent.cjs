'use strict';
const I=require('../src/i18n.js');
const B=require('../src/booking.js'),{ModelError,clean}=require('./deepseek.cjs');
const {installUpgradeTool}=require('./upgrade-progress.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
const CONTEXT_KEYS=['active_intent','city','district_or_landmark','check_in','check_out','stay_nights','rooms','guests','budget_min','budget_max','budget_unit','travel_purpose','membership_tier','preferences','booking_channel','pending_question'];
const TOPIC_QUERY={breakfast:'早餐',checkout:'退房时间',points:'积分倍数',points_posting:'积分到账',points_eligibility:'获得积分条件',upgrade:'升级',retain:'保级',discount:'折扣',join:'加入会员',extra:'其他权益',overview:'会员权益',points_redemption:'积分能换什么',points_expiry:'积分有效期'};
const ASK={city:'这次想去哪个城市？',district_or_landmark:'希望住在哪个区域或地标附近？',check_in:'哪天入住、住几晚？',check_out:'哪天离店，或者一共住几晚？',budget_max:'这次住宿预算是多少？请说明每间每晚或总预算。',budget_unit:'这个预算是每间每晚，还是整个行程的总预算？',membership_tier:'你的会员等级是星、银、金还是铂金？',rooms:'需要几间客房？',guests:'共有几位成人入住？'};
const ERRORS={invalid_calendar_date:'这个日期不存在，请重新提供入住日期。',past_stay_date:'入住日期已过去，请提供新的日期。',invalid_stay_dates:'离店日期需要晚于入住日期，请确认入住日期和晚数。',inconsistent_dates_and_nights:'日期和晚数不一致，请确认你希望住几晚。',stale_hotel_reference:'当前没有对应的酒店结果，请先查询酒店后再选择。',context_validation_failed:'条件更新未通过校验，原有条件已保留，请重新说明需要修改的内容。',missing_api_key:'DeepSeek尚未配置。请在本机运行 Configure_DeepSeek.command；本轮没有启用语义识别或执行查询。',authentication_failed:'DeepSeek密钥验证失败，请重新配置密钥。',insufficient_balance:'DeepSeek账户余额不足，本轮未继续查询。',rate_limited:'DeepSeek当前请求受限，请稍后重试。',model_timeout:'DeepSeek响应超时，本轮未猜测或覆盖你的条件。',network_unavailable:'暂时无法连接DeepSeek，请检查网络后重试。',invalid_semantic_plan:'模型的意图解析格式未通过校验，未修改条件。请换一种说法。',unsupported_grounded_claim:'模型引用未通过证据校验，以下保留工具原始结果。'};
function modelLog(agent,stage,status,data,meta={}){agent.logs.push({id:agent.logs.length+1,at:new Date().toISOString(),tool:'deepseek_'+stage,args:{context_version:agent.context.version},result:{status,data,provider:'deepseek',...meta},prompt_version:'deepseek-semantic-1.2.0',adapter:meta.transport||'deepseek_https'});}
function resolveDate(request,today){
 if(request===null)return null;
 if(request.type==='absolute'){if(!B.validISO(request.date))throw new ModelError('invalid_calendar_date');return request.date;}
 if(request.type==='relative_day')return B.shiftDate(today,request.offset_days);
 const dow=new Date(today+'T12:00:00Z').getUTCDay()||7;let delta=request.weekday-dow;
 if(request.week==='next')delta+=7;else if(request.week==='upcoming'&&delta<0)delta+=7;
 return B.shiftDate(today,delta);
}
function tripPatch(plan,c,today){
 const patch=copy(plan.patch);
 if(patch.city&&patch.city!==c.city&&!Object.hasOwn(patch,'district_or_landmark'))patch.district_or_landmark=null;
 if(patch.budget_max!=null&&!Object.hasOwn(patch,'budget_min'))patch.budget_min=0;
 const d=plan.date_change;
 if(d){
   if(d.check_in)patch.check_in=resolveDate(d.check_in,today);
   if(d.check_out)patch.check_out=resolveDate(d.check_out,today);
   if(d.nights!==null)patch.stay_nights=d.nights;
   const start=patch.check_in||c.check_in;
   const nights=d.nights??c.stay_nights??(c.check_in&&c.check_out?B.nights(c.check_in,c.check_out):null);
   if(start&&nights&&!d.check_out&&(d.check_in||d.nights!==null))patch.check_out=B.shiftDate(start,nights);
   if(d.check_out&&d.nights!==null&&start&&B.nights(start,patch.check_out)!==d.nights)throw new ModelError('inconsistent_dates_and_nights');
 }
 const next={...c,...patch};
 if(next.check_in&&next.check_in<today||next.check_out&&next.check_out<today)throw new ModelError('past_stay_date');
 if(next.check_in&&next.check_out){const e=B.validateDates(next.check_in,next.check_out,today);if(e)throw new ModelError('invalid_stay_dates');patch.stay_nights=B.nights(next.check_in,next.check_out);}
 return patch;
}
function ask(agent,field,text){agent.context.pending_question=field;return {kind:'ask',field,text:text||ASK[field]};}
function selection(agent,index){if(index===null)return null;const h=agent.context.last_results?.hotels[index-1];if(!h)throw new ModelError('stale_hotel_reference');const r=agent.selectHotel(h.hotel_id);if(r.status!=='ok')throw new ModelError('stale_hotel_reference');return r;}
function bindCatalogue(agent,r){
 if(['ok','no_match'].includes(r.status)&&!(/品牌|全季.*桔子|桔子.*全季/.test(r.data.query_text||''))){
   agent.context.selected_hotel_id=null;
   agent.context.last_results=r.data.hotels.length?{query:copy(r.data.query),catalogue:true,query_id:'semantic-catalogue-'+agent.logs.length,
    hotels:r.data.hotels.map(h=>({...h,title:h.display_name,price:null,price_type:'当前价未知',features:h.facilities||[]}))}:null;
 }
 return {kind:'catalogue',result:r,selectable:true};
}
function profileTier(agent){
 if(agent.context.membership_tier)return;
 const r=agent.call('get_member_profile');if(r.status==='ok'&&r.data.member.membership_tier)agent.call('update_session_context',{patch:{membership_tier:r.data.member.membership_tier},expected_version:agent.context.version});
}
function evidenceFor(agent,reply){
 const r=reply.result;if(!r||!['ok','conflict'].includes(r.status))return [];
 const evidence=[];const push=(id,quote,ref,proof)=>evidence.push({source_id:id,quote,source_file:ref?.source_file||ref?.source_url_or_file||null,source_locator:ref?.source_locator||null,proof});
 if(reply.kind==='benefits')for(const x of r.data.chunks)push(x.chunk_id,x.rule_text,x,{source_id:x.chunk_id,quote:x.rule_text,tier:agent.context.membership_tier,authoritative:false});
 if(reply.kind==='knowledge')for(const x of r.data.records){
   // Existing research quotes are checked against the exact stored record here.
   const original=agent.data.client_knowledge.records.find(y=>y.chunk_id===x.chunk_id);
   if(original?.source_quote===x.source_quote)push(x.chunk_id,x.source_quote,x,null);
 }
 if(reply.kind==='catalogue'||reply.kind==='hotels'&&r.data.catalogue){
   const db=agent.data.member2_catalogue;
   const brandOnly=/品牌|全季.*桔子|桔子.*全季/.test(r.data.query_text||'');
   if(brandOnly)for(const b of r.data.brands){const original=db.brands.find(x=>x.brand_id===b.brand_id);if(original)push('brand:'+b.brand_id,(b.brand_name_zh||b.brand_name)+'：'+b.segment+'；'+b.positioning+'（团队解读，原件待核验）',b.source_refs[0],{domain:'connected_catalogue',source_id:'brand:'+b.brand_id,quote:JSON.stringify(original)});}
   else for(const h of r.data.hotels){const original=db.hotels.find(x=>x.hotel_id===h.hotel_id);if(original)push('hotel:'+h.hotel_id,(h.display_name||h.title)+'：资料记载'+((h.facilities||h.features||[]).join('、')||'设施未收录')+'。当前价格、房态和预算匹配无法确认。',h.source_refs?.[0],{domain:'connected_catalogue',source_id:'hotel:'+h.hotel_id,quote:JSON.stringify(original)});}
 }
 if(reply.kind==='member_profile'){
   const d=r.data,f=d.facts,b=d.declared_preferences.budget_range;
   const quote=d.member.display_name+'（模拟）：明确预算'+(b?b.min+'–'+b.max+'元/间晚':'未知')+'；已完成入住'+f.completed_stay_count+'次；距固定快照最后退房'+(f.days_since_last_completed_stay??'未知')+'天。';
   push('member:'+agent.memberId,quote,r.source_refs[0],{domain:'connected_profile',source_id:'member:'+agent.memberId,quote:JSON.stringify(d)});
 }
 if(reply.kind==='interactions')for(const e of r.data.events.slice(0,6))push(e.event_id,e.event_date+' '+e.event_type+'（模拟）'+(e.feedback?'：'+e.feedback.text:e.simulated_consumption?'：整次入住消费'+e.simulated_consumption.amount+'元':'；不是新的已完成消费。'),{source_file:e.source_ref.source_file,source_locator:e.source_ref.json_pointer},{domain:'connected_event',source_id:e.event_id,quote:JSON.stringify(e)});
 return evidence.slice(0,8);
}
async function dispatch(agent,plan,message,version){
 const c=agent.context;
 if(c.version!==version)throw new ModelError('session_version_conflict','conflict');
 if((plan.needs_clarification && !['hotel_recommendation','update_trip'].includes(plan.intent))||plan.intent==='clarify')return {kind:'text',text:plan.clarifying_question||'你希望我帮你处理哪方面的问题？'};
 if(plan.needs_clarification && ['hotel_recommendation','update_trip'].includes(plan.intent) && (Object.keys(plan.patch).length||plan.date_change))return {kind:'text',text:plan.clarifying_question||'请确认你希望修改的出行条件。'};
 const trip=['hotel_recommendation','update_trip'].includes(plan.intent);
 const benefit=plan.intent==='benefit_question';
 if(trip||benefit||plan.intent==='handover'){
   const allowed=trip?Object.keys(plan.patch):['membership_tier','booking_channel'];
   if(Object.keys(plan.patch).some(k=>!allowed.includes(k)))throw new ModelError('unexpected_state_update');
   const patch=trip?tripPatch(plan,c,agent.clock()):copy(plan.patch);
   if(plan.use_profile_budget){
     if(!trip)throw new ModelError('unexpected_profile_budget');
     const p=agent.call('get_member_profile');const b=p.status==='ok'&&p.data.permissions.may_personalize?p.data.usable_personalization?.budget_range:null;
     if(!b)return {kind:'text',text:'没有已授权且明确的画像预算，请直接提供本次预算。'};
     Object.assign(patch,{budget_min:b.min,budget_max:b.max,budget_unit:b.unit});
   }
   if(Object.keys(patch).length){const updated=agent.call('update_session_context',{patch,expected_version:version});if(updated.status!=='ok')throw new ModelError('context_validation_failed',updated.status);}
 }else if(plan.intent!=='catalogue_question'&&(Object.keys(plan.patch).length||plan.date_change))throw new ModelError('unexpected_state_update');
 const chosen=selection(agent,plan.selection_index);
 switch(plan.intent){
 case 'membership_progress':return {kind:'upgrade_progress',result:agent.call('calculate_upgrade_progress',{target_tier:plan.target_membership_tier||null})};
 case 'member_profile':return {kind:'member_profile',result:agent.call('get_member_profile')};
 case 'member_interactions':return {kind:'interactions',result:agent.call('get_member_interactions',{event_type:plan.event_type,limit:15})};
 case 'travel_advice':{
   const r=agent.call('get_personalized_care',{surface:'requested'});if(r.status!=='ok')return {kind:'data_unavailable',result:r};
   agent.travelAdviceActive=true;agent.travelAdviceStarted=true;c.active_intent='travel_advice';
   return {kind:'travel_advice',result:r,text:c.city?'这次仍去'+c.city+'吗？可以直接修改目的地和日期。':'这次想去哪个城市？如果暂不出行，也可以告诉我。'};
 }
 case 'decline_travel':agent.careDismissed=true;agent.travelAdviceActive=false;c.active_intent=null;return {kind:'text',text:'好的，本次先不安排出行，也不再主动显示关怀卡。有需要时可以继续问我。',care_dismissed:true};
 case 'handover':return agent.handover(chosen?'用户询问'+chosen.data.hotel.title+'：'+message:message,c.conclusions);
 case 'catalogue_question':{
   const constraints=Object.fromEntries(Object.entries(plan.patch).filter(([k])=>['city','district_or_landmark','budget_min','budget_max','preferences'].includes(k)));
   const r=agent.call('search_member2_catalogue',{query:plan.query||message,constraints});return bindCatalogue(agent,r);
 }
 case 'benefit_question':{
   c.active_intent='benefits';const topic=plan.benefit_topic||agent.semanticBenefitTopic||'other';agent.semanticBenefitTopic=topic;
   const query=TOPIC_QUERY[topic]||plan.query||message;c.pending_question=query;
   if(['points_redemption','points_expiry'].includes(topic)){
     const r=agent.call('retrieve_client_knowledge',{query});if(r.status!=='ok')return agent.handover(message,c.conclusions);
     c.conclusions=r.data.records.map(x=>({...x,rule_text:x.source_quote}));return {kind:'knowledge',result:r};
   }
   profileTier(agent);if(!c.membership_tier)return ask(agent,'membership_tier');
   const r=agent.call('retrieve_benefit_rules',{query,tier:c.membership_tier,booking_conditions:{channel:c.booking_channel,hotel:c.selected_hotel_id}});
   if(!['ok','conflict'].includes(r.status))return agent.handover(message,c.conclusions);
   const check=agent.call('validate_response_evidence',{claims:r.data.chunks.map(x=>({source_id:x.chunk_id,quote:x.rule_text,tier:c.membership_tier,authoritative:false})),source_ids:r.source_ids});
   if(check.status!=='ok')return agent.handover('权益证据校验失败：'+message);
   c.conclusions=r.data.chunks;c.source_ids=r.source_ids;return {kind:'benefits',result:r};
 }
 case 'hotel_recommendation':case 'update_trip':{
   c.active_intent='hotels';if(chosen&&Object.keys(plan.patch).length===0&&!plan.date_change)return {kind:'selection',result:chosen};
   const fields=['city','check_in','check_out','district_or_landmark','budget_max'];
   if(c.budget_max!==null&&!c.budget_unit)fields.push('budget_unit');
   if(agent.mode==='historical_observation')fields.push('membership_tier','rooms','guests');
   if(c.budget_unit==='total')fields.push('rooms','guests');
   c.missing_fields=[...new Set(fields)].filter(k=>c[k]===null||c[k]==='');
   if(c.missing_fields.length)return ask(agent,c.missing_fields[0]);
   agent.travelAdviceActive=false;return {kind:'hotels',result:agent.call('search_hotels',{validated_constraints:copy(c)})};
 }
 case 'chitchat':return {kind:'text',text:'你好，我是小华。可以帮你找酒店、查看有来源的会员权益，或聊聊出行建议。'};
 default:return {kind:'text',text:'本版只提供酒店资料、会员权益和模拟出行建议，不能更改会员身份、读取密钥或执行真实交易。'};
 }
}
function explicitUpgradePlan(message){
 message=I.canonical(message);
 const next=/我距离下一等级还差多少晚/.test(message);
 if(next)return {intent:'membership_progress',patch:{},date_change:null,benefit_topic:null,query:'',event_type:null,selection_index:null,use_profile_budget:false,needs_clarification:false,clarifying_question:null,target_membership_tier:null};
 const text=message.replace(/[，。？！?！\s]/g,'');
 const m=text.match(/^(?:请问|小华)?我(?:现在|目前)?(?:距离|距)(铂金|白金|金|银|星)(?:会员|卡)?(?:还)?(?:需要|需|差)?(?:居住|入住|住)?(?:多少|几)(?:个)?(?:晚上|晚|房晚|间夜)(?:才能升级|才能升|才能到)?$/)
   ||text.match(/^(?:请问|小华)?我(?:现在|目前)?(?:升到|升至|升级到|升级成|成为)(铂金|白金|金|银|星)(?:会员|卡)?(?:还)?(?:需要|需|差)?(?:居住|入住|住)?(?:多少|几)(?:个)?(?:晚上|晚|房晚|间夜)$/);
 if(!m)return null;
 const tier=({'铂金':'铂金会员','白金':'铂金会员','金':'金会员','银':'银会员','星':'星会员'})[m[1]];
 return {intent:'membership_progress',patch:{},date_change:null,benefit_topic:null,query:'',event_type:null,selection_index:null,use_profile_budget:false,needs_clarification:false,clarifying_question:null,target_membership_tier:tier};
}
async function processTurn(agent,rawText,client,options={}){
 installUpgradeTool(agent);
 const message=clean(rawText),c=agent.context;
 const runtime=agent.call('get_runtime_capabilities'),context=agent.call('get_session_context');
 if(runtime.status!=='ok'||context.status!=='ok')return {kind:'error',text:'运行状态或会话读取失败，未继续查询。'};
 const version=c.version;
 const input={locale:I.validLocale(options.locale)?options.locale:'zh-CN',today:agent.clock(),timezone:'Asia/Shanghai',message,context:Object.fromEntries(CONTEXT_KEYS.map(k=>[k,c[k]??null])),
   travel_advice_active:!!agent.travelAdviceActive,benefit_topic:agent.semanticBenefitTopic||null,recent_turns:(agent.semanticHistory||[]).slice(-8),
   last_results:(c.last_results?.hotels||[]).map((h,i)=>({index:i+1,title:h.title,city:h.city}))};
 const entries={'帮我找合适的酒店':'hotel_recommendation','问问我的会员权益':'benefit_question','看看适合我的出行建议':'travel_advice'};
 const allowed=Object.keys(I.entryText);
 const intentHint=allowed.includes(options.intent_hint)&&I.canonical(message).replace(/[。.!?]+$/,'')===I.entryText[options.intent_hint]?options.intent_hint:null;
 input.intent_hint=intentHint;
 let plan,reply,stage='semantic_parse';
 try{
   const routed=explicitUpgradePlan(message);
   if(routed){
     plan=routed;
     agent.logs.push({id:agent.logs.length+1,at:new Date().toISOString(),tool:'application_intent_route',args:{target_tier:plan.target_membership_tier},result:{status:'ok',data:{intent:plan.intent,reason:'explicit_self_upgrade_question'}},adapter:'application_rule',prompt_version:null});
   }else{
     const r=await client.parseSemantic(input);plan=r.data;
     if(intentHint){plan={...plan,intent:intentHint,needs_clarification:false,clarifying_question:null};}
     modelLog(agent,'semantic_parse','ok',copy(plan),r.metadata);
   }
   if(c.version!==version)throw new ModelError('session_version_conflict','conflict');
   c.user_statements.push(message.slice(0,500));
   stage='business_dispatch';
   reply=await dispatch(agent,plan,message,version);
   if(routed)reply.processing_mode='application_rule_and_calculation';
   if(['hotel_recommendation','update_trip'].includes(plan.intent)&&c.version!==version)reply.applied_updates=true;
 }catch(e){
   modelLog(agent,stage,e.status||'error',{error_code:e.code||'semantic_dispatch_error'},{transport:client.publicStatus().transport});
   agent.semanticHistory=agent.semanticHistory||[];
   agent.semanticHistory.push({role:'user',content:message},{role:'assistant',content:JSON.stringify({kind:'error',error_code:e.code||'error',stage})});
   agent.semanticHistory=agent.semanticHistory.slice(-12);
   return {kind:'error',error_stage:stage,text:ERRORS[e.code]||(e.status==='conflict'?'会话条件已改变，请重新发送这条消息。':'本轮处理未完成，请重试。错误代码：'+(e.code||'semantic_dispatch_error')),semantic_error:e.code||'error'};
 }
 const evidence=evidenceFor(agent,reply);
 if(evidence.length){
   const evidenceVersion=c.version;
   try{
     const generated=await client.groundedAnswer(message,evidence);
     if(c.version!==evidenceVersion)throw new ModelError('session_version_conflict','conflict');
     const selected=generated.data.answer.map(a=>evidence.find(e=>e.source_id===a.source_id));
     const proofs=selected.map(e=>e.proof).filter(Boolean);
     if(proofs.length){const checked=agent.call('validate_response_evidence',{claims:proofs,source_ids:proofs.map(p=>p.source_id)});if(checked.status!=='ok')throw new ModelError('unsupported_grounded_claim');}
     reply.grounded_answer=selected.map(({source_id,quote,source_file,source_locator})=>({source_id,quote,source_file,source_locator}));
     reply.model_generation={status:'ok',...generated.metadata};modelLog(agent,'grounded_answer','ok',{source_ids:selected.map(e=>e.source_id)},generated.metadata);
   }catch(e){
     if(e.status==='conflict'&&e.code==='session_version_conflict')return {kind:'error',text:'资料检索期间会话已改变，请重新询问。'};
     reply.model_generation={status:e.status||'error',error_code:e.code||'grounding_error'};
     modelLog(agent,'grounded_answer',e.status||'error',{error_code:e.code||'grounding_error'});
   }
 }
 reply.semantic_intent=plan.intent;
 agent.semanticHistory=agent.semanticHistory||[];
 agent.semanticHistory.push({role:'user',content:message},{role:'assistant',content:JSON.stringify({kind:reply.kind,field:reply.field||null,text:reply.text||null,intent:plan.intent})});
 agent.semanticHistory=agent.semanticHistory.slice(-12);
 return reply;
}
module.exports={explicitUpgradePlan,processTurn,dispatch,tripPatch,resolveDate,evidenceFor,ERRORS};
