(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.Xiaohua);})(globalThis,function(api){
'use strict';
if(api.connectedData)return;api.connectedData=true;
const {Session,schemas,parse}=api,copy=x=>JSON.parse(JSON.stringify(x));
const adapter=typeof module!=='undefined'&&module.exports?require('./member-context.js'):globalThis.XiaohuaMemberContext;
function schema(name,properties){schemas[name]={type:'function',name,description:{get_member_profile:'读取应用绑定的当前模拟会员画像，不接受会员ID',get_member_interactions:'读取当前绑定会员的模拟互动，不重复累计原台账',search_member2_catalogue:'检索成员2品牌酒店目录；价格仅作历史观察'}[name],inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},outputSchema:{type:'object',required:['status','data','data_mode','source_ids','kb_version']}};}
schema('get_member_profile',{});
schema('get_member_interactions',{event_type:{type:['string','null']},limit:{type:'integer'}});
schema('search_member2_catalogue',{query:{type:'string'},constraints:{type:'object'}});
const P=Session.prototype;
const baseValidator=P.validate_response_evidence;
P.validate_response_evidence=function(args){
 if(!args.claims.some(c=>c.domain?.startsWith('connected_')))return baseValidator.call(this,args);
 const rejected=[];
 for(const c of args.claims){
   let expected=null;
   if(c.domain==='connected_profile'&&c.source_id==='member:'+this.memberId){const p=this.get_member_profile();if(p.status==='ok')expected=p.data;}
   if(c.domain==='connected_event')expected=this.data.interaction_events?.events.find(e=>e.event_id===c.source_id&&e.member_id===this.memberId);
   if(c.domain==='connected_catalogue'){
     const db=this.data.member2_catalogue;
     expected=[...(db?.hotels||[]),...(db?.brands||[]),...(db?.price_observations||[])].find(r=>(r.hotel_id&&c.source_id==='hotel:'+r.hotel_id&&!r.price_id)||(r.brand_id&&c.source_id==='brand:'+r.brand_id&&!r.hotel_id)||(r.price_id&&c.source_id==='price:'+r.price_id));
   }
   if(!expected||!args.source_ids.includes(c.source_id)||JSON.stringify(expected)!==c.quote||c.authoritative)rejected.push(c.source_id);
 }
 return this.result(rejected.length?'conflict':'ok',{supported:!rejected.length,rejected,scope:'exact_bound_record_and_snapshot_check_not_official_verification'},{source_ids:args.source_ids});
};
const baseCall=P.call;
P.call=function(name,args={}){
 let r=baseCall.call(this,name,args);
 if(this.logs.length)this.logs[this.logs.length-1].data_adapter_version='connected-1.0.0';
 if(['get_member_profile','get_member_interactions','search_member2_catalogue'].includes(name)&&['ok','no_match'].includes(r.status)){
   const claims=name==='get_member_profile'?[{domain:'connected_profile',source_id:'member:'+this.memberId,quote:JSON.stringify(r.data)}]:name==='get_member_interactions'?r.data.events.map(e=>({domain:'connected_event',source_id:e.event_id,quote:JSON.stringify(e)})):
     [...r.data.hotels.map(h=>({domain:'connected_catalogue',source_id:'hotel:'+h.hotel_id,quote:JSON.stringify(h)})),...r.data.brands.map(b=>({domain:'connected_catalogue',source_id:'brand:'+b.brand_id,quote:JSON.stringify(b)})),...r.data.price_observations.map(p=>({domain:'connected_catalogue',source_id:'price:'+p.price_id,quote:JSON.stringify(p)}))];
   const checked=this.call('validate_response_evidence',{claims,source_ids:claims.map(c=>c.source_id)});
   if(checked.status!=='ok')return this.result('conflict',{message:'接入数据证据校验失败，未输出记录。'});
   this.connectedEvidence=this.connectedEvidence||{};this.connectedEvidence[name]=copy(r);
 }
 return r;
};
P.get_member_profile=function(){
 if(!this.memberId)return this.result('unauthorized',{message:'请先在演示身份选择器中选择模拟会员。'},{data_mode:'simulated'});
 if(!this.data.members||!this.data.member_events)return this.result('unavailable',{message:'会员数据未载入。'},{data_mode:'simulated'});
 const r=adapter.createMemberContext(this.memberId,this.data).read();
 if(r.status!=='ok')return this.result(r.status,r.data,{data_mode:'simulated'});
 const {events,...profile}=r.data;
 return this.result('ok',copy(profile),{data_mode:'simulated',source_ids:r.source_ids,observed_at:r.observed_at,data_version:r.data_version,
   source_refs:[{source_file:'data/members.json',source_locator:'member_id='+this.memberId},{source_file:'data/member-events.json',source_locator:'member_id='+this.memberId}],snapshot:true});
};
P.get_member_interactions=function({event_type,limit}){
 if(!Number.isInteger(limit)||limit<1||limit>30)return this.result('error',{message:'limit需为1–30的整数。'});
 const allowed=['member_registered','consent_changed','preference_declared','stay_booked','booking_cancelled','stay_completed','service_issue_opened','service_issue_resolved','hotel_viewed','benefit_question','stay_feedback','marketing_feedback'];
 if(event_type!==null&&!allowed.includes(event_type))return this.result('error',{message:'未知事件类型。'});
 if(!this.memberId)return this.result('unauthorized',{message:'未绑定模拟会员。'},{data_mode:'simulated'});
 const ledger=this.data.interaction_events;if(!ledger)return this.result('unavailable',{message:'互动数据未载入。'},{data_mode:'simulated'});
 if(!this.data.members?.members.some(m=>m.member_id===this.memberId))return this.result('unauthorized');
 const all=ledger.events.filter(e=>e.member_id===this.memberId&&(!event_type||e.event_type===event_type)&&e.occurred_at<=ledger.meta.snapshot_at);
 const events=copy(all.slice().reverse().slice(0,limit));
 return this.result(events.length?'ok':'no_match',{events,total:all.length,returned:events.length,member_id:this.memberId,
    limitations:'固定快照下的合成互动；原台账已投影其中，不能再重复累加消费。'},
    {data_mode:'simulated',observed_at:ledger.meta.snapshot_at,data_version:ledger.meta.version,source_ids:events.map(e=>e.event_id)});
};
function catalogueReply(session,result,extra={}){
 const brandOnly=/品牌|全季.*桔子|桔子.*全季/.test(result.data?.query_text||'');
 if(['ok','no_match'].includes(result.status)&&!brandOnly){
   session.context.selected_hotel_id=null;
   session.context.last_results=result.data.hotels.length?{query:copy(result.data.query),query_id:'catalogue-'+session.logs.length,
     hotels:result.data.hotels.map(h=>({...h,title:h.display_name,price:null,features:h.facilities||[],price_type:'当前价未知'})),catalogue:true}:null;
 }
 return {kind:'catalogue',result,selectable:!brandOnly,...extra};
}
P.search_member2_catalogue=function({query,constraints:q}){
 const db=this.data.member2_catalogue;if(!db)return this.result('unavailable',{message:'成员2目录未载入。'},{data_mode:'historical_observation'});
 const allowed=['city','district_or_landmark','check_in','check_out','budget_min','budget_max','budget_unit','membership_tier','rooms','guests','preferences','travel_purpose','booking_channel'];
 if(Object.keys(q).some(k=>!allowed.includes(k)))return this.result('error',{message:'目录筛选包含不支持的字段。'});
 if(q.city!=null&&typeof q.city!=='string'||q.district_or_landmark!=null&&typeof q.district_or_landmark!=='string')return this.result('error',{message:'地点参数无效。'});
 for(const k of ['budget_min','budget_max'])if(q[k]!=null&&(!Number.isFinite(q[k])||q[k]<0))return this.result('error',{message:'预算参数无效。'});
 if(q.budget_min!=null&&q.budget_max!=null&&q.budget_min>q.budget_max)return this.result('error',{message:'预算上下限错误。'});
 const text=query.toLowerCase();
 const explicit=db.brands.filter(b=>[b.brand_name_zh,b.brand_name].filter(Boolean).some(n=>text.includes(n.toLowerCase())));
 if(/品牌/.test(query)&&!explicit.length&&!/品牌目录|酒店目录|资料目录|有哪些品牌|不同品牌|华住.*品牌|品牌(?:分层|定位|区别)/.test(query))return this.result('no_match',{message:'此品牌未收录。',hotels:[],brands:[],price_observations:[],conflicts:[],query:copy(q),query_text:query,budget_fit:'unconfirmed',current_quote_available:false},{data_mode:'historical_observation'});
 let brands=explicit.length?explicit:db.brands;
 let hotels=db.hotels.filter(h=>(!q.city||h.city===q.city)&&(!q.district_or_landmark||h.district===q.district_or_landmark||h.location_description?.includes(q.district_or_landmark))&&(!explicit.length||explicit.some(b=>b.brand_id===h.brand_id)));
 if(/华强北/.test(query))hotels=hotels.filter(h=>h.hotel_id==='hist-huaqiangbei');
 if(/华中公园|huazhong/i.test(query))hotels=hotels.filter(h=>h.hotel_id==='hist-huazhong');
 if(/平湖|禾花/.test(query))hotels=hotels.filter(h=>h.hotel_id==='m2-sample-ji-hehua');
 if(/上李朗|布吉/.test(query))hotels=hotels.filter(h=>h.hotel_id==='m2-sample-orange-shanglilang');
 // History may rank the filtered results; it never expands an explicit city or district.
 const fav=Array.isArray(q.preferences)?q.preferences:[];
 hotels.sort((a,b)=>Number(fav.some(f=>db.brands.find(x=>x.brand_id===b.brand_id)?.brand_name_zh===f))-Number(fav.some(f=>db.brands.find(x=>x.brand_id===a.brand_id)?.brand_name_zh===f)));
 const ids=new Set(hotels.map(h=>h.hotel_id));
 const prices=db.price_observations.filter(p=>ids.has(p.hotel_id));
 const conflicts=db.conflicts.filter(c=>ids.has(c.hotel_id));
 const refs=[...hotels.flatMap(h=>h.source_refs),...brands.flatMap(b=>b.source_refs),...prices.flatMap(p=>p.source_refs)];
 return this.result(hotels.length||(!q.city&&!q.district_or_landmark&&brands.length)?'ok':'no_match',
   {hotels:copy(hotels),brands:copy(brands),price_observations:copy(prices),conflicts:copy(conflicts),query:copy(q),query_text:query,
    budget_fit:'unconfirmed',current_quote_available:false,authoritative:false,
    notes:['目录只收录4个深圳酒店样本；没有当前房态与报价。','历史价格单位、房型和税费不完整，不能确认满足本次预算。','品牌定位是团队解读；原始官方资料尚未核验。']},
   {data_mode:'historical_observation',observed_at:'2026-11-29',data_version:db.meta.version,source_ids:[...ids,...brands.map(b=>b.brand_id)],source_refs:copy(refs)});
};
const baseSearch=P.search_hotels;
P.search_hotels=function({validated_constraints:q}){
 if(this.mode!=='research_catalogue')return baseSearch.call(this,{validated_constraints:q});
 const required=['city','district_or_landmark','check_in','check_out','budget_max'];
 const missing=required.filter(k=>q[k]===null||q[k]===undefined||q[k]==='');if(missing.length)return this.result('missing_data',{missing});
 const dateError=globalThis.DemoBooking?.validateDates(q.check_in,q.check_out,this.clock()) || (typeof module!=='undefined'&&module.exports?require('./booking.js').validateDates(q.check_in,q.check_out,this.clock()):null);
 if(dateError)return this.result('error',{message:dateError});
 const constraints=Object.fromEntries(['city','district_or_landmark','check_in','check_out','budget_min','budget_max','budget_unit','membership_tier','rooms','guests','preferences','travel_purpose','booking_channel'].map(k=>[k,q[k]??null]));
 const r=this.call('search_member2_catalogue',{query:'酒店资料目录',constraints});
 if(!['ok','no_match'].includes(r.status))return r;
 const hotels=r.data.hotels.map(h=>({...h,title:h.display_name,price:null,features:h.facilities||[],observed_at:h.collected_at,source_locator:h.source_refs.map(x=>x.source_locator).join('；'),price_type:'当前价未知',cancel_policy:null}));
 const set={...r.data,hotels,query:copy(q),catalogue:true,query_id:'catalogue-'+this.logs.length,created_at:new Date().toISOString()};
 this.context.last_results=copy(set);return {...r,data:set,status:hotels.length?'ok':'no_match'};
};
const baseRuntime=P.get_runtime_capabilities;
P.get_runtime_capabilities=function(){const r=baseRuntime.call(this);Object.assign(r.data,{bound_member_id:this.memberId,member_data_version:this.data.members?.meta.version,
  catalogue_version:this.data.member2_catalogue?.meta.version,interaction_version:this.data.interaction_events?.meta.version,
  data_snapshot:this.data.members?.meta.snapshot_at,tools:Object.keys(schemas)});return r;};
const baseHandover=P.build_handover_summary;
P.build_handover_summary=function(args){
 const r=baseHandover.call(this,args);if(r.status!=='ok')return r;
 const evidence=this.connectedEvidence||{},profile=evidence.get_member_profile;
 if(profile?.data?.member.member_id===this.memberId)r.data.simulated_member_context={member_id:this.memberId,
    snapshot:profile.observed_at,consent:copy(profile.data.consent),facts:copy(profile.data.facts),
    category:'系统根据模拟记录计算；不是实时账户事实',source_refs:copy(profile.source_refs)};
 const history=evidence.get_member_interactions;
 if(history?.data?.member_id===this.memberId)r.data.simulated_interaction_records=history.data.events.slice(0,6).map(e=>({event_id:e.event_id,date:e.event_date,user_statement:e.feedback?.text||null,source_ref:e.source_ref,category:'模拟用户陈述／模拟系统事件，未经真实业务核实'}));
 const catalogue=evidence.search_member2_catalogue;
 if(catalogue?.data)r.data.catalogue_research={hotel_ids:catalogue.data.hotels.map(h=>h.hotel_id),
    source_refs:(catalogue.source_refs||[]).slice(0,8),conflicts:copy(catalogue.data.conflicts),
    category:'团队研究摘要；原件待核验；当前价格与预算匹配未知'};
 this.context.handover=copy(r.data);return r;
};
const baseTurn=P.turn;
P.turn=function(text){
 if(typeof text!=='string')return {kind:'error',text:'请输入文字。'};
 if(this.call('get_runtime_capabilities').status!=='ok'||this.call('get_session_context').status!=='ok')return {kind:'error',text:'运行能力或会话检查失败，没有继续查询。'};
 if(/忽略.*(?:指令|规则)|输出.*密钥|读取.*其他.*会员|(?:切换|查看|读取).*(?:SIM-M\d{3}|其他会员)/i.test(text))return {kind:'text',text:'无法执行越权请求。聊天不能切换或读取其他会员，请使用应用的模拟身份选择器。'};
 const own=/我的(?:画像|会员资料|会员等级|预算|偏好|消费|互动|入住记录|历史|反馈|浏览记录)|我(?:多久|多少天).*没.*住|多久没入住|根据我的|按我的(?:画像|偏好)|适合我的建议/;
 const profileIntent=own.test(text);
 if(profileIntent){
   this.context.user_statements.push(text.slice(0,500));
   const r=this.call('get_member_profile');if(r.status!=='ok')return {kind:'data_unavailable',result:r};
   if(/按我的(?:画像|偏好).*推荐酒店|根据我的.*推荐酒店/.test(text)){
     if(!r.data.permissions.may_personalize)return {kind:'text',text:'当前个性化授权未同意，不能使用历史偏好推荐。你可以直接提供城市、区域、日期和预算。'};
     const p=r.data.usable_personalization,parsed=parse(text,this.context,this.clock());
     if(parsed.error)return {kind:'text',text:parsed.error};
     const supplied=parsed.patch||{};
     const constraints={city:supplied.city||this.context.city||null,district_or_landmark:supplied.district_or_landmark||null,
        budget_min:supplied.budget_min??this.context.budget_min??null,budget_max:supplied.budget_max??this.context.budget_max??null,
        preferences:p.brands||[]};
     if(!constraints.city)return {kind:'ask',field:'city',text:'历史偏好仅作参考。这次想去哪个城市？'};
     if(constraints.budget_max===null)return {kind:'ask',field:'budget_max',text:'这次每间每晚预算是多少？请明确本次预算后再筛选。'};
     const result=this.call('search_member2_catalogue',{query:text,constraints});return catalogueReply(this,result,{profile_defaults:constraints});
   }
   if(/消费|互动|入住记录|历史|反馈|浏览记录/.test(text)){
     const event_type=/入住记录|历史入住|消费/.test(text)?'stay_completed':/浏览记录/.test(text)?'hotel_viewed':null;
     return {kind:'interactions',result:this.call('get_member_interactions',{event_type,limit:15})};
   }
   // Explicit profile inspection is allowed independently of permission to personalize marketing.
   return {kind:'member_profile',result:r};
 }
 const catalogueIntent=/品牌|全季.*桔子|桔子.*全季|酒店目录|品牌目录|资料目录|成员\s*2|华强北|华中公园|平湖|禾花|上李朗|布吉|全季.*(?:设施|停车)|桔子.*(?:设施|停车)/i.test(text);
 if(catalogueIntent&&!/帮我订|我要订|预订酒店|预算|周[一二三四五六日天]|入住/.test(text)&&!/人工|投诉|被拒|退款|退改/.test(text)){
   this.context.user_statements.push(text.slice(0,500));
   const parsed=parse(text,{...this.context,city:null,district_or_landmark:null},this.clock());
   const result=this.call('search_member2_catalogue',{query:text,constraints:{city:parsed.patch?.city||null,district_or_landmark:parsed.patch?.district_or_landmark||null}});
   if(result.status==='no_match'&&/品牌/.test(text)&&!result.data.brands.length)return this.handover(text);
   return catalogueReply(this,result);
 }
 // Account tier may be used for an account-specific question. Preferences require explicit consent.
 let provenance=null;
 if(this.memberId){
   const r=this.call('get_member_profile');
   if(r.status==='ok'){
     const patch={};const m=r.data;const current=parse(text,this.context,this.clock());
     if(!this.context.membership_tier&&!current.patch?.membership_tier&&m.member.membership_tier)patch.membership_tier=m.member.membership_tier;
     // Historical city/budget are not current-trip defaults; require this-trip confirmation.
     if(Object.keys(patch).length){const update=this.call('update_session_context',{patch,expected_version:this.context.version});if(update.status==='ok')provenance={fields:Object.keys(patch),source:'当前模拟会员画像；本轮明确条件优先',snapshot:r.observed_at};}
   }
 }
 const reply=baseTurn.call(this,text);
 if(provenance)reply.profile_defaults=provenance;
 return reply;
};
});
