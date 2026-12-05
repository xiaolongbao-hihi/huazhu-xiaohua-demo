'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const {createMemberContext}=require('../src/member-context.cjs');
const read=n=>createMemberContext(`SIM-M00${n}`).read();
test('example: exactly 120 days, four completed stays, Shanghai and JI',()=>{
  const r=read(1); a.equal(r.status,'ok');a.equal(r.data_mode,'simulated');
  a.equal(r.data.facts.days_since_last_completed_stay,120);a.equal(r.data.facts.completed_stay_count,4);
  a.deepEqual(r.data.usable_personalization.cities,['上海']);a.deepEqual(r.data.usable_personalization.brands,['全季']);
  a.equal(r.data.usable_personalization.travel_purpose,'business');
});
test('recently active member has a 7 day gap',()=>a.equal(read(2).data.facts.days_since_last_completed_stay,7));
test('new member has unknown history, tier, points and preferences',()=>{
  const d=read(3).data;a.equal(d.facts.completed_stay_count,0);a.equal(d.facts.days_since_last_completed_stay,null);
  a.equal(d.member.membership_tier,null);a.equal(d.member.points_balance,null);a.equal(d.usable_personalization.cities,null);
});
test('explicit preference takes priority over historical frequency',()=>{
  const d=read(4).data;a.deepEqual(d.historical_preferences.cities.leaders,['杭州']);
  a.deepEqual(d.usable_personalization.cities,['成都']);a.deepEqual(d.usable_personalization.budget_range,{min:350,max:500,currency:'CNY',unit:'per_room_night'});
});
test('marketing refusal blocks personalized marketing',()=>{
  const d=read(5).data;a.equal(d.consent.marketing,'denied');a.equal(d.permissions.may_present_personalized_marketing,false);
});
test('unknown consent is not authorization',()=>{
  const d=read(6).data;a.equal(d.consent.marketing,'unknown');a.equal(d.permissions.may_personalize,false);
  a.equal(d.usable_personalization,null);a.equal(d.permissions.may_present_personalized_marketing,false);
});
test('future booking is separate from completed stay gap',()=>{
  const d=read(7).data;a.equal(d.facts.days_since_last_completed_stay,120);
  a.equal(d.facts.completed_stay_count,4);a.deepEqual(d.facts.upcoming_booking_ids,['SIM-FUTURE-001']);
});
test('withdrawal and service dispute remain visible; cancelled order excluded',()=>{
  const d=read(8).data;a.equal(d.consent.marketing,'withdrawn');a.equal(d.permissions.may_present_personalized_marketing,false);
  a.deepEqual(d.facts.unresolved_issue_ids,['SIM-ISSUE-001']);a.deepEqual(d.facts.upcoming_booking_ids,[]);
  a.equal(d.facts.completed_stay_count,1);
});
test('bound identities cannot be overridden by read arguments',()=>{
  const c=createMemberContext('SIM-M001');a.equal(c.read({member_id:'SIM-M002'}).status,'unauthorized');
  a.ok(c.read().data.events.every(e=>e.member_id==='SIM-M001'));
});
test('unknown identity returns no member data',()=>a.deepEqual(createMemberContext('other').read(),{status:'unauthorized',data:null}));
test('returned objects cannot mutate repository',()=>{
  const r=read(1);r.data.events.length=0;r.data.usable_personalization.cities[0]='北京';
  a.deepEqual(read(1).data.usable_personalization.cities,['上海']);a.ok(read(1).data.events.length>0);
});
test('historical replay omits future events and future preference declarations',()=>{
  const d=createMemberContext('SIM-M004').read({as_of:'2026-11-20T12:00:00+08:00'}).data;
  a.equal(d.declared_preferences.cities,null);a.deepEqual(d.usable_personalization.cities,['杭州']);
  const e=createMemberContext('SIM-M008').read({as_of:'2026-11-30T12:00:00+08:00'}).data;
  a.equal(e.consent.marketing,'granted');
});
test('invalid time and dates beyond dataset snapshot are rejected',()=>{
  const c=createMemberContext('SIM-M001');a.equal(c.read({as_of:'bad'}).status,'error');
  a.equal(c.read({as_of:'2026-12-04T12:00:00+08:00'}).status,'missing_data');
});
test('pre-registration replay returns missing data',()=>a.equal(createMemberContext('SIM-M003').read({as_of:'2026-11-01T12:00:00+08:00'}).status,'missing_data'));
test('Shanghai calendar date controls inactivity even for UTC timestamp',()=>{
  const d=createMemberContext('SIM-M001').read({as_of:'2026-12-02T17:00:00Z'}).data;
  a.equal(d.facts.days_since_last_completed_stay,120);
});
test('every derived history claim has event references',()=>{
  const r=read(1);const ids=new Set(r.source_ids);
  a.ok(r.data.historical_preferences.brands.source_event_ids.length===4);
  a.ok(r.data.historical_preferences.brands.source_event_ids.every(id=>ids.has(id)));
});

test('declared budget range has explicit currency and per room night units',()=>{
  a.deepEqual(read(1).data.usable_personalization.budget_range,{min:300,max:450,currency:'CNY',unit:'per_room_night'});
});
test('missing budget is null rather than inferred from payments or tier',()=>{
  a.equal(read(3).data.declared_preferences.budget_range,null);
  a.equal(read(6).data.declared_preferences.budget_range,null);
});
test('budget declaration is not leaked into earlier snapshots',()=>{
  const d=createMemberContext('SIM-M001').read({as_of:'2026-11-29T12:00:00+08:00'}).data;
  a.equal(d.usable_personalization.budget_range,null);
});
