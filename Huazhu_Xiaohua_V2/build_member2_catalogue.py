"""Build a traceable Member 2 catalogue, separate from the demo's synthetic search data."""
import csv
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
OUT = PROJECT/'output/hotel-brand-data'
VERSION = 'member2-catalogue-1.0.0'
NS = {'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}

def extract(path, doc_id):
    with ZipFile(path) as z:
        body = ET.fromstring(z.read('word/document.xml')).find('w:body', NS)
        blocks=[]
        for index,b in enumerate(body):
            text=''.join(t.text or '' for t in b.findall('.//w:t',NS))
            if not text: continue
            block=dict(block_index=index, text=text)
            if b.tag.endswith('}tbl'):
                block['rows']=[[''.join(t.text or '' for t in c.findall('.//w:t',NS)) for c in row.findall('w:tc',NS)] for row in b.findall('w:tr',NS)]
            blocks.append(block)
    source=dict(doc_id=doc_id, title=path.name, source_file=str(path.relative_to(PROJECT)),
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(), source_url=None,
        verification_status='team_summary_pending_original', original_screenshots_verified=False,
        indexed_at='2026-12-03', collected_at=None, document_version='v2' if doc_id=='M2-V2' else 'legacy')
    return source, blocks

def build():
    sources, extracts={},{}
    for key,path in [('M2-V2',PROJECT/'MKT6013_procedure_documents/MKT6013 CRM Project 2 Plan-v2.docx'),
                     ('M2-OLD',ROOT/'inputs/MKT6013 CRM Project 2 Plan member 2.docx')]:
        sources[key],extracts[key]=extract(path,key)
    blocks=extracts['M2-V2']
    def find(text, doc='M2-V2'):
        return next(b for b in extracts[doc] if b['text'].startswith(text))
    def ref(block, section, row=None, column=None, doc='M2-V2'):
        locator=f'§{section} / body block {block["block_index"]} (zero-based)'
        quote=block['text']
        if row is not None:
            locator+=f' / row {row}'
            quote=' | '.join(block['rows'][row-1])
            if column is not None:
                locator+=f' / column {column}'
                quote=block['rows'][row-1][column-1]
        return dict(doc_id=doc,source_file=sources[doc]['source_file'],source_locator=locator,
                    source_quote=quote,source_url=None,verification_status='team_summary_pending_original')
    brand_table=next(b for b in blocks if 'rows' in b and b['rows'][0][0]=='Segment')
    names=[['HanTing','Hi Inn','Ni Hao','Ibis'],['JI','Orange','Starway'],
        ['Crystal Orange','Mercure','Madison','IntercityHotel','Manxin'],
        ['Blossom House','Steigenberger','Joya','Song Hotels'],['CJIA','Suisse Place','Citadines']]
    aliases={'HanTing':'汉庭','JI':'全季','Orange':'桔子'}
    brands=[]
    for row, group in enumerate(names,2):
        cells=brand_table['rows'][row-1]
        for name in group:
            assert name in cells[2], f'missing source brand {name}'
            brands.append(dict(brand_id='m2-brand-'+name.lower().replace(' ','-'),brand_name=name,
                brand_name_zh=aliases.get(name),segment=cells[0],positioning=cells[3],
                positioning_status='team_interpretation',facilities=None,city=None,district=None,
                collected_at=None,data_mode='historical_observation',source_refs=[ref(brand_table,'2.1',row)],
                verification_status='team_summary_pending_original'))
    scenario=find('Simulated Test Scenario:')
    booking=next(b for b in blocks if 'rows' in b and b['rows'][0][0]=='Step')
    services=next(b for b in blocks if 'rows' in b and b['rows'][0][0]=='Brand')
    condition=dict(city='深圳',district='福田',check_in='2026-12-11',check_out='2026-12-12',
        nights=1,adults=1,rooms=None,budget_min=None,budget_max=350,
        budget_unit=None,membership_tier='星会员',channel='WeChat Mini-Program',room_type=None,
        scenario_kind='team_simulated_search_observed_in_app',source_refs=[ref(scenario,'2.2')])
    # Budget unit, rooms and room type are not explicit in Member 2's scenario.
    observed='2026-11-29'
    base=dict(city='深圳',collected_at=observed,data_mode='historical_observation',
        source_url=None,official_property_id=None,full_property_name=None,
        verification_status='team_summary_pending_original',current_availability=None,
        executable_cancellation_policy=None)
    hotels=[
      dict(base,hotel_id='hist-huaqiangbei',brand_id='m2-brand-hanting',display_name='HanTing Huaqiangbei（汉庭华强北样本）',
        district='福田',location_description='Shennan Middle Road, Futian',location_complete=False,
        facilities=['前台','自助洗衣','行李寄存','快递服务','大堂吧','停车'],
        facility_limitations='资料列出服务；费用、开放时间和当前可用性未知。',
        source_refs=[ref(services,'2.6',3)],screenshot_ids=['S03'],
        cancellation_observation=dict(text='free cancellation until 18:00',date=None,room_type=None,
            limitations='未收录截止日期、房型、价型和完整条款，不可作为当前退改承诺',source_refs=[ref(booking,'2.2',5)])),
      dict(base,hotel_id='hist-huazhong',brand_id='m2-brand-hanting',display_name='HanTing Huazhong Park（资料名称）',
        district='福田',location_description=None,location_complete=False,facilities=None,
        facility_limitations='未提供此门店设施，不将其他汉庭门店的设施移植过来。',
        source_refs=[ref(booking,'2.2',4)],screenshot_ids=['S02e–g（资料集合，单店对应待补）'],cancellation_observation=None),
      dict(base,hotel_id='m2-sample-ji-hehua',brand_id='m2-brand-ji',display_name='全季／平湖禾花地铁附近样本（完整店名未知）',
        district=None,location_description='Hehua metro, Pinghu (outside Futian)',location_complete=False,
        facilities=['免费停车','行李寄存','打包早餐'],
        facility_limitations='打包早餐不等于会员免费早餐；地铁距离未知。',
        source_refs=[ref(services,'2.6',2)],screenshot_ids=['S02g'],cancellation_observation=None),
      dict(base,hotel_id='m2-sample-orange-shanglilang',brand_id='m2-brand-orange',display_name='桔子／布吉上李朗地铁附近样本（完整店名未知）',
        district=None,location_description='Shangli Lang metro, Buji area (outside Futian)',location_complete=False,
        facilities=['免费停车','打包早餐','免费橙汁'],
        facility_limitations='打包早餐不等于会员免费早餐；未推断行政区或地铁距离。',
        source_refs=[ref(services,'2.6',4)],screenshot_ids=['S02f'],cancellation_observation=None)
    ]
    prices=[]
    for hid,amount,kind,row,screens in [
        ('hist-huaqiangbei',362,'星会员价（结果页显示）',4,['S02e–g']),
        ('hist-huaqiangbei',369,'门市价（结果页对照）',4,['S02e–g']),
        ('hist-huaqiangbei',361.62,'星会员价（会员提示）',6,['S04','S04S05a']),
        ('hist-huazhong',308,'提前购价',4,['S02e–g']),
        ('hist-huazhong',349,'门市价（对照）',4,['S02e–g'])]:
        prices.append(dict(price_id=f'M2-PRICE-{len(prices)+1:03}',hotel_id=hid,amount=amount,currency='CNY',
            price_unit=None,price_type=kind,observed_at=observed,collected_at=observed,
            data_mode='historical_observation',query_conditions=condition,
            source_refs=[ref(booking,'2.2',row)],screenshot_ids=screens,
            verification_status='team_summary_pending_original',effective_from=None,effective_to=None,
            limitations='一晚搜索场景中的历史展示价；资料未明确计价单位、房型、税费及完整价型条款，不可作为实时可订报价。'))
    old_services=next(b for b in extracts['M2-OLD'] if 'rows' in b and b['rows'][0][0]=='Brand')
    conflicts=[]
    for cid,hid,oldrow,newrow in [('M2-LOC-001','m2-sample-ji-hehua',2,2),('M2-LOC-002','m2-sample-orange-shanglilang',4,4)]:
        conflicts.append(dict(conflict_id=cid,hotel_id=hid,topic='sample_location',status='unresolved_sample_identity',
            old_source=ref(old_services,'2.6',oldrow,doc='M2-OLD'),new_source=ref(services,'2.6',newrow),
            handling='当前目录使用 v2 样本描述；旧版仅作版本记录。缺完整店名，无法确认是同店纠错还是换了样本，不认定替代关系已核验。'))
    conflicts.append(dict(conflict_id='M2-PRICE-ROUNDING',hotel_id='hist-huaqiangbei',topic='display_price_precision',
        status='relationship_unverified',old_source=ref(booking,'2.2',4),new_source=ref(booking,'2.2',6),
        handling='362 与 361.62 分开保留为不同页面观察；可能是显示精度差异，但原截图未核验，不能直接认定。'))
    aggregate=dict(observation_id='M2-SEARCH-001',query_conditions=condition,observed_at=observed,
        result_count_reported=4,within_budget_count_reported=3,reported_price_range_cny=[297,362],
        identifiable_priced_hotel_ids=['hist-huaqiangbei','hist-huazhong'],
        data_mode='historical_observation',source_refs=[ref(scenario,'2.2'),ref(booking,'2.2',4)],
        limitations='资料只点名两家；297 元未绑定明确门店，不新增匿名候选凑足四家。三家预算内仅为报告值，不代表目录可重建全部结果。')
    data=dict(meta=dict(version=VERSION,built_on='2026-12-03',data_mode='historical_observation',
        description='成员2研究摘要结构化；未核验官方原件，不含模拟酒店，不是实时目录'),
        sources=list(sources.values()),brands=brands,hotels=hotels,price_observations=prices,
        search_observations=[aggregate],conflicts=conflicts,
        handover_required=['19个品牌的官方品牌资料链接与采集日期','4个样本完整门店名、官方门店ID与地址',
            'S02e–g、S03、S04、S04S05a原截图及各价型对应','E编号到原始URL/截图/采集日期的对应表',
            '价格房型、房间数、计价单位、税费、退改与早餐条件','旧版与v2全季、桔子样本位置变化的说明'])
    OUT.mkdir(parents=True,exist_ok=True)
    def dump(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    dump(ROOT/'data/member2-catalogue.json',data)
    dump(OUT/'成员2资料原文索引.json',dict(sources=list(sources.values()),extracts=extracts))
    def csvout(name,headers,rows):
        with (OUT/name).open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.writer(f);w.writerow(headers);w.writerows(rows)
    csvout('品牌目录.csv',['brand_id','品牌','中文名（资料明确提供）','定位分层','适用情景（团队解读）','采集日期','来源文件','文档位置','核验状态'],
        [[b['brand_id'],b['brand_name'],b['brand_name_zh'],b['segment'],b['positioning'],b['collected_at'],b['source_refs'][0]['source_file'],b['source_refs'][0]['source_locator'],b['verification_status']] for b in brands])
    csvout('酒店目录.csv',['hotel_id','资料名称','brand_id','城市','区域','位置描述','设施（资料记载）','采集日期','官方资料链接','本地资料文件','文档位置','核验状态'],
        [[h['hotel_id'],h['display_name'],h['brand_id'],h['city'],h['district'],h['location_description'],'、'.join(h['facilities'] or []),h['collected_at'],h['source_url'],h['source_refs'][0]['source_file'],h['source_refs'][0]['source_locator'],h['verification_status']] for h in hotels])
    csvout('历史价格观察.csv',['price_id','hotel_id','金额CNY','价型','价格单位','采集日','入住','离店','成人数','房间数','查询预算上限','预算单位','会员等级','查询区域','渠道','房型','来源文件','文档位置','数据模式'],
        [[p['price_id'],p['hotel_id'],p['amount'],p['price_type'],p['price_unit'],p['collected_at'],condition['check_in'],condition['check_out'],condition['adults'],condition['rooms'],condition['budget_max'],condition['budget_unit'],condition['membership_tier'],condition['district'],condition['channel'],condition['room_type'],p['source_refs'][0]['source_file'],p['source_refs'][0]['source_locator'],p['data_mode']] for p in prices])
    lines=['# 成员2酒店／品牌目录数据集','',f'版本：{VERSION}。19 个品牌、4 个酒店样本、5 条历史价格、1 条结果集观察、3 条差异记录。','',
        '依据实际读取的 Plan-v2 §2.1、2.2、2.6，并与旧版 §2.6 对照。所有记录均为团队研究摘要，官方链接和截图原件尚未核验。E/S 编号仅作索引。','',
        '|酒店内部ID|资料名称|城市／区域|设施记载|历史价格CNY|','|---|---|---|---|---|']
    for h in hotels:
        pp='；'.join(f'{p["amount"]}（{p["price_type"]}）' for p in prices if p['hotel_id']==h['hotel_id']) or '未提供'
        lines.append('|'+ '|'.join([h['hotel_id'],h['display_name'],h['city']+'／'+(h['district'] or '行政区未知'), '、'.join(h['facilities'] or []) or '未提供',pp])+'|')
    lines+=['','价格共同条件：2026-11-29 采集，2026-12-11 至 12-12，一晚、1成人、星会员、深圳福田、预算上限350元；房间数、预算单位、房型、价格单位未明确，均为 null。查询渠道为微信小程序。历史价不可表示当前可订价。','',
        '全季、桔子样本仅有地铁／片区描述，明确在福田外；不推断行政区、不编造店名或步行距离。品牌定位为团队解读，不能保证每家店都具有某设施。','',
        '旧版全季写福田 Fuhua Road，v2 写平湖禾花；旧版桔子写南山 Dongbin Road，v2 写布吉上李朗。无法确定是否同店，均保留差异。362与361.62亦单独保留，不未经核验合并。','',
        '资料报告4个福田结果、3个预算内，但仅点名两家，不补造其他酒店。华强北“18:00前免费取消”缺日期、房型、价型和完整条件，只保留原始观察，不生成可执行退改承诺。','',
        '现有 Demo 的 data/hotels.json 含模拟候选，旧目录未被覆盖。V2.2已通过search_member2_catalogue接入聊天和资料目录模式，仍不提供当前报价或预算满足保证。','',
        '## 待Member 2补充','']+['- '+x for x in data['handover_required']]
    (OUT/'酒店品牌数据集说明.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(f'Built {len(brands)} brands, {len(hotels)} hotel samples, {len(prices)} prices, {len(conflicts)} differences')

if __name__=='__main__':build()
