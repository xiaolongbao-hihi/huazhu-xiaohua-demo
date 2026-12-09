(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./core.js'));else root.XiaohuaUpgrade=factory(root.Xiaohua);})(globalThis,function(api){
'use strict';

function installUpgradeTool(agent,db){
 const {schemas}=api;
 schemas.calculate_upgrade_progress={type:'function',name:'calculate_upgrade_progress',description:'按应用绑定会员、明确的模拟有效房晚快照和团队升级摘要计算差额；不认证官方资格',inputSchema:{type:'object',properties:{target_tier:{type:['string','null'],enum:[null,'星会员','银会员','金会员','铂金会员']}},required:['target_tier'],additionalProperties:false},outputSchema:{type:'object',required:['status','data','data_mode','source_ids','kb_version']}};
 agent.calculate_upgrade_progress=function({target_tier}){
  const profile=this.call('get_member_profile');if(profile.status!=='ok')return this.result(profile.status,{answer:'无法读取当前绑定会员。'});
  const current=profile.data.member.membership_tier,tiers=['星会员','银会员','金会员','铂金会员'];
  const target=target_tier||tiers[tiers.indexOf(current)+1];
  const result=(status,data,sources=[])=>this.result(status,data,{data_mode:'simulated',source_ids:sources,kb_version:this.data.kb?.find(x=>x.topic==='upgrade')?.version||null});
  if(!current)return result('missing_data',{answer:'当前模拟会员等级尚未提供，无法计算升级进度。'});
  if(!target)return result('no_match',{answer:'你目前已是本演示范围内的最高等级：'+current+'。'});
  if(!tiers.includes(target))return result('error',{answer:'目标会员等级不受支持。'});
  if(tiers.indexOf(target)<=tiers.indexOf(current))return result('no_match',{answer:'你当前是'+current+'，已经达到或超过'+target+'；无需按升级计算补住晚数。'});
  if(tiers.indexOf(target)!==tiers.indexOf(current)+1)return result('missing_data',{answer:'当前资料只明确下一等级门槛，无法直接计算跨级升级；请先核验跨级规则。'});
  const rule=this.data.kb?.find(x=>x.topic==='upgrade'&&x.membership_tier===current&&x.doc_id==='M2-V2');
  if(!rule)return result('missing_data',{answer:'当前知识库未收录适用于你当前等级的升级规则。'});
  const conflicting=this.data.kb.filter(x=>x.topic==='upgrade'&&x.membership_tier===current&&x.doc_id===rule.doc_id&&x.value!==rule.value);
  if(conflicting.length)return result('conflict',{answer:'升级门槛存在未解决冲突，暂不计算差额。'});
  const threshold=Number(rule.value?.match(/^(\d+) nights/)?.[1]);
  if(!Number.isFinite(threshold))return result('missing_data',{answer:'规则未提供可计算的升级房晚门槛。'});
  if(!db)return result('unavailable',{answer:'模拟有效房晚快照暂不可读取。'});
  const snapshot=db.records.find(x=>x.member_id===this.memberId);
  if(!snapshot||!Number.isInteger(snapshot.credited_qualifying_nights)||snapshot.credited_qualifying_nights<0)return result('missing_data',{answer:'你当前是'+current+'，但本模拟账户未提供本会员周期有效房晚，暂时无法算出还差多少晚。',conditions:'入住次数不等于有效房晚，不能用次数替代。',sources:[rule.source_url_or_file+' '+rule.source_locator]});
  if(!snapshot.cycle_start||!snapshot.cycle_end||snapshot.as_of<snapshot.cycle_start||snapshot.as_of>snapshot.cycle_end||rule.effective_from>snapshot.as_of||rule.effective_to&&rule.effective_to<snapshot.as_of)return result('missing_data',{answer:'规则或会员周期快照日期不适用，无法计算。'});
  const gap=Math.max(0,threshold-snapshot.credited_qualifying_nights);
  return result('ok',{current_tier:current,target_tier:target,remaining_nights:gap,qualifying_nights:snapshot.credited_qualifying_nights,threshold_nights:threshold,cycle_start:snapshot.cycle_start,cycle_end:snapshot.cycle_end,as_of:snapshot.as_of,no_show_limit:/no-shows/.test(rule.value)?3:null,no_show_count:snapshot.no_show_count,
   answer:gap?'按课堂模拟口径，你当前是'+current+'，本周期已有'+snapshot.credited_qualifying_nights+'个有效房晚；距离'+target+'的房晚门槛还差'+gap+'晚。':'按课堂模拟口径，你已达到'+target+'的房晚门槛；这不代表已完成升级。',
   formula:threshold+' − '+snapshot.credited_qualifying_nights+' = '+gap+'晚',
   conditions:'模拟会员周期：'+snapshot.cycle_start+'至'+snapshot.cycle_end+'；账户快照：'+snapshot.as_of+'。'+(/no-shows/.test(rule.value)?'摘要另列未入住次数≤3；当前次数未知，升级资格仍待核验。':''),
   disclaimer:'有效房晚为新增的虚构课堂账户字段。门槛来自Member 2研究摘要，官方原件未核验；本结果不是官方账户升级结论。',
   sources:['data/upgrade-progress.json · '+snapshot.source_id,rule.chunk_id+' · '+rule.source_url_or_file+' · '+rule.source_locator+' · 报告生效：'+rule.effective_from+' · '+rule.verification_status]},[snapshot.source_id,rule.chunk_id]);
 };
}
return {installUpgradeTool};
});
