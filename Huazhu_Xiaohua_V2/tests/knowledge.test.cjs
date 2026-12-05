const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {Session,DATA}=require('../src/core.js');
const make=()=>new Session({clock:()=> '2026-12-03'});
test('all knowledge records carry original quotes, locators and pending labels',()=>{
 const records=DATA.client_knowledge.records;
 a.equal(records.length,36);
 a.deepEqual([...new Set(records.map(r=>r.section))].sort(),['2.1','2.2','2.3','2.4','2.5','2.6','2.7']);
 for(const r of records){a.ok(r.source_quote);a.ok(r.source_locator);a.equal(r.verification_status,'team_summary_pending_original');}
});
test('archived source matches manifest hash',{skip:!fs.existsSync(path.join(__dirname,'..',DATA.client_knowledge.source.file)) ? 'Team source Word excluded from public demo; original hash verification not executed' : false},()=>{
 const src=DATA.client_knowledge.source;
 const bytes=fs.readFileSync(path.join(__dirname,'..',src.file));
 a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),src.sha256);
});
test('points guidance needs no tier and does not fabricate catalogue or balances',()=>{
 const r=make().turn('积分能换什么');a.equal(r.kind,'knowledge');
 a.equal(r.result.data.records[0].chunk_id,'points-guide');
 a.match(r.result.data.records[0].answer_zh,/没有列出完整兑换目录/);
 a.equal(r.result.data.authoritative,false);
});
test('expiry missing data is explicit',()=>a.match(make().turn('积分有效期多久').result.data.records[0].answer_zh,/没有列出/));
test('brand mapping is available without asking for travel dates',()=>{
 const r=make().turn('全季和桔子的品牌区别');a.equal(r.kind,'catalogue');
 a.equal(r.result.data.brands.length,2);
 a.ok(r.result.data.brands.every(b=>b.positioning_status==='team_interpretation'));
 a.ok(r.result.data.brands.every(b=>b.source_refs[0].source_quote));
});
test('store services retain property scope',()=>{
 const r=make().turn('华强北有洗衣吗');a.equal(r.kind,'catalogue');
 a.equal(r.result.data.hotels.length,1);
 a.equal(r.result.data.hotels[0].hotel_id,'hist-huaqiangbei');
 a.ok(r.result.data.hotels[0].facilities.includes('自助洗衣'));
 a.equal(r.result.data.current_quote_available,false);
});
test('unsupported brand is not guessed',()=>a.equal(make().turn('万豪品牌介绍').kind,'handover'));
test('campaign price cannot become a live offer',()=>{
 const r=make().turn('149元两晚券');a.equal(r.kind,'knowledge');
 a.ok(r.result.data.records.some(x=>x.evidence_type==='historical_campaign'));
 a.ok(r.result.data.records.every(x=>/历史|当前|购买前/.test(x.answer_zh)));
});
test('research tool excludes developer-only findings',()=>{
 const r=make().call('retrieve_client_knowledge',{query:'价格筛选 客服测试'});
 a.equal(r.status,'no_match');
});
test('future-dated research rule is not returned',()=>{
 const data=structuredClone(DATA);data.client_knowledge.records.find(x=>x.chunk_id==='points-guide').effective_from='2027-01-01';
 const r=new Session({data,clock:()=> '2026-12-03'}).call('retrieve_client_knowledge',{query:'积分余额'});
 a.equal(r.status,'no_match');
});
test('membership source conditions are topic specific',()=>{
 a.match(DATA.kb.find(x=>x.chunk_id==='v2-discount-1').eligibility,/移动端提前预订/);
 a.match(DATA.kb.find(x=>x.chunk_id==='v2-points-3').eligibility,/本人入住/);
 a.match(DATA.kb.find(x=>x.chunk_id==='v2-checkout-1').eligibility,/左项/);
 a.match(DATA.kb.find(x=>x.chunk_id==='v2-extra-3').eligibility,/不是现金房价/);
 a.equal(DATA.kb.find(x=>x.chunk_id==='old-points-1').effective_from,null);
});
test('retrieval timeout produces no knowledge answer',()=>{
 const s=make();s.faults.retrieve_client_knowledge='timeout';a.equal(s.turn('积分能换什么').kind,'handover');
});
test('general tier benefits retrieve all eight topics',()=>{
 const r=make().turn('金会员有哪些权益');a.equal(r.kind,'benefits');a.equal(r.result.data.chunks.length,8);
});
test('points room benefit is separated from points accrual and tier upgrade',()=>{
 const r=make().turn('金会员积分房有哪些权益');a.equal(r.kind,'benefits');a.deepEqual(r.result.data.chunks.map(x=>x.topic),['extra']);
});
test('research provenance carries into human handover',()=>{
 const s=make();s.turn('积分能换什么');const r=s.turn('请转人工');a.equal(r.kind,'handover');
 a.equal(r.result.data.document_records[0].source_id,'points-guide');a.equal(r.result.data.status,'摘要已生成，尚未提交');
});
