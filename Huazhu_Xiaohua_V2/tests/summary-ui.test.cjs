const {test}=require('node:test');const a=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const {Session}=require('../src/core.js');
const code=fs.readFileSync(require('node:path').join(__dirname,'../src/v2.js'),'utf8').split('\nroute=function')[0];
function setup(){const ctx={Xiaohua:{Session},renderAgent(){},esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))};vm.createContext(ctx);vm.runInContext(code+'\nglobalThis.ui={conditions,output,agentSession};',ctx);return ctx.ui;}
test('empty state produces no summary or invented zero',()=>{const u=setup();a.equal(u.conditions(u.agentSession.context),'');});
test('partial summary shows only confirmed city and district',()=>{const s=setup().conditions({city:'深圳',district_or_landmark:'福田'});a.match(s,/深圳 · 福田/);a.doesNotMatch(s,/待补|未提供|预算|入住：|离店：/);});
test('upper budget is natural and not a zero-based range',()=>{const s=setup().conditions({budget_min:0,budget_max:350,budget_unit:'per_room_night'});a.match(s,/每晚 ¥350以内/);a.doesNotMatch(s,/0–/);});
test('budget range and total units preserved',()=>{const f=setup().conditions;a.match(f({budget_min:300,budget_max:500}),/每晚 ¥300–500/);a.match(f({budget_max:1000,budget_unit:'total'}),/总预算 ¥1000以内/);});
test('unknown budget is omitted even if default lower bound is zero',()=>a.equal(setup().conditions({budget_min:0,budget_max:null}),''));
test('hotel and membership clarification replies do not include booking cards',()=>{const u=setup();for(const field of ['city','check_in','budget_max','membership_tier']){const h=u.output({kind:'ask',field,text:'请补充信息'});a.doesNotMatch(h,/trip-summary|待补|等级未提供/);a.match(h,/请补充信息/);}});
test('result replies still show confirmed booking requirements',()=>{const u=setup();Object.assign(u.agentSession.context,{city:'深圳',district_or_landmark:'福田',budget_max:350});const h=u.output({kind:'hotels',result:{status:'no_match'}});a.match(h,/本次入住需求/);a.match(h,/深圳 · 福田/);});
test('confirmed values remain escaped',()=>a.doesNotMatch(setup().conditions({city:'<script>alert(1)</script>'}),/<script>/));
