"""Build a source-grounded classroom KB. No network, model, or official verification."""
from pathlib import Path
import hashlib, json, re, zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
VERSION = 'member2-2026-12-03-v1'

def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def extract(path):
    body = ET.fromstring(zipfile.ZipFile(path).read('word/document.xml')).find('w:body', NS)
    blocks = []
    section = None
    for index, block in enumerate(body):
        text = ''.join(t.text or '' for t in block.findall('.//w:t', NS))
        if re.match(r'^2\.[1-7] ', text):
            section = text[:3]
        if text.startswith('B. Analysis and Outputs'):
            break
        if section is None or not text:
            continue
        if block.tag.endswith('}tbl'):
            rows = [[''.join(t.text or '' for t in c.findall('.//w:t', NS)) for c in r.findall('w:tc', NS)] for r in block.findall('w:tr', NS)]
            blocks.append({'section':section, 'locator':f'body block {index} (zero-based)', 'kind':'table', 'rows':rows})
        else:
            blocks.append({'section':section, 'locator':f'body block {index} (zero-based)', 'kind':'paragraph', 'text':text})
    return blocks

def build():
    src = ROOT/'knowledge/sources/Member2_Plan_v2.docx'
    old = ROOT/'knowledge/sources/Member2_Legacy.docx'
    blocks, legacy_blocks = extract(src), extract(old)
    source = {'doc_id':'M2-V2', 'title':'Member 2 — A. Client Research / Plan-v2', 'file':'knowledge/sources/Member2_Plan_v2.docx', 'sha256':hashlib.sha256(src.read_bytes()).hexdigest(), 'source_type':'team_research_summary', 'official_original_verified':False, 'library_attachment':'libfile_984c2b23c9d081918a37c403124cc929', 'attachment_note':'附件已全文读取；下载未成功。构建字节来自项目内完整Plan-v2副本，哈希仅对应本地副本；不声称与附件字节相同。', 'indexed_at':'2026-12-03', 'upstream_url':None}
    dump(ROOT/'knowledge/sources/member2-extracts.json', {'source':source,'blocks':blocks,'legacy_blocks':legacy_blocks})
    membership = next(b for b in blocks if b['kind']=='table' and b['section']=='2.7')
    old_membership = next(b for b in legacy_blocks if b['kind']=='table' and b['section']=='2.7')
    tiers = ['星会员','银会员','金会员','铂金会员']
    topics = ['join','upgrade','retain','discount','points','breakfast','checkout','extra']
    labels = ['加入与有效期','升至下一等级','保级要求','门市价支付比例','客房积分倍数','免费早餐','房间保留／退房时间','其他权益']
    kb = []
    for row, (topic,label) in enumerate(zip(topics,labels), 1):
        for col,tier in enumerate(tiers,1):
            raw = membership['rows'][row][col]
            note = '团队报告称规则自2026-11-04生效；尚未核验官方手册原件。具体门店适用性需另行确认。'
            if topic in ('upgrade','retain'): note += '间夜按一个会员周期内计算；不得把“升至下一等级”误解为获得本等级门槛。'
            if topic=='discount': note += '表下注明移动端提前预订适用；钟点房不享会员折扣。百分比为支付比例，不是减免比例。'
            if topic=='points': note += '须官方渠道、适用酒店且本人入住；倍数不代表人民币兑换比例。'
            if topic=='checkout': note += '左项是保留房间时间，右项是退房时间；不可混用。'
            if topic=='extra': note += '30%/40% off表示积分房所需积分减免30%/40%；不是现金房价折扣；早入住与升级的保证条件未收录。'
            kb.append({'doc_id':'M2-V2','chunk_id':f'v2-{topic}-{col}','topic':topic,'membership_tier':tier,'rule_text':membership['rows'][row][0]+': '+raw,'value':raw,'answer_zh':f'{tier}｜{label}：{raw}。','eligibility':note,'restrictions':'未提供的适用品牌、门店、计分基数、时间窗口不补充推断。','booking_channel':'official' if topic=='points' else None,'applicable_brands_or_properties':None,'source_title':source['title'],'source_url_or_file':source['file'],'source_locator':f"§2.7 / {membership['locator']} / row {row+1} / column {col+1}",'evidence_id':['E34','E35','E36','E37'],'screenshot_ids':['S24','S25','S26','S27'],'collected_at':None,'effective_from':'2026-11-04','effective_to':None,'reported_updated_at':'2026-10-27','version':VERSION,'verification_status':'team_summary_pending_original','verified_by':None,'supersedes':None,'conflict_group':f'{tier}:{topic}'})
    for topic,needle,zh in [
        ('points_posting','Effective Conditions:','团队摘要称：退房后3个工作日入账，海外入住为30个工作日；升级在3个工作日内生效。'),
        ('points_eligibility','Restrictions:','客房积分须经官方渠道预订、入住适用酒店且本人入住；门店权益可不同；钟点房无会员折扣。'),
        ('tier_activation','Effective Conditions:','团队摘要称会员升级在3个工作日内生效。')]:
        b=next(b for b in blocks if b['kind']=='paragraph' and b['section']=='2.7' and b['text'].startswith(needle))
        kb.append({**kb[0], 'chunk_id':topic,'topic':topic,'membership_tier':None,'rule_text':b['text'],'value':b['text'],'answer_zh':zh,'eligibility':'适用范围以经核验的官方原件及具体订单为准。','source_locator':f"§2.7 / {b['locator']}",'conflict_group':topic})
    mapping={'Star':'星会员','Silver':'银会员','Gold':'金会员','Platinum':'铂金会员'}
    for row,cells in enumerate(old_membership['rows'][1:],2):
        tier=mapping.get(cells[0].split('(')[0].strip())
        if not tier: continue
        for topic,col in [('points',2),('checkout',4),('join',1)]:
            kb.append({**kb[0],'doc_id':'M2-OLD','chunk_id':f'old-{topic}-{row-2}','topic':topic,'membership_tier':tier,'rule_text':cells[col],'value':cells[col],'answer_zh':None,'eligibility':'仅供历史对照，不得作当前规则。','source_title':'Member 2旧版研究摘要','source_url_or_file':'knowledge/sources/Member2_Legacy.docx','source_locator':f"§2.7 / {old_membership['locator']} / row {row} / column {col+1}",'effective_from':None,'reported_updated_at':None,'evidence_id':['E04','E21','E22','E29','E30'],'screenshot_ids':['S10a'],'version':'legacy-summary','verification_status':'historical_rule_pending_original','conflict_group':f'{tier}:{topic}'})
    dump(ROOT/'data/kb.json',kb)
    records=[]
    def add(id,sec,needle,answer,tags,kind='research_observation',audience='customer',limits='',effective=None):
        matches=[b for b in blocks if b['section']==sec and (needle in (b.get('text','')+' '+json.dumps(b.get('rows',[]),ensure_ascii=False)))]
        if not matches: raise ValueError('Missing source: '+id)
        b=matches[0]
        quotes=[b['text']] if b['kind']=='paragraph' else [' | '.join(r) for r in b['rows'] if needle in ' | '.join(r)]
        if b['kind']=='table' and not quotes: quotes=[' | '.join(r) for r in b['rows']]
        records.append({'chunk_id':id,'doc_id':'M2-V2','section':sec,'answer_zh':answer,'keywords':tags,'evidence_type':kind,'audience':audience,'verification_status':'team_summary_pending_original','source_title':source['title'],'source_url_or_file':source['file'],'source_locator':'§'+sec+' / '+b['locator'],'source_quote':'\n'.join(quotes),'observed_at':'2026-11-29' if sec in ('2.2','2.6') else None,'collected_at':None,'effective_from':effective,'valid_as_of':None,'restrictions':limits or '仅为团队研究中的记载；原始证据未独立核验，不代表当前服务或库存。','version':VERSION})
    add('company','2.1','Corporate Profile:','华住集团是多品牌酒店集团。团队研究记录截至2026年9月30日有14,026家酒店、1,381,324间客房、覆盖21个国家；该统计不能作为今天的实时规模。',['华住集团','公司背景','酒店数量','规模'],limits='统计时点2026-09-30；仅为附件报告值。')
    add('services','2.1','Hotel Service Categories:','资料列出的服务类别包括住宿、在线预订、会员与忠诚度服务，以及自助入住机、配送机器人等店内数字服务。',['业务','服务类别','华住会是什么'])
    for id,needle,answer,tags in [
        ('brands-economy','Economy (国民)','团队品牌表将汉庭、海友、你好、宜必思列为国民／经济型。对价格敏感出差或中转的适配是团队分析，不能保证某家门店价格。',['经济型','国民','汉庭','海友','你好酒店','宜必思']),
        ('brands-midscale','Midscale (中档)','团队品牌表将全季、桔子、星程列为中档。日常商务或城市休闲是团队建议，具体门店仍需按位置、预算与设施比较。',['中档','全季','桔子','星程','品牌区别']),
        ('brands-upper','Upper Midscale','团队品牌表将桔子水晶、美居、美仑、城际、漫心列为精选／中高档；出行适配属于团队解释。',['精选','中高档','桔子水晶','美居','美仑','城际','漫心']),
        ('brands-luxury','Upscale','团队品牌表将花间堂、施柏阁、禧玥、宋品列在高档／奢华组；度假与高端出行的适配属于团队解释。',['高档','奢华','花间堂','施柏阁','禧玥','宋品']),
        ('brands-apartment','Apartments','旅居组在原表列为CJIA、Suisse Place、Citadines；团队建议用于较长住宿，具体品牌与门店条件需核验。',['旅居','公寓','长住','CJIA','Suisse Place','Citadines'])]:
        add(id,'2.1',needle,answer,tags,limits='品牌分组来自团队摘要；旅行场景是团队解释，不能用于保证设施或服务。')
    add('search-conditions','2.2','Simulated Test Scenario:','团队测试条件：深圳福田，2026年12月11–12日，1位成人，预算不超过350元，新星会员；观察日为2026年11月29日。',['历史查询','测试条件','深圳福田'],audience='developer')
    add('historical-price','2.2','4 matches','历史记录中福田有4个汉庭结果，价格约297–362元；华中公园店提前购价308元，华强北店列表约362元。这些仅是2026年11月29日针对指定入住条件的观察，不能确认现在价格、余房或取消规则。',['历史房价','华中公园','308','297','362','酒店价格'],kind='historical_observation',limits='仅适用报告测试条件；原始截图S02e–g未独立核验。不得回答实时价格／库存。')
    add('historical-member-price','2.2','Star price','测试订单显示华强北店星会员价361.62元、门市价369元。属于历史订单观察；不能移植到其他日期或用会员折扣推算实时房价。',['361.62','369','华强北房价'],kind='historical_observation')
    add('historical-cancel','2.2','free cancellation until','观察时华强北酒店页面显示18:00前免费取消；资料没有给出完整适用日期、房型与全部条款，不能用于判断你的订单是否可免费取消。',['历史取消政策'],kind='historical_observation')
    for id,needle,answer,tags in [
        ('login','I1 (','当时测试在完整预订流程前需要手机号登录并同意条款。请在官方应用中操作，不要在本课堂Demo输入真实身份或账户信息。',['登录','手机号']),
        ('price-filter','I2 (','测试中320–380元筛选仍显示297元和308元提前购价。小华筛选应明确价格类型，并严格检查预算；该现象仅为一次测试观察。',['价格筛选','预算筛选']),
        ('missing-checkout','I3 (','测试酒店页没有直接列出退房时间，而是引导查会员手册；应结合会员规则版本与订单政策核查。',['酒店页退房时间']),
        ('location-leakage','I4 (','团队观察到福田匹配结果后紧接区外门店。小华应严格区分区内结果与区外替代，不自动扩大地点条件。',['区外','区域筛选']),
        ('website','I5 (','团队观察官网预订入口展示App二维码，未见直接网页搜索表单；这是当时页面记录，不能保证当前页面仍相同。',['官网预订','网页订房'])]:add(id,'2.2',needle,answer,tags,audience='developer' if id in ('price-filter','location-leakage') else 'customer')
    add('points-guide','2.3','Points','团队在小程序发现积分余额、每日签到、任务和兑换优惠券／商品功能。资料没有列出完整兑换目录、所需积分、库存或有效期，需在官方积分页面查看当前账户可用内容。',['积分能换什么','积分可以换','积分可换','积分兑换','积分余额','积分有效期','积分过期','签到','积分商城'],limits='功能存在是历史观察；不包含账户余额、兑换比例或实时商品。')
    add('coupon-guide','2.3','Coupons','当时观察到每月1日放券、定时限量领取，部分已领完。具体今天可领什么、是否适用某订单，须查看官方券页与券条款。',['优惠券','领券','每月1日','券在哪里'])
    add('member-centre','2.3','Member Centre','当时会员中心可查看等级权益、距下一等级所需间夜，并提示完善身份验证。小华没有读取你的账户或身份信息。',['会员中心','身份验证','查看等级'])
    add('chat-observation','2.3','Online Consultation','团队测试金会员早餐问题时，华小二返回了建议话题；这是单次体验记录，不能泛化为客服始终无法回答。',['华小二','客服测试'],audience='developer')
    add('social-douyin','2.4','A. Douyin','团队记录花间堂抖音达人广告视频，通过视频酒店标签进入团购。互动数与销售表现属于历史材料，不能证明当前优惠可购买。',['抖音','花间堂团购'],kind='historical_campaign',audience='developer')
    add('social-livestream','2.4','B. Douyin','团队记录2025年夏季员工直播两晚套餐，标注门市价55%起；这是历史活动，不能作为当前折扣或适用城市承诺。',['员工直播','直播优惠'],kind='historical_campaign',audience='developer')
    add('social-fliggy','2.4','C. Xiaohongshu','小红书案例来自飞猪旅行OTA账号，涉及两晚券；不是华住官方账号。购买前需核对套餐总价、适用门店、预约与退改条件。',['飞猪','小红书','两晚券'],kind='historical_campaign')
    add('social-price-unit','2.4','Awareness Analysis:','研究中的149元标题为每晚价，页面所示最低两晚合计298元。它是历史飞猪套餐案例，不能承诺当前可用。',['149','298','套餐价格'],kind='historical_campaign')
    add('journey-map','2.5','Dimension','研究将旅程分为浏览内容、搜索酒店、理解权益、预订及售后；小华对应提供需求澄清、来源说明和未提交的人工交接摘要。',['触点地图','客户旅程'],audience='developer')
    add('legacy-conflict','2.5','Legacy Help Page','团队报告称2026年11月4日手册替代旧帮助页：旧页仍有玫瑰金、5晚升金、20晚升铂及星会员19:00保留／13:00退房；新版摘要分别为10晚、40晚及18:00／12:00。官方原件未核验，旧值只供冲突对照。',['新旧规则','旧规则','玫瑰金','20晚','5晚升金','规则冲突'],effective='2026-11-04')
    add('gold-price-conflict','2.5','Pricing & Network','团队指出社媒178元金卡与手册219元存在差异；不能把社媒价格当现行年卡价，也不能把历史99元提示直接当相同卡种。',['178','金卡价格冲突'],limits='卡种、有效期与促销条件未完整核验。')
    for id,needle,answer,tags in [
        ('hotel-ji','JI Hotel (全季)','团队在App记录的全季样本位于平湖禾花地铁附近，属于福田区外；页面列免费停车、行李寄存、打包早餐。打包早餐不等于会员免费早餐；资料未给出完整门店名。',['全季设施','全季停车','禾花','平湖']),
        ('hotel-hanting','HanTing Huaqiangbei','汉庭华强北样本位于深圳福田深南中路，页面列前台、自助洗衣、行李寄存、快递、大堂吧和停车。当前开放与收费情况须向门店核实。',['华强北','汉庭洗衣','行李寄存','停车']),
        ('hotel-orange','Orange Hotel (桔子)','桔子样本在布吉片区上李朗地铁附近，属于福田区外；App列免费停车、打包早餐、免费橙汁。没有完整门店名，不据此编造地址或距离。',['桔子设施','桔子停车','上李朗','布吉'])]: add(id,'2.6',needle,answer,tags,kind='historical_observation')
    add('checkin-kiosk','2.6','Arrival:','研究记录自助入住机华掌柜支持证件扫描、选房和制卡，附近有工作人员支持；不能保证所有门店配备或全天可用。',['华掌柜','自助入住'])
    add('stay-service','2.6','Stay:','资料提到配送机器人、自助洗衣和行李柜；未提供每家门店的服务时间、费用或预约接口。小华只能说明资料内容，不能代为完成预约。',['配送机器人','洗衣','行李柜','客房服务'])
    add('express-checkout','2.6','Departure:','研究提到免押金快速退房，但明确并非每个品牌都提供。你的门店和订单是否适用需另行确认。',['免押金','快速退房'])
    add('invoice-extension','2.6','Online-to-Offline Connection','研究记录App有住中服务、开票和续住功能，但未提供逐步菜单路径；请在官方订单或服务页面核查入口，必要时联系酒店／官方客服。小华可整理交接摘要，尚未提交申请。',['发票','开票','续住','服务入口'],limits='未提供精确菜单、响应时限或已核验客服电话，不编造。')
    add('offline-limit','2.6','Online-to-Offline Connection','研究未开展酒店实地访问，不能据此保证前台服务质量、现场会员识别或所有门店实际执行权益。',['实地访问','前台质量'],audience='developer')
    add('location-consent','2.7','Prototype Knowledge Base Rules:','团队要求引用具体等级、规则、生效日与手册出处，读取定位前征求同意。本Demo仅接受手动地点，不读取设备定位。',['定位同意','隐私','定位'],kind='prototype_policy',limits='隐私声明生效日2026-11-06是团队转述；不是独立法律核验。')
    dump(ROOT/'data/client-knowledge.json',{'version':VERSION,'source':source,'records':records,'unknowns':['实时房价与房态','积分兑换完整目录及所需积分','积分有效期细则','订单级取消退款条款','精确开票与注销路径','已核验客服电话及响应时限','门店现场权益保证','官方手册及S01–S27原件']})
    md=['# 小华知识库｜Member 2 Client Research','', '**用途：课堂原型；可检索的团队研究摘要，不是已核验的现行官方政策。**','', '主要依据：Plan-v2 的 §2.1–2.7。规则日期为资料报告值，入库日为2026-12-03；两者不能混用。','', '## 会员规则','', '|等级|项目|原文值|适用提示|来源定位|','|---|---|---|---|---|']
    for r in kb:
        if r['doc_id']=='M2-V2':md.append('|'+ '|'.join([r['membership_tier'] or '通用',r['topic'],r['value'].replace('|','／'),r['eligibility'],r['source_locator']])+'|')
    md+=['','## 品牌、服务与触点知识','']
    for r in records:md+=['### '+r['chunk_id'],'',r['answer_zh'],'', '**限制：**'+r['restrictions'],'','来源：'+r['source_locator']+'；类型：'+r['evidence_type']+'；状态：'+r['verification_status'],'','> '+r['source_quote'].replace('\n','\n> '),'']
    md+=['## 尚缺资料','', '请Member 2补充：Personal Member Handbook原件、S01–S27截图及E01–E42的URL／采集日对应表；准确的兑换与有效期细则、取消退款及服务流程。原件核验前保持pending，不标记official_verified。','', '**Member 6维护任务：**保留原文与版本；补件后核验逐条来源；变更规则时重建并运行检索测试；禁止将历史价格当实时信息。','', '## 运行方式','', '打开配套HTML即可测试；这是关键词检索和规则执行，未连接大模型，不是向量RAG或重新训练模型。JSON为机器数据，本文可用于人工审阅或导入其他平台；导入时须保留出处和限制。','']
    (ROOT/'knowledge/小华知识库_阅读版.md').write_text('\n'.join(md),encoding='utf-8')
    data={'kb':kb,'hotels':json.loads((ROOT/'data/hotels.json').read_text()),'client_knowledge':json.loads((ROOT/'data/client-knowledge.json').read_text()),'version':'2.0.0','knowledge_version':VERSION}
    for key, filename in [('care_policy','care-policy.json'),('members','members.json'),('member_events','member-events.json'),('member2_catalogue','member2-catalogue.json'),('interaction_events','interaction-events.json')]:
        data[key]=json.loads((ROOT/'data'/filename).read_text())
    (ROOT/'src/data.js').write_text('globalThis.XIAOHUA_DATA='+json.dumps(data,ensure_ascii=False)+';',encoding='utf-8')
    print(json.dumps({'membership_records':len(kb),'client_research_records':len(records),'source_blocks':len(blocks),'official_verified':0,'knowledge_version':VERSION},ensure_ascii=False))

if __name__=='__main__':build()
