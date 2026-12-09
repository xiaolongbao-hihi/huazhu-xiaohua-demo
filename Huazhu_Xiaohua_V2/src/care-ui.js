'use strict';
let careHomeCache=null;
const beforeCareHome=home;
home=function(){
 const html=beforeCareHome();
 const key=agentSession.context.version+'|'+!!agentSession.careDismissed;
  if(!careHomeCache||careHomeCache.agent!==agentSession||careHomeCache.key!==key)careHomeCache={agent:agentSession,key,result:agentSession.call('get_personalized_care',{surface:'home'})};
  const result=careHomeCache.result;
 if(result.status!=='ok'||!result.data.eligible)return html;
 const d=result.data;
 const label=XIAOHUA_DATA.members.members.find(m=>m.member_id===agentSession.memberId)?.display_name||'模拟会员';
 const card='<section class="care-card" aria-label="小华个性化关怀"><div class="care-top"><span>'+avatar()+' 小华为你想一想</span><button class="care-dismiss" data-action="care-dismiss" aria-label="本次不再显示关怀卡">×</button></div><h3>'+esc(d.title)+'</h3><p>'+esc(d.message)+'</p><button class="care-cta" data-action="care-open">和小华聊聊出行计划 '+icon('chevron')+'</button><small>'+esc(label)+' · 课堂模拟关怀</small></section>';
 return html.replace('<section class="booking-box"',card+'<section class="booking-box"');
};
const beforeCareOutput=output;
output=function(reply){
 if(reply.care_dismissed)agentSession.careDismissed=true;
 if(reply.kind==='travel_advice'){
   const r=reply.result,d=r.data;
   if(r.status!=='ok')return beforeCareOutput({kind:'data_unavailable',result:r});
   const existing=d.strategy==='existing_trip_support',service=d.strategy==='service_first';
   const choices=service?[['先整理待核查问题','请整理未解决服务问题的人工交接摘要'],['我有新的出行计划','有出行计划']]:existing?[['问问会员权益','问问我的会员权益'],['我有新的出行计划','有出行计划']]:[['有出行计划','有出行计划'],['暂不出行','暂不出行']];
   return '<div class="travel-advice"><h3>'+esc(d.title)+'</h3><p>'+esc(d.message)+'</p><p class="care-question">'+esc(reply.text)+'</p>'+v2chips(choices)+'<p class="data-note">'+(d.personalized?'参考当前模拟会员的已授权资料；历史偏好不代表本次行程。':'未取得个性化授权，本次提供通用出行规划。')+'没有承诺优惠、可订房态或门店受理。</p>'+dataRefs(r.source_refs||[])+'</div>';
 }
 const html=beforeCareOutput(reply);
 return reply.allow_profile_budget?html+v2chips([['沿用画像预算','沿用画像预算']]):html;
};
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');if(!el||!['care-open','care-dismiss'].includes(el.dataset.action))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(el.dataset.action==='care-dismiss'){agentSession.careDismissed=true;render();return;}
 openAgent();submit(typeof XiaohuaUI!=='undefined'&&XiaohuaUI.locale==='en'?'Get travel advice.':'我想了解首页的出行关怀建议');
},true);
const careStyles=document.createElement('style');
careStyles.textContent='.care-card{margin:0 16px 14px;padding:14px 16px 11px;background:linear-gradient(130deg,#fcfaff,#f0e9f8);border:1px solid #e3d6ee;border-radius:18px;box-shadow:0 6px 18px #73518d0a;color:#3b2c49}.care-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px}.care-top>span{display:flex;align-items:center;gap:5px;font-size:11px;color:#8c72a1}.care-top .avatar{width:21px;height:21px;font-size:14px}.care-dismiss{padding:0 4px;font-size:22px;color:#9c89a8;line-height:1}.care-card h3{font-size:16px;line-height:1.5;margin:0 0 5px;font-weight:650}.care-card>p{font-size:12px;line-height:1.75;margin:0 0 9px;color:#786681}.care-cta{display:flex;align-items:center;justify-content:center;gap:5px;width:100%;border-radius:11px;padding:9px 5px;background:#76538f;color:white;font-size:13px;font-weight:550}.care-cta svg{width:14px;height:14px}.care-card>small{display:block;font-size:9px;color:#a38bad;margin-top:7px}.travel-advice h3{font-size:17px;margin:0 0 9px;color:#473653}.travel-advice>p{line-height:1.9;margin:8px 0}.care-question{font-weight:600;color:#71518b}';
document.head.append(careStyles);
render();
