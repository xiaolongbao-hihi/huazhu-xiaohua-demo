'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{Session}=require('../src/core.js');
test('unknown specific benefit does not fall back to an unrelated benefits overview',()=>{const s=new Session({member_id:'SIM-M001'});const r=s.turn('金会员的宠物权益是什么？');a.equal(r.kind,'handover');a.equal(r.result.data.status,'摘要已生成，尚未提交');a.equal(r.result.data.document_records.length,0);});
test('generic member benefits overview remains available with source checks',()=>{const s=new Session({member_id:'SIM-M001'});const r=s.turn('金会员有哪些权益？');a.equal(r.kind,'benefits');a.ok(r.result.data.chunks.length);a.ok(r.result.source_ids.length);});
