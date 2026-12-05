'use strict';
let agentSession=new Xiaohua.Session({member_id:'SIM-M001',mode:'research_catalogue'});
function resetDemoSession(options={}){agentSession=new Xiaohua.Session({member_id:agentSession.memberId,mode:agentSession.mode,...options});}
const oldRenderAgent=renderAgent;
renderAgent=function(){oldRenderAgent();const header=document.querySelector('.agent-header');const bar=document.createElement('div');bar.className='v2bar';bar.innerHTML='<span>规则／检索演示 · 无真实预订</span><button data-action="v2member">' + esc(agentSession.memberId||'未选会员') + ' · 模拟</button><button data-action="v2debug">记录</button><button data-action="v2mode">'+({simulated:'模拟目录',historical_observation:'历史快照',research_catalogue:'资料目录'}[agentSession.mode])+'</button>';header.after(bar);document.querySelector('.composer-foot').textContent='本地适配器 · 模型未连接 · 资料状态随答案展示';};
const v2chips=items=>'<div class="chips">'+items.map(([label,value])=>'<button class="chip" data-action="v2reply" data-value="'+esc(value)+'">'+esc(label)+'</button>').join('')+'</div>';
const sourceHTML=r=>'<details class="source-card"><summary>'+esc(r.source_title)+' · '+esc(r.chunk_id)+'</summary><p>'+esc(r.source_url_or_file)+'<br>'+esc(r.source_locator)+'<br>报告生效：'+esc(r.effective_from||'未知')+' · 采集：'+esc(r.collected_at||'未提供')+'<br>状态：'+esc(r.verification_status)+'</p><blockquote>'+esc(r.rule_text)+'</blockquote></details>';
const ruleLabel=r=>{const labels={join:'加入方式',upgrade:'升级所需间夜',retain:'保级所需间夜',discount:'支付门市价比例',points:'客房积分倍数',breakfast:'免费早餐',checkout:'保留房间／退房时间',extra:'其他权益',points_posting:'积分到账',points_eligibility:'积分适用条件'};let value=r.value;if(r.topic==='breakfast')value=value==='None'?'摘要未列免费早餐':value+'份（适用条件需核验）';return (r.membership_tier||'通用规则')+'｜'+(labels[r.topic]||r.topic)+'：'+value;};
const conditions=q=>{
 const lines=[];
 const location=[q.city,q.district_or_landmark].filter(v=>v!==null&&v!==undefined&&String(v).trim()).map(esc).join(' · ');
 if(location)lines.push(location);
 if(q.check_in&&q.check_out)lines.push(esc(q.check_in)+' — '+esc(q.check_out));
 else if(q.check_in)lines.push('入住：'+esc(q.check_in));
 else if(q.check_out)lines.push('离店：'+esc(q.check_out));
 const min=Number.isFinite(q.budget_min)?q.budget_min:null;
 const max=Number.isFinite(q.budget_max)?q.budget_max:null;
 const unit=q.budget_unit==='total'?'总预算':'每晚';
 if(max!==null){const price=min!==null&&min>0?(min===max?'¥'+esc(max):'¥'+esc(min)+'–'+esc(max)):'¥'+esc(max)+'以内';lines.push(unit+' '+price);}
 else if(min!==null&&min>0)lines.push(unit+' ¥'+esc(min)+'起');
 if(q.membership_tier)lines.push(esc(q.membership_tier));
 if(!lines.length)return '';
 return '<div class="trip-summary" aria-label="本次入住需求"><strong>本次入住需求</strong>'+lines.join('<br>')+'</div>';
};
const eventLabels={member_registered:'注册',consent_changed:'授权变更',preference_declared:'偏好声明',stay_booked:'模拟预订',booking_cancelled:'取消预订',stay_completed:'完成入住',service_issue_opened:'服务问题开启',service_issue_resolved:'服务问题解决',hotel_viewed:'浏览酒店',benefit_question:'权益咨询',stay_feedback:'入住反馈',marketing_feedback:'营销偏好反馈'};
const consentLabel=s=>({granted:'已同意',denied:'已拒绝',withdrawn:'已撤回',unknown:'未知'}[s]||'未知');
const dataRefs=refs=>'<details class="source-card"><summary>查看来源与版本</summary>'+refs.map(r=>'<p>'+esc(r.source_file||r.source_url_or_file||'')+'<br>'+esc(r.source_locator||r.json_pointer||'')+'</p>'+(r.source_quote?'<blockquote>'+esc(r.source_quote)+'</blockquote>':'')).join('')+'</details>';
function connectedOutput(reply){
 const r=reply.result;
 if(!['ok','no_match'].includes(r.status))return '数据读取未成功（'+esc(r.status)+'）。'+esc(r.data?.message||'未生成结果。');
 if(reply.kind==='member_profile'){
  const d=r.data,p=d.declared_preferences,b=p.budget_range,f=d.facts;
  return '<strong>'+esc(d.member.display_name)+' · 完全虚构的课堂画像</strong><p>模拟等级：'+esc(d.member.membership_tier||'未知')+'；明确预算：'+(b?'¥'+b.min+'–'+b.max+' / 间晚':'未知')+'。</p><p>明确偏好：城市 '+esc(p.cities?.join('、')||'未知')+'；品牌 '+esc(p.brands?.join('、')||'未知')+'。</p><p>已完成入住 '+f.completed_stay_count+' 次；最后退房 '+esc(f.last_completed_check_out||'未知')+'；距快照日 '+(f.days_since_last_completed_stay??'未知')+' 天。</p><p>历史常住城市：'+esc(d.historical_preferences.cities.leaders.join('、')||'未知')+'；品牌：'+esc(d.historical_preferences.brands.leaders.join('、')||'未知')+'。历史偏好不等于本次要求。</p><p>未来订单 '+f.upcoming_booking_ids.length+' 个；未解决问题 '+f.unresolved_issue_ids.length+' 个。</p><p>个性化授权：'+esc(consentLabel(d.consent.personalization))+'；营销授权：'+esc(consentLabel(d.consent.marketing))+'。'+(d.permissions.may_personalize?'已允许按偏好辅助推荐。':'不会使用历史偏好辅助推荐。')+'</p><p class="data-note">固定模拟快照：'+esc(r.observed_at)+'；数据版本：'+esc(r.data_version)+'。120天不是官方流失标准，积分余额未知。</p>'+dataRefs(r.source_refs||[])+v2chips([['我的互动记录','我的互动记录'],['按画像查看酒店资料','按我的画像推荐酒店']]);
 }
 if(reply.kind==='interactions')return '<strong>当前模拟会员的互动记录</strong><p>共 '+r.data.total+' 条，本次展示最近 '+r.data.returned+' 条；不是实时账户记录。</p>'+r.data.events.map(e=>'<div class="source-card"><strong>'+esc(e.event_date+' · '+(eventLabels[e.event_type]||e.event_type))+'</strong><p>'+esc(e.brand||'品牌未知')+(e.simulated_consumption?' · 模拟整次入住消费 ¥'+e.simulated_consumption.amount:'')+'</p>'+(e.feedback?'<p>模拟用户陈述：'+esc(e.feedback.text)+'</p>':'')+'<p class="data-note">'+esc(e.event_id+' · '+e.source_tag)+'<br>'+esc(e.source_ref.source_file+' '+e.source_ref.json_pointer)+'</p></div>').join('')+'<p class="data-note">'+esc(r.observed_at)+'；'+esc(r.data_version)+'。原台账已包含于此，不重复累计消费。</p>';
 if(reply.kind==='catalogue'){
  const d=r.data;const brandOnly=/品牌|全季.*桔子|桔子.*全季/.test(d.query_text||'');
  let html='<strong>成员2研究资料目录 · 原件待核验</strong><p>以下为历史资料样本，当前价格、房态及预算匹配无法确认。不是已满足预算的可订结果。</p>';
  if(reply.profile_defaults)html+='<p class="data-note">参考当前明确条件及已授权画像：'+esc([reply.profile_defaults.city,reply.profile_defaults.district_or_landmark,reply.profile_defaults.budget_max!=null?'每间每晚预算上限 ¥'+reply.profile_defaults.budget_max:null].filter(Boolean).join(' · '))+'。</p>';
  if(r.status==='no_match'||!d.hotels.length)html+='<p>当前资料没有匹配地点的门店；只收录4个深圳样本，没有放宽城市或区域。</p>';
  if(!brandOnly)html+=conditions(d.query||{});
  if(!brandOnly)html+=d.hotels.map((h,i)=>'<article class="source-card"><h3>'+esc((i+1)+'. '+(h.display_name||h.title))+'</h3><p>'+esc(h.city+' · '+(h.district||'行政区未明确')+' · '+(h.location_description||'具体地址未提供'))+'</p><p>资料记载设施：'+esc((h.facilities||h.features||[]).join('、')||'未提供')+'</p><p>'+esc(h.facility_limitations||'')+'</p>'+dataRefs(h.source_refs||[])+(reply.selectable?'<button class="secondary-button" data-action="v2select" data-value="'+esc(h.hotel_id)+'">选择资料样本</button>':'')+'</article>').join('');
  if(brandOnly)html+=d.brands.map(b=>'<p class="rule-answer">'+esc((b.brand_name_zh||b.brand_name)+' · '+b.segment)+'<br>'+esc(b.positioning)+'（团队解读）</p>'+dataRefs(b.source_refs)).join('');
  if(d.price_observations.length)html+='<details class="source-card"><summary>历史价格观察（不可用于当前报价）</summary>'+d.price_observations.map(p=>'<p>¥'+p.amount+' · '+esc(p.price_type)+'；采集 '+esc(p.observed_at)+'；入住 '+esc(p.query_conditions.check_in)+'–'+esc(p.query_conditions.check_out)+'；'+esc(p.query_conditions.membership_tier)+'。价格单位、房型和税费未明确。</p>'+dataRefs(p.source_refs)).join('')+'</details>';
  if(d.conflicts.length)html+='<details class="source-card"><summary>资料差异／待核验</summary>'+d.conflicts.map(x=>'<p>'+esc(x.handling)+'</p>'+dataRefs([x.old_source,x.new_source])).join('')+'</details>';
  return html+'<p class="data-note">版本：'+esc(r.data_version)+'。完整门店名、设施当前开放情况和订单政策须另行核验。</p>';
 }
 return '当前资料无法确认。';
}
function output(reply){const c=agentSession.context;
 if(['member_profile','interactions','catalogue','data_unavailable'].includes(reply.kind))return connectedOutput(reply);
 if(reply.kind==='hotels'&&reply.result.data?.catalogue)return connectedOutput({kind:'catalogue',result:reply.result,selectable:true});
 if(reply.kind==='knowledge'){const r=reply.result;return '<strong>根据Member 2研究资料回答；官方原件尚未核验。</strong>'+r.data.records.map(x=>'<p class="rule-answer">'+esc(x.answer_zh)+'</p><p class="data-note">'+esc(x.restrictions)+'</p>'+sourceHTML({...x,rule_text:x.source_quote})).join('')+'<p class="data-note">知识库版本：'+esc(r.data.knowledge_version)+'。历史价格、活动和服务记录不代表当前可用。</p>';}
 if(reply.kind==='ask'){let choices=[];if(reply.field==='city')choices=[['深圳','深圳'],['上海','上海']];if(reply.field==='district_or_landmark'&&c.city==='深圳')choices=[['福田','福田'],['南山','南山']];if(reply.field==='check_in'||reply.field==='check_out')choices=[['周五住一晚','周五住一晚'],['明天住两晚','明天住两晚']];if(reply.field==='budget_max')choices=[['每晚350以内','每晚350元以内'],['每晚500以内','每晚500元以内']];if(reply.field==='budget_unit')choices=[['每间每晚','这是每间每晚预算'],['整个行程总预算','这是整个行程的总预算']];if(reply.field==='membership_tier')choices=[['星会员','星会员'],['金会员','金会员']];if(reply.field==='rooms')choices=[['1间','1间']];if(reply.field==='guests')choices=[['1成人','1成人']];return esc(reply.text)+v2chips(choices);}
 if(reply.kind==='selection'){const r=reply.result;if(r.status!=='ok')return '候选已失效，请重新查询。';return '<div class="selection-card"><h3>'+esc(r.data.hotel.title)+'</h3>'+conditions(r.data.query)+'<p>已选择，尚未预订，没有创建真实订单。</p><button class="primary-button" data-action="v2preview">查看资料与条件预览</button></div>';}
 if(reply.kind==='text'||reply.kind==='error')return esc(reply.text);
 if(reply.kind==='hotels'){const r=reply.result;if(!['ok','no_match'].includes(r.status))return '查询未成功（'+esc(r.status)+'），没有生成酒店或价格。'+v2chips([['整理人工交接摘要','请整理人工交接摘要']]);if(r.status==='no_match')return '当前目录没有同时满足这些条件的酒店。我没有放宽预算、区域或历史价格适用日期。'+conditions(c)+v2chips([['将每晚预算改为500元','每晚500元以内'],['重新说明条件','我想重新订酒店']]);return '按当前条件找到 '+r.data.hotels.length+' 家。请对比后选择；以下'+(agentSession.mode==='simulated'?'酒店及周边特点均为模拟。':'为团队摘要中的历史观察，原始截图待核验，不代表当前房价或房态。')+conditions(c)+'<div class="hotel-list">'+r.data.hotels.map((h,i)=>'<article class="hotel-card"><div class="hotel-info"><h3>'+esc((i+1)+'. '+h.title)+'</h3><p class="hotel-location">'+esc(h.city+' · '+h.district)+' · '+(h.data_mode==='simulated'?'模拟门店':'历史观察')+'</p><div class="hotel-tags">'+h.features.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div><p class="hotel-reason">'+(h.features.length?esc(h.features.join('；')):'周边配套未收录，不补充猜测。')+'</p><p class="data-note">'+esc(h.source_locator)+'<br>'+esc(h.observed_at?'采集：'+h.observed_at+'；仅适用'+h.check_in+'–'+h.check_out:'来源：本地模拟目录 SIM-CATALOGUE-V2')+'</p><div class="hotel-bottom"><span class="hotel-price">¥'+h.price+'<small>/间晚 · '+esc(h.price_type)+'</small></span><button class="hotel-select" data-action="v2select" data-value="'+h.hotel_id+'">选择这家</button></div></div></article>').join('')+'</div>';}
 if(reply.kind==='benefits'){const r=reply.result;return '<strong>以下为团队研究摘要的内容，尚未核验官方原件，不构成门店适用保证。</strong><br>'+r.data.chunks.map(x=>'<p class="rule-answer">'+esc(ruleLabel(x))+'</p><p class="data-note">'+esc(x.eligibility)+'</p>').join('')+'<p class="data-note">需确认预订渠道、本人入住和具体门店；不保证所有品牌／酒店适用。</p>'+r.data.chunks.map(sourceHTML).join('')+(r.status==='conflict'?'<div class="soft-panel">新旧摘要存在差异。新手册替代旧规则是团队报告，尚缺原件核验。<details><summary>查看历史摘要</summary>'+r.data.legacy.map(sourceHTML).join('')+'</details></div>':'')+v2chips([['需人工核验／权益被拒','我的权益被拒，请整理人工交接摘要'],['官方渠道预订','我是官方渠道预订']]);}
 if(reply.kind==='handover'){if(reply.result.status!=='ok')return '摘要生成失败，尚未提交任何请求。';return '<div class="selection-card"><h3>交接摘要已整理</h3><p>尚未提交给酒店或客服。</p><button class="primary-button" data-action="v2handover">查看、修改与复制摘要</button></div>';}
 return '当前资料无法确认。';
}
const plainOutput=output;output=function(reply){return (reply.profile_defaults&&reply.kind!=='catalogue'?'<p class="data-note">已参考当前模拟会员画像：'+esc(reply.profile_defaults.fields.map(f=>({city:'城市',budget_min:'预算下限',budget_max:'预算上限',budget_unit:'计价方式',membership_tier:'会员等级',preferences:'住宿偏好'}[f]||f)).join('、'))+'；本轮明确条件优先。</p>':'')+plainOutput(reply);};
route=function(text){if(/重新订|重新说明/.test(text)){const mode=agentSession.mode;resetDemoSession({mode});}const reply=agentSession.turn(text);assistant(output(reply));};
const oldNewChat=newChat;newChat=function(){const mode=agentSession.mode;resetDemoSession({mode});oldNewChat();};
pointsResponse=function(){assistant(output(agentSession.turn('我的积分权益有哪些')));};
about=function(){sheet('本版能力与限制','<div class="info-block"><h3>V2 · 三项主流程</h3><p>独立会话、严格酒店筛选、版本化权益检索、来源校验、可编辑交接摘要及工具日志。</p></div><div class="info-block"><h3>实际运行方式</h3><p>规则／检索演示。没有连接大模型、华住接口或工单系统。浏览器使用本地数据适配器；配套MCP服务需要单独启动，不会因打开页面而自动连接。</p></div><div class="info-block"><h3>知识资料状态</h3><p>会员规则来自团队摘要，官方原件尚未核验；旧版冲突单独保留。模拟酒店不是真实门店。</p></div>');};
function summaryText(h){return JSON.stringify(h,null,2);}
function showHandover(){const h=agentSession.context.handover;if(!h)return;sheet('人工交接摘要 · 尚未提交','<p>可修改后复制。没有发送按钮，不创建工单。</p><textarea class="transcript" style="height:300px" id="v2-summary" aria-label="可编辑交接摘要">'+esc(summaryText(h))+'</textarea><button class="primary-button" data-action="v2copy">复制摘要</button><p class="sheet-note">用户陈述、资料记载和系统判断在摘要中分别列出。</p>');}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(!el||!el.dataset.action.startsWith('v2'))return;e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.action,v=el.dataset.value;
 if(a==='v2reply')submit(v);
 if(a==='v2select'){const r=agentSession.selectHotel(v);if(r.status!=='ok'){toast('候选已失效，请重新查询');return;}const h=r.data.hotel;user('我选择 '+h.title);assistant('<div class="selection-card"><h3>'+esc(h.title)+'</h3>'+conditions(r.data.query)+'<p>已选择，尚未预订。当前没有真实房态或订单。</p><button class="primary-button" data-action="v2preview">查看预订信息预览</button></div>');render();}
 if(a==='v2preview'){const h=agentSession.context.last_results?.hotels.find(x=>x.hotel_id===agentSession.context.selected_hotel_id);if(!h){toast('条件已变，请重新选择酒店');return;}const q=agentSession.context;if(h.price===null){sheet('资料选择预览',conditions(q)+'<h3>'+esc(h.title)+'</h3><p>当前价格、房态和预算匹配无法确认。仅选择了资料样本，未锁房、未创建订单。</p>');return;}sheet('预订信息预览',conditions(q)+'<h3>'+esc(h.title)+'</h3><p>¥'+h.price+'/间晚。'+(q.rooms?'模拟合计 ¥'+h.price*q.rooms*DemoBooking.nights(q.check_in,q.check_out):'房间数未提供，暂不计算合计。')+'</p><p class="sheet-note">未锁房、未扣款、未创建订单；'+esc(h.price_type)+'</p>');}
 if(a==='v2handover')showHandover();
 if(a==='v2copy'){const s=document.querySelector('#v2-summary');try{await navigator.clipboard.writeText(s.value);toast('已复制摘要，尚未提交');}catch{ s.focus();s.select();toast('请使用系统复制快捷键复制选中内容');}}
 if(a==='v2member')sheet('选择课堂模拟会员','<p>切换身份会清空会话。仅包含8位虚构会员，不读取真实账号。</p>'+XIAOHUA_DATA.members.members.map(m=>'<button class="secondary-button" data-action="v2setmember" data-value="'+esc(m.member_id)+'">'+esc(m.display_name+' · '+m.scenario)+'</button>').join(''));
 if(a==='v2setmember'){resetDemoSession({member_id:v});closeSheet();state.messages=[];state.view='agent';render();}
 if(a==='v2mode')sheet('选择资料模式','<p>切换会清空本次会话条件，避免混用模拟与历史价格。</p><button class="primary-button" data-action="v2setmode" data-value="research_catalogue">成员2资料目录 · 无实时报价</button><button class="primary-button" data-action="v2setmode" data-value="simulated">模拟目录 · 深圳福田三家示例</button><button class="secondary-button" data-action="v2setmode" data-value="historical_observation">历史快照 · 2026年11月29日观察</button><p class="sheet-note">历史查询只支持2026年12月11–12日、星会员、1间1成人。超过入住日期后停止返回该历史价格。</p>');
 if(a==='v2setmode'){resetDemoSession({mode:v});closeSheet();state.messages=[];state.view='agent';render();}
 if(a==='v2debug'){sheet('运行状态与记录','<p>本页仅保留当前会话内存；导出前请避免填写真实身份证或联系方式。</p><pre class="debug-pre">'+esc(JSON.stringify(agentSession.call('get_runtime_capabilities').data,null,2))+'</pre><p>已记录 '+agentSession.logs.length+' 次工具执行</p><button class="primary-button" data-action="v2export">导出当前会话记录</button><button class="secondary-button" data-action="v2fault">切换酒店工具故障演示（当前：'+(agentSession.faults.search_hotels||'正常')+'）</button><button class="secondary-button" data-action="v2benefitfault">切换权益工具故障演示（当前：'+(agentSession.faults.retrieve_benefit_rules||'正常')+'）</button>');}
 if(a==='v2fault'){agentSession.faults.search_hotels=agentSession.faults.search_hotels?null:'unavailable';closeSheet();toast('已切换酒店查询工具状态');}
 if(a==='v2benefitfault'){agentSession.faults.retrieve_benefit_rules=agentSession.faults.retrieve_benefit_rules?null:'timeout';closeSheet();toast('已切换权益检索工具状态');}
 if(a==='v2export'){const json=JSON.stringify({context:agentSession.context,logs:agentSession.logs},null,2);const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));link.download='Xiaohua_session_log.json';link.click();URL.revokeObjectURL(link.href);}
},true);
// Intercept legacy date forms: do not mutate the old V1 booking state.
document.addEventListener('submit',e=>{if(e.target.matches('[data-date-form]')){e.preventDefault();e.stopImmediatePropagation();submit(e.target.elements.checkIn.value+'入住，'+e.target.elements.checkOut.value+'离店');}},true);
const style=document.createElement('style');style.textContent='.v2bar{display:flex;align-items:center;gap:5px;padding:6px 13px;background:#eee8f6;color:#8c749e;font-size:10px;flex-shrink:0}.v2bar span{flex:1}.v2bar button{font-size:11px;padding:3px 5px;border:1px solid #d7cbe5;border-radius:7px}.source-card{margin:10px 0;padding:10px;border:1px solid #e4d9ee;border-radius:11px;background:#fff;font-size:12px;line-height:1.8;overflow-wrap:anywhere}.source-card summary{cursor:pointer;color:#76588f}.source-card p{font-size:11px;color:#a28bad;margin-top:8px}.source-card blockquote{margin:8px 0;border-left:2px solid #c7b4db;padding-left:8px}.rule-answer{background:#f0e8f7;padding:9px 12px;border-radius:12px;margin:9px 0;font-size:14px}.debug-pre{font-size:11px;background:#eee8f5;padding:12px;overflow:auto;border-radius:12px;max-height:230px}.hotel-list{margin-top:14px}.hotel-card{margin-bottom:8px}';document.head.append(style);
document.querySelectorAll('.version,.mobile-caption span').forEach(el=>el.textContent='V2.4 · 语义接入版');
document.title='华住会 · 小华 V2.4 语义接入版';
render();
