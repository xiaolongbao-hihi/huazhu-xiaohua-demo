(function(root){
'use strict';
// Offline adapter only. Application selects the identity; there is no network authentication here.
const defaults = typeof module!=='undefined'&&module.exports ? {members:require('../data/members.json'),member_events:require('../data/member-events.json')} : root.XIAOHUA_DATA;
const copy = x => JSON.parse(JSON.stringify(x));
const dateOnly = stamp => new Date(stamp).toLocaleDateString('en-CA', {timeZone:'Asia/Shanghai'});
const days = (a,b) => Math.round((Date.parse(a+'T00:00:00+08:00')-Date.parse(b+'T00:00:00+08:00'))/86400000);
function frequencies(stays, field) {
  const counts = {};
  for (const s of stays) if (s.details[field]) counts[s.details[field]] = (counts[s.details[field]] || 0) + 1;
  const ranked = Object.entries(counts).sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
  return {counts, leaders: ranked.length ? ranked.filter(x=>x[1]===ranked[0][1]).map(x=>x[0]) : [],
    source_event_ids:stays.map(s=>s.event_id), basis:'completed_stays_only'};
}
function createMemberContext(boundMemberId, datasets=defaults) {
  const profiles=datasets.members, ledger=datasets.member_events;
  const member = profiles.members.find(m=>m.member_id===boundMemberId);
  return Object.freeze({
    read(options={}) {
      // Never permit a chat/tool argument to override the application-bound member.
      if (Object.keys(options).some(k=>k!=='as_of')) return {status:'unauthorized',data:null};
      if (!member) return {status:'unauthorized',data:null};
      const asOf=options.as_of || profiles.meta.snapshot_at;
      if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(asOf) || !Number.isFinite(Date.parse(asOf))) return {status:'error',code:'invalid_as_of',data:null};
      if (Date.parse(asOf)>Date.parse(profiles.meta.snapshot_at)) return {status:'missing_data',code:'beyond_snapshot',data:null};
      const events=ledger.events.filter(e=>e.member_id===boundMemberId && Date.parse(e.occurred_at)<=Date.parse(asOf));
      if (!events.some(e=>e.event_type==='member_registered')) return {status:'missing_data',code:'not_registered_at_snapshot',data:null};
      const completed=events.filter(e=>e.event_type==='stay_completed');
      const today=dateOnly(asOf);
      const cancelled=new Set(events.filter(e=>e.event_type==='booking_cancelled').map(e=>e.details.order_id));
      const done=new Set(completed.map(e=>e.details.order_id));
      const booked=events.filter(e=>e.event_type==='stay_booked' && !cancelled.has(e.details.order_id) && !done.has(e.details.order_id));
      const upcoming=booked.filter(e=>e.details.check_in>today);
      const ongoing=booked.filter(e=>e.details.check_in<=today && e.details.check_out>today);
      const consent={personalization:'unknown',marketing:'unknown'};
      let declared={cities:null,brands:null,travel_purpose:null,budget_range:null};
      const issues=new Map();
      for(const e of events) {
        if(e.event_type==='consent_changed') consent[e.details.purpose]=e.details.status;
        if(e.event_type==='preference_declared') declared=copy(e.details);
        if(e.event_type==='service_issue_opened') issues.set(e.details.issue_id,e);
        if(e.event_type==='service_issue_resolved') issues.delete(e.details.issue_id);
      }
      const last=completed.map(e=>e.details.check_out).sort().at(-1)||null;
      const inferred={cities:frequencies(completed,'city'),brands:frequencies(completed,'brand'),travel_purpose:frequencies(completed,'travel_purpose')};
      const allowed=consent.personalization==='granted';
      return copy({status:'ok',data_mode:'simulated',kb_version:null,data_version:profiles.meta.version,
        observed_at:asOf,source_ids:events.map(e=>e.event_id),data:{
          member:{member_id:member.member_id,display_name:member.display_name,
            membership_tier:member.membership_tier,points_balance:null,is_simulated:true},
          consent,declared_preferences:declared,
          historical_preferences:inferred,
          usable_personalization:allowed?{cities:declared.cities??(inferred.cities.leaders.length?inferred.cities.leaders:null),
            brands:declared.brands??(inferred.brands.leaders.length?inferred.brands.leaders:null),
            travel_purpose:declared.travel_purpose??(inferred.travel_purpose.leaders.length===1?inferred.travel_purpose.leaders[0]:null),
            budget_range:declared.budget_range}:null,
          permissions:{may_personalize:allowed,may_present_personalized_marketing:allowed && consent.marketing==='granted'},
          facts:{completed_stay_count:completed.length,last_completed_check_out:last,
            days_since_last_completed_stay:last?days(today,last):null,
            completed_stays_last_180_days:completed.filter(e=>days(today,e.details.check_out)>=0 && days(today,e.details.check_out)<=180).length,
            upcoming_booking_ids:upcoming.map(e=>e.details.order_id),
            ongoing_booking_ids:ongoing.map(e=>e.details.order_id),
            unresolved_issue_ids:[...issues.keys()]},
          events,
          limitations:['仅包含模拟应用内记录，不能推断其他渠道无入住','画像与当前会话条件分开；当前明确条件优先','120天为示例事实，不是华住官方流失定义']
        }});
    }
  });
}
const api={createMemberContext};root.XiaohuaMemberContext=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;

})(globalThis);
