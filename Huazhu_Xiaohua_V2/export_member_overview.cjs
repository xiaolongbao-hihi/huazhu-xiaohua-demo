'use strict';
const fs=require('node:fs');const path=require('node:path');
const {createMemberContext}=require('./src/member-context.cjs');
const p=require('./data/members.json');
const ledger=require('./data/member-events.json');
const rows=p.members.map(m=>{
  const d=createMemberContext(m.member_id).read().data;
  return [m.member_id,m.scenario,m.membership_tier??'未知',d.facts.completed_stay_count,
    d.facts.days_since_last_completed_stay??'未知',d.historical_preferences.cities.leaders.join('、')||'未知',
    d.historical_preferences.brands.leaders.join('、')||'未知',
    d.declared_preferences.budget_range ? `¥${d.declared_preferences.budget_range.min}–${d.declared_preferences.budget_range.max} / 间晚` : '未知',
    d.consent.personalization,d.consent.marketing,d.facts.upcoming_booking_ids.length,
    d.facts.unresolved_issue_ids.length];
});
const headers=['会员ID','模拟场景','模拟等级','已完成入住数','距最后退房天数','历史常住城市','历史常住品牌','模拟声明预算区间','个性化授权','营销授权','未来订单数','未解决问题数'];
const out=path.resolve(__dirname,'../output/member-data');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'模拟会员画像总览.csv'),'\uFEFF'+[headers,...rows].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
fs.writeFileSync(path.join(out,'模拟会员画像总览.md'),
  `# 小华模拟会员画像与事件记录 ${p.meta.version}\n\n`+
  `固定快照：${p.meta.snapshot_at}，Asia/Shanghai。${p.members.length} 份画像、${ledger.events.length} 条事件，全部为课堂虚构数据。\n\n`+
  '|'+headers.join('|')+'|\n|'+headers.map(()=>'---').join('|')+'|\n'+rows.map(r=>'|'+r.join('|')+'|').join('\n')+'\n\n'+
  '120 天案例：SIM-M001 最后退房为 2026-08-05；截至快照日间隔 120 天。4 次已完成入住均为上海、全季、商务，历史观察窗口为 2026-06-21 至 2026-08-05。不能据此认定会员近期没有旅行或构成真实流失。\n\n'+
  'SIM-M004 历史常住杭州、全季，但明确声明偏好成都、桔子和每间每晚 350–500 元预算区间（CNY）；后续推荐应优先使用用户当前条件，其次明确偏好，最后才参考历史。\n\n'+
  '预算区间均为模拟会员明确声明的课堂设定，不是历史实付价格或实时房价；会员 03、06 未提供预算，保留未知。当前对话预算优先于画像。\n\n'+
  'granted＝已同意；denied＝明确拒绝；withdrawn＝已撤回；unknown＝未知。只有个性化和营销均已同意时，数据适配器才返回可展示个性化营销的许可标记。该标记不代表已发送营销，也不代表已经做出召回决策。\n\n'+
  'V2.2已将画像及预算接入聊天，可通过顶部模拟身份选择器切换。使用偏好须有个性化授权，本轮明确条件优先；没有模型或营销自动发送，不创建真实订单、优惠券或工单。\n');
console.log('Exported overview to '+out);
