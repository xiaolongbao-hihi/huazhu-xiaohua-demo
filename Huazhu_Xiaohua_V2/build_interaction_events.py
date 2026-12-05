"""Standardize synthetic events without changing the underlying member ledger."""
import csv
import hashlib
import json
from collections import Counter
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent/'output/interaction-data'
VERSION='interaction-events-1.0.0'
TYPES=['member_registered','consent_changed','preference_declared','stay_booked','booking_cancelled',
       'stay_completed','service_issue_opened','service_issue_resolved','hotel_viewed',
       'benefit_question','stay_feedback','marketing_feedback']
LABELS=dict(zip(TYPES,['注册','授权变更','偏好声明','模拟预订','取消预订','完成入住','服务问题开启',
    '服务问题解决','浏览酒店','权益咨询','入住反馈','营销偏好反馈']))

def load(name):return json.loads((ROOT/'data'/name).read_text())
def write(path,data):path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def build():
    ledger=load('member-events.json');fixtures=load('interaction-fixtures.json')
    records=[]
    for name,source,tag in [('member-events.json',ledger,'simulated_member_ledger'),
                            ('interaction-fixtures.json',fixtures,'simulated_interaction_fixture')]:
        sha=hashlib.sha256((ROOT/'data'/name).read_bytes()).hexdigest()
        for index,e in enumerate(source['events']):
            d=json.loads(json.dumps(e['details']));brand=d.get('brand');feedback=None
            if e['event_type']=='preference_declared' and d.get('brands') and len(d['brands'])==1:
                brand=d['brands'][0]
            if e['event_type']=='stay_feedback':
                assert d.pop('related_completed_member_id')==e['member_id']
                assert d.pop('select_completed_stay')=='latest'
                prior=[s for s in ledger['events'] if s['member_id']==e['member_id'] and
                       s['event_type']=='stay_completed' and s['occurred_at']<=e['occurred_at']]
                stay=max(prior,key=lambda s:s['occurred_at'])
                brand=stay['details']['brand'];d['related_order_id']=stay['details']['order_id']
                d['related_event_id']=stay['event_id']
            if d.get('user_statement') is not None:
                feedback=dict(kind=d.get('feedback_kind') or ('question' if e['event_type']=='benefit_question'
                    else 'service_report' if e['event_type']=='service_issue_opened' else 'stated_intent'),
                    text=d['user_statement'],rating=d.get('rating'))
            if e['event_type']=='service_issue_opened':
                # This sample has exactly one prior completed stay; do not infer a disputed property.
                brand=None
            consumption=None
            if e['event_type']=='stay_completed' and d.get('amount_paid_cny') is not None:
                consumption=dict(amount=d['amount_paid_cny'],currency='CNY',basis='completed_stay_total')
            records.append(dict(event_id=e['event_id'],member_id=e['member_id'],event_type=e['event_type'],
                event_date=datetime.fromisoformat(e['occurred_at']).astimezone(ZoneInfo('Asia/Shanghai')).date().isoformat(),
                occurred_at=e['occurred_at'],brand=brand,simulated_consumption=consumption,feedback=feedback,
                source_tag=tag,source_ref=dict(source_file='data/'+name,json_pointer=f'/events/{index}',
                    source_event_id=e['event_id'],sha256=sha),context=d,
                data_mode='simulated',is_simulated=True,version=VERSION))
    records.sort(key=lambda e:(e['occurred_at'],e['event_id']))
    data=dict(meta=dict(version=VERSION,snapshot_at=ledger['meta']['snapshot_at'],timezone='Asia/Shanghai',
        data_mode='simulated',base_member_version=ledger['meta']['version'],
        definition_file='docs/INTERACTION_EVENT_DEFINITION.md',
        description='课堂合成事件，来源分层；非真实会员或营销日志'),events=records)
    write(ROOT/'data/interaction-events.json',data)
    nullable_text={'type':['string','null']}
    schema={'$schema':'https://json-schema.org/draft/2020-12/schema','type':'object',
      'required':['meta','events'],'additionalProperties':False,'properties':{
      'meta':{'type':'object','required':['version','snapshot_at','timezone','data_mode'],
          'properties':{'version':{'const':VERSION},'snapshot_at':{'type':'string','format':'date-time'},
              'timezone':{'const':'Asia/Shanghai'},'data_mode':{'const':'simulated'}}},
      'events':{'type':'array','items':{'type':'object','additionalProperties':False,
        'required':list(records[0]),'properties':{
        'event_id':{'type':'string','pattern':'^(EV-[0-9]{4}|IX-[0-9]{3})$'},
        'member_id':{'type':'string','pattern':'^SIM-M[0-9]{3}$'},'event_type':{'enum':TYPES},
        'event_date':{'type':'string','format':'date'},'occurred_at':{'type':'string','format':'date-time'},
        'brand':nullable_text,'simulated_consumption':{'oneOf':[{'type':'null'},{'type':'object',
            'required':['amount','currency','basis'],'additionalProperties':False,
            'properties':{'amount':{'type':'number','minimum':0},'currency':{'const':'CNY'},'basis':{'const':'completed_stay_total'}}}]},
        'feedback':{'oneOf':[{'type':'null'},{'type':'object','additionalProperties':False,
            'required':['kind','text','rating'],'properties':{'kind':{'enum':['stay_experience','marketing_preference','question','service_report','stated_intent']},
            'text':{'type':'string','minLength':1},'rating':{'type':['integer','null'],'minimum':1,'maximum':5}}}]},
        'source_tag':{'enum':['simulated_member_ledger','simulated_interaction_fixture']},
        'source_ref':{'type':'object','additionalProperties':False,'required':['source_file','json_pointer','source_event_id','sha256'],
            'properties':{'source_file':{'enum':['data/member-events.json','data/interaction-fixtures.json']},
                'json_pointer':{'type':'string','pattern':'^/events/[0-9]+$'},'source_event_id':{'type':'string'},
                'sha256':{'type':'string','pattern':'^[0-9a-f]{64}$'}}},
        'context':{'type':'object'},'data_mode':{'const':'simulated'},'is_simulated':{'const':True},'version':{'const':VERSION}},
        'allOf':[{'if':{'properties':{'event_type':{'not':{'const':'stay_completed'}}}},
            'then':{'properties':{'simulated_consumption':{'type':'null'}}}}]}}}}
    write(ROOT/'data/interaction-events.schema.json',schema)
    OUT.mkdir(parents=True,exist_ok=True)
    with (OUT/'模拟互动事件.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(['event_id','member_id','事件类型','日期（上海）','品牌','模拟消费CNY（整次入住）','明确反馈或提问','评分','来源标签','来源文件','JSON位置'])
        for e in records:
            c=e['simulated_consumption'];fb=e['feedback']
            w.writerow([e['event_id'],e['member_id'],LABELS[e['event_type']],e['event_date'],e['brand'],
                c['amount'] if c else None,fb['text'] if fb else None,fb['rating'] if fb else None,
                e['source_tag'],e['source_ref']['source_file'],e['source_ref']['json_pointer']])
    counts=Counter(e['event_type'] for e in records)
    lines=['# 模拟互动事件数据集','',f'版本：{VERSION}；快照：{data["meta"]["snapshot_at"]}。',
        '',f'共 {len(records)} 条，关联 8 位已有模拟会员；原台账 {len(ledger["events"])} 条、新增互动 {len(fixtures["events"])} 条。全部虚构。',
        '', '|类型|数量|','|---|---|']
    lines += [f'|{LABELS[k]}（{k}）|{counts[k]}|' for k in TYPES]
    lines+=['','## 新增互动案例','','|事件ID|会员|日期|类型|品牌|反馈／提问|','|---|---|---|---|---|---|']
    lines += ['|'+'|'.join([e['event_id'],e['member_id'],e['event_date'],LABELS[e['event_type']],e['brand'] or '未知',e['feedback']['text'] if e['feedback'] else '未知'])+'|' for e in records if e['source_tag']=='simulated_interaction_fixture']
    lines+=['','消费仅来自 stay_completed，同一订单的预订、取消不重复计入；金额是整次入住合成实付，不是每晚报价。没有反馈或评分的记录保留 null。',
        '', '来源标签明确区分原合成台账与本轮合成互动。事件并非Member 2的真实调研数据；不能据此证明官方权益或营销效果。',
        '', '原画像及原事件台账保持原状；V2.2已接入当前绑定模拟会员的互动查询，不执行营销判断或消息发送。授权不因浏览、提问、反馈而自动改变。',
        '', '字段定义与使用规则：Huazhu_Xiaohua_V2/docs/INTERACTION_EVENT_DEFINITION.md。']
    (OUT/'模拟互动事件总览.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print(f'Built {len(records)} events: {len(ledger["events"])} ledger + {len(fixtures["events"])} new simulated interactions')

if __name__=='__main__':build()
