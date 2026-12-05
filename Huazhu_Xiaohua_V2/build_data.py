from pathlib import Path
from docx import Document
import json
R=Path(__file__).resolve().parent
new=Document(R/'inputs/MKT6013 CRM Project 2 Plan-v2.docx');old=Document(R/'inputs/MKT6013 CRM Project 2 Plan member 2.docx')
rows=new.tables[6].rows;tiers=['星会员','银会员','金会员','铂金会员'];topics={1:'join',2:'upgrade',3:'retain',4:'discount',5:'points',6:'breakfast',7:'checkout',8:'extra'}
kb=[]
for n,topic in topics.items():
 for col,tier in enumerate(tiers,1):
  val=rows[n].cells[col].text
  kb.append(dict(doc_id='M2-V2',chunk_id=f'v2-{topic}-{col}',topic=topic,membership_tier=tier,rule_text=rows[n].cells[0].text+': '+val,value=val,eligibility='需确认预订渠道、本人入住与适用门店；移动端提前预订折扣仅适用相应房价类型。',restrictions='权益可能因门店而异；不保证实时房态或门店执行。',booking_channel=None,applicable_brands_or_properties=None,source_title='Member 2 v2研究摘要（转述个人会员手册）',source_url_or_file='MKT6013 CRM Project 2 Plan-v2.docx',source_locator=f'§2.7 / table 7 / row {n+1} / {tier}',evidence_id=['E34','E35','E36','E37'],collected_at=None,effective_from='2026-11-04',effective_to=None,version='team-v2',verification_status='team_summary_pending_original',verified_by=None,supersedes=None,conflict_group=f'{tier}:{topic}'))
for topic,needle in [('points_posting','Room points credit'),('points_eligibility','Restrictions: Room points'),('tier_activation','Tier upgrades take')]:
 p=next((p.text for p in new.paragraphs if needle in p.text),'')
 kb.append({**kb[0],'chunk_id':topic,'topic':topic,'membership_tier':None,'rule_text':p,'value':p,'source_locator':'§2.7 / paragraph beginning '+needle,'conflict_group':topic})
# Older table intentionally retained as a separate, unverified legacy source.
table=next(t for t in old.tables if t.rows[0].cells[0].text=='Tier')
for i,r in enumerate(table.rows[1:]):
 tier=r.cells[0].text.split('(')[0].strip();mapping={'Star':'星会员','Silver':'银会员','Gold':'金会员','Platinum':'铂金会员'}
 if tier not in mapping:continue
 for topic,col in [('points',2),('checkout',4),('join',1)]:
  kb.append({**kb[0],'doc_id':'M2-OLD','chunk_id':f'old-{topic}-{i}','topic':topic,'membership_tier':mapping[tier],'rule_text':r.cells[col].text,'value':r.cells[col].text,'source_title':'Member 2旧版帮助页研究摘要','source_url_or_file':'MKT6013 CRM Project 2 Plan member 2.docx','source_locator':f'§2.7 / membership table / {mapping[tier]} / {topic}','effective_from':None,'version':'legacy-summary','verification_status':'historical_rule_pending_original','conflict_group':f'{mapping[tier]}:{topic}'})
hotels=[dict(hotel_id='hist-huazhong',title='汉庭 · 深圳华中公园店',city='深圳',district='福田',price=308,price_type='提前购价',data_mode='historical_observation',check_in='2026-12-11',check_out='2026-12-12',membership_tier='星会员',observed_at='2026-11-29',features=[],source_ids=['M2-V2-HOTEL'],source_locator='Member 2 v2 §2.2 results / Member 5 §4.3',verification_status='team_summary_pending_original',cancel_policy=None),dict(hotel_id='hist-huaqiangbei',title='汉庭 · 深圳华强北店',city='深圳',district='福田',price=361.62,price_type='星会员价',data_mode='historical_observation',check_in='2026-12-11',check_out='2026-12-12',membership_tier='星会员',observed_at='2026-11-29',features=['自助洗衣','行李寄存','停车'],source_ids=['M2-V2-HOTEL'],source_locator='Member 2 v2 §2.2、§2.6',verification_status='team_summary_pending_original',cancel_policy=None)]
for i,(brand,theme,price,feat) in enumerate([('全季','地铁便捷型',328,['地铁步行约5分钟（模拟）']),('汉庭','餐饮便利型',298,['周边餐饮集中（模拟）']),('桔子','公园休闲型',348,['公园步行约8分钟（模拟）'])]):
 hotels.append(dict(hotel_id=f'sim-{i}',title=brand+' · '+theme,city='深圳',district='福田',price=price,price_type='模拟每间每晚价',data_mode='simulated',check_in=None,check_out=None,membership_tier=None,observed_at=None,features=feat,source_ids=['SIM-CATALOGUE-V2'],source_locator=f'data/hotels.json / sim-{i}',verification_status='simulated',cancel_policy=None))
for name,data in [('kb',kb),('hotels',hotels)]: (R/'data'/f'{name}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
(R/'src/data.js').write_text('globalThis.XIAOHUA_DATA='+json.dumps({'kb':kb,'hotels':hotels,'version':'2.0.0'},ensure_ascii=False)+';')
print('KB',len(kb),'Hotels',len(hotels))
# Member 2 research KB is rebuilt last so legacy extraction cannot overwrite its governance.
from build_knowledge import build as build_knowledge
build_knowledge()
