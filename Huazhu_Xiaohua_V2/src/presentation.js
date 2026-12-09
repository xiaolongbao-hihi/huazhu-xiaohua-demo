/* Pure, deterministic view of validated results. Original evidence is never translated. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./i18n.js'));else root.XiaohuaPresentation=factory(root.XiaohuaI18n);})(globalThis,function(I){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={join:['加入方式与有效期','Joining and validity'],upgrade:['升至下一等级的房晚要求','Nights to the next tier'],retain:['保级要求','Tier renewal'],discount:['支付门市价比例','Percentage of listed room rate payable'],points:['客房积分倍数','Room-points multiplier'],breakfast:['免费早餐份数','Complimentary breakfasts'],checkout:['保留房间时间／退房时间','Room-hold time / check-out time'],extra:['其他权益','Additional benefits'],points_posting:['积分到账与等级生效','Points posting and tier activation'],points_eligibility:['积分适用条件','Points eligibility'],tier_activation:['等级生效','Tier activation']};
const values={ 'Free, permanent':['免费，长期有效','Free, permanent'],'Upgrade only; 1 year':['仅限升级获得；有效期1年','Upgrade only; valid for 1 year'],'Top tier':['最高等级','Top tier'],'Not needed':['无需保级','No renewal requirement']};
function rule(r,locale){const t=(k,p)=>I.t(k,p,locale),en=locale==='en';let value=values[r.value]?.[en?1:0]||r.value||t('unknown');
 if(r.topic==='extra')value=/30%|40%/.test(r.value)?t('pointsOffer'):t('noExtra');
 else if(r.topic==='breakfast')value=r.value==='None'?t('noBreakfast'):r.value+(en?' breakfast(s)':'份');
 else if(['upgrade','retain'].includes(r.topic)&&/^\d+ nights/.test(r.value))value=r.value.replace('nights',en?'qualifying nights':'个有效房晚').replace('no-shows',en?'no-shows':'未入住次数');
 else if(r.topic==='join'&&/¥/.test(r.value))value=r.value.replace('Silver',en?'Silver':'银会员').replace('/ upgrade; 1 year',en?'/ upgrade; valid for 1 year':'／升级；有效期1年');
 else if(['points_posting','tier_activation'].includes(r.topic))value=en?'Tier upgrades take effect within 3 working days. Room points post 3 working days after check-out (30 working days for overseas stays).':'等级升级在3个工作日内生效。客房积分于退房后3个工作日到账，境外入住为30个工作日。';
 else if(r.topic==='points_eligibility')value=en?'Book through an official channel, stay at an eligible hotel and stay in person. Benefits vary by hotel. Member room discounts do not apply to hourly rooms.':'需通过官方渠道预订、本人入住适用酒店。不同门店权益可能不同，时租房不适用会员房价折扣。';
 return '<p class="rule-answer">'+esc([I.term(r.membership_tier,locale),labels[r.topic]?.[en?1:0]||r.topic].filter(Boolean).join(' · '))+'：'+esc(value)+'</p>';
}
function conditions(q={},locale){const t=(k,p)=>I.t(k,p,locale),lines=[];const place=[q.city,q.district_or_landmark||q.location].filter(Boolean).map(x=>I.term(x,locale)).join(' · ');if(place)lines.push(place);
 if(q.check_in||q.check_out)lines.push([q.check_in,q.check_out].filter(Boolean).join(' — '));
 if(q.budget_max!=null)lines.push(t(q.budget_unit==='total'?'total':'perNight')+' '+(q.budget_min>0?'¥'+q.budget_min+'–'+q.budget_max:t('upTo',{n:q.budget_max})));
 if(q.rooms)lines.push(q.rooms+(locale==='en'?' room(s)':'间客房'));if(q.guests)lines.push(q.guests+(locale==='en'?' adult(s)':'位成人'));if(q.membership_tier)lines.push(I.term(q.membership_tier,locale));
 return lines.length?'<div class="trip-summary"><strong>'+esc(t('trip'))+'</strong>'+lines.map(esc).join('<br>')+'</div>':'';
}
function care(d={},locale){const key=d.strategy==='service_first'?'adviceService':d.strategy==='existing_trip_support'?'adviceExisting':d.strategy==='gentle_recall'?'adviceRecall':'advice';const body=d.strategy==='service_first'?'adviceServiceBody':d.strategy==='existing_trip_support'?'adviceExistingBody':d.personalized?'advicePersonal':'adviceGeneral';return {title:I.t(key,{},locale),message:I.t(body,{},locale)};}
function summary(h,locale){const t=k=>I.t(k,{},locale),en=locale==='en',q=h.known_conditions||{};return [t('status'),'',t('request')+': '+(h.user_request||t('unknown')),t('conditions')+': '+Object.entries(q).filter(([k,v])=>v!=null&&k!=='hotel_id').map(([k,v])=>({city:en?'City':'城市',location:en?'Area':'区域',check_in:en?'Check-in':'入住',check_out:en?'Check-out':'离店',tier:en?'Tier':'等级',channel:en?'Channel':'渠道'}[k]||k)+': '+I.term(v,locale)).join('; '),t('hotel')+': '+(q.hotel_id||t('unknown')),'',t('statements')+':',...(h.user_statements||[]),'',t('records')+': '+I.t('recordCount',{n:(h.document_records||[]).length},locale),'',t('pending')+':',...(en?['Property and order eligibility','Applicable rule version and conditions','Responsible service team']:(h.unresolved||[])),'',t('human')+':',...(en?['Verify the booking channel and guest eligibility','Review the applicable rules and order','Ask the hotel or support team to decide the next steps']:(h.needs_human||[]))].join('\n');}
const knowledge={
 'points-guide':['可在官方积分页面查看余额、签到、任务及兑换优惠券或商品。当前资料没有完整兑换目录、所需积分、库存或有效期。','Visit the official points page for your balance, check-in tasks and coupon or product redemptions. The available evidence does not include a full catalogue, point costs, stock or expiry dates.'],
 'stay-service':['门店服务可能包括配送机器人、自助洗衣和行李柜。具体时间、费用和可用情况请联系酒店确认。','Hotel services may include delivery robots, self-service laundry and luggage lockers. Contact the hotel for hours, fees and availability.'],
 'express-checkout':['部分品牌提供免押金快速退房，具体以你的门店和订单为准。','Deposit-free express check-out is available at some brands. Confirm eligibility for your hotel and order.'],
 'invoice-extension':['请在官方订单或服务页面查看开票、续住入口；需要时可以整理人工交接摘要。','Check the official order or service page for invoicing and stay extensions. I can prepare a handover summary if needed.'],
 'member-centre':['会员中心可查看等级权益和升级进度。身份验证请在官方应用完成。','Use the member centre to review tier benefits and upgrade progress. Complete identity verification in the official app.'],
 'login':['请在官方应用登录并查看预订条款。','Sign in and review booking terms in the official app.'],
 'services':['可了解住宿预订、会员服务及部分门店的自助入住和配送服务。','Explore hotel booking, membership services and self-service check-in or delivery at participating hotels.'],
 'location-consent':['请手动提供城市和区域。小华不会读取设备定位。','Please enter a city and area. Xiaohua does not read your device location.'],
};
Object.assign(knowledge,{
 'company':['华住集团是多品牌酒店集团。规模数据请查看资料中注明的统计时点。','Huazhu is a multi-brand hotel group. Group-size figures are tied to the date stated in the source details.'],
 'brands-economy':['经济型组包括汉庭、海友、你好和宜必思。具体门店仍需比较位置、预算与设施。','The economy group includes Hanting, Hi Inn, Ni Hao and ibis. Compare individual hotels by location, budget and facilities.'],
 'brands-midscale':['中档组包括全季、桔子和星程。具体门店仍需按位置、预算与设施比较。','The midscale group includes JI Hotel, Orange Hotel and Starway. Compare individual hotels by location, budget and facilities.'],
 'brands-upper':['精选／中高档组包括桔子水晶、美居、美仑、城际和漫心。','The upper-midscale group in the catalogue includes Crystal Orange, Mercure, Meilun, Intercity and Manxin.'],
 'brands-luxury':['高档／奢华组列有花间堂、施柏阁、禧玥和宋品。','The upscale/luxury group in the catalogue lists Blossom House, Steigenberger, Joya and Song.'],
 'brands-apartment':['旅居组列有 CJIA、Suisse Place 和 Citadines。具体门店条件需确认。','The extended-stay group lists CJIA, Suisse Place and Citadines. Confirm individual property conditions.'],
 'search-conditions':['历史搜索条件与日期可在权益说明中查看，不作为本次行程条件。','Historical search conditions and dates are available in the details. They are not adopted as your current trip preferences.'],
 'historical-price':['历史价格不代表当前报价。请在官方应用查询本次日期的房价和房态。','Historical prices are not current quotes. Check the official app for rates and availability on your travel dates.'],
 'historical-member-price':['历史会员价仅适用于当时的查询条件，不能用于推算本次房价。','The recorded member rate applies only to the historical query and cannot be used to infer the price for this stay.'],
 'historical-cancel':['当前资料缺少完整房型与取消条款，请核对你的订单或联系酒店。','The available record lacks the full room and cancellation conditions. Check your order or contact the hotel.'],
 'price-filter':['酒店价格需要按本次预算、价格类型和入住条件核对。','Hotel prices need to be checked against your current budget, price type and stay conditions.'],
 'missing-checkout':['退房时间需要结合会员权益及订单政策确认。','Confirm check-out time against your member benefits and order terms.'],
 'location-leakage':['酒店结果应按你指定的城市和区域筛选。','Hotel results should follow your specified city and area.'],
 'website':['可在官方应用查看预订入口及当前酒店信息。','Use the official app to access booking and current hotel information.'],
 'coupon-guide':['可领取的优惠券、库存和订单适用条件，请查看官方券页与券条款。','Check the official coupon page and terms for available offers, stock and order eligibility.'],
 'chat-observation':['请告诉我你的具体权益问题，我可以查询资料或整理人工交接摘要。','Tell me your specific benefit question. I can look up the available information or prepare a handover summary.'],
 'social-douyin':['历史内容中的酒店团购，需另行核对当前活动及适用条款。','For hotel deals shown in historical content, check the current offer and eligibility terms.'],
 'social-livestream':['历史直播套餐不代表当前可购买的优惠，请查看现行套餐条款。','A historical livestream package is not a current offer. Check the active package terms.'],
 'social-fliggy':['第三方平台套餐需核对总价、适用门店、预约与退改条件。','For third-party packages, check the total price, participating hotels, reservations and cancellation terms.'],
 'social-price-unit':['套餐需区分每晚价格与最低入住晚数对应的合计金额。历史价格不代表当前可用。','Distinguish the nightly rate from the total cost for the minimum stay. Historical pricing does not imply current availability.'],
 'journey-map':['我可以帮你澄清住宿需求、了解权益，或整理待提交的人工交接摘要。','I can clarify your stay preferences, review benefits or prepare a handover summary for you to submit.'],
 'legacy-conflict':['新旧规则记录存在差异，具体适用版本需要进一步确认。','The old and newer rule records differ. The applicable version needs confirmation.'],
 'gold-price-conflict':['不同资料中的会员卡价格存在差异，当前购买价格需要确认。','Membership-card prices differ across the records. Confirm the current purchase price.'],
 'hotel-ji':['全季样本位于平湖禾花地铁附近，属于福田区外；列有停车、行李寄存和打包早餐。打包早餐不等于会员免费早餐。','The JI Hotel sample is near Hehua metro in Pinghu, outside Futian. Parking, luggage storage and takeaway breakfast are listed. Takeaway breakfast does not imply complimentary member breakfast.'],
 'hotel-hanting':['汉庭华强北样本位于深圳福田深南中路，列有前台、自助洗衣、行李寄存、快递、大堂吧和停车。开放及收费情况请联系门店确认。','The Hanting Huaqiangbei sample is on Shennan Middle Road, Futian, Shenzhen. Reception, self-service laundry, luggage storage, parcel service, a lobby bar and parking are listed. Confirm availability and fees with the hotel.'],
 'hotel-orange':['桔子样本位于布吉上李朗地铁附近，属于福田区外，列有停车、打包早餐和橙汁。完整店名及当前情况需要确认。','The Orange Hotel sample is near Shanglilang metro in Buji, outside Futian. Parking, takeaway breakfast and orange juice are listed. Confirm the full property name and current service details.'],
 'checkin-kiosk':['部分门店的华掌柜自助入住机支持证件扫描、选房和制卡。具体配备及使用时间请联系酒店。','Huazhanggui self-service kiosks at some hotels support ID scanning, room selection and key-card creation. Ask the hotel about equipment and operating hours.'],
 'offline-limit':['现场服务与权益执行情况请联系具体酒店确认。','Contact the individual hotel to confirm on-site services and benefit eligibility.'],
});
const facilities={'自助洗衣':'Self-service laundry','免费停车':'Free parking','停车':'Parking','行李寄存':'Luggage storage','打包早餐':'Takeaway breakfast','免费橙汁':'Complimentary orange juice','前台':'Reception','快递服务':'Parcel service','免费停车场':'Free parking','免费行李寄存':'Complimentary luggage storage','快递':'Parcel service','大堂吧':'Lobby bar','地铁通勤方便':'Convenient metro access','周边餐饮丰富':'Dining nearby','公园景观':'Park views'};
function facility(s,l){return l==='en'?(facilities[s]||s):s;}
function render(reply,context={},locale='zh-CN',id='current'){
 const t=(k,p)=>I.t(k,p,locale),en=locale==='en',r=reply.result,d=r?.data||{};
 const details='<button class="text-button" data-action="demo-details" data-value="'+esc(id)+'">'+esc(t('benefitDetails'))+'</button>';
 const chips=items=>'<div class="chips">'+items.map(([label,value])=>'<button class="chip" data-action="v2reply" data-value="'+esc(value)+'">'+esc(label)+'</button>').join('')+'</div>';
 const button=(label,action,value='')=>'<button class="secondary-button" data-action="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';
 if(reply.kind==='error'||reply.kind==='data_unavailable')return '<p>'+esc(t('error'))+'</p>'+details;
 if(reply.kind==='ask')return '<p>'+esc(t('ask_'+reply.field))+'</p>'+chips(reply.field==='city'?[[I.term('深圳',locale),'深圳'],[I.term('上海',locale),'上海']]:reply.field==='district_or_landmark'?[[I.term('福田',locale),'福田'],[I.term('南山',locale),'南山']]:reply.field==='membership_tier'?['星会员','银会员','金会员','铂金会员'].map(x=>[I.term(x,locale),x]):reply.field==='budget_unit'?[[t('perNight'),'这是每间每晚预算'],[t('total'),'这是整个行程的总预算']]:[]);
 if(reply.kind==='benefits')return '<strong>'+esc(t('benefits'))+'</strong>'+(d.chunks||[]).map(x=>rule(x,locale)).join('')+'<p class="data-note">'+esc(t('uncertain'))+'</p>'+details;
 if(reply.kind==='knowledge')return (d.records||[]).map(x=>'<p>'+esc(knowledge[x.chunk_id]?.[en?1:0]||t('uncertain'))+'</p>').join('')+details;
 if(reply.kind==='upgrade_progress'){
  let text=t('progressMissing');if(r.status==='ok')text=t(d.remaining_nights?'progress':'reached',{credited:d.qualifying_nights,target:I.term(d.target_tier,locale),remaining:d.remaining_nights});
  else if(r.status==='no_match')text=/最高/.test(d.answer)?t('highest'):(en?'You have already reached or exceeded the requested tier.':'你已达到或超过目标等级。');
  else if(/跨级/.test(d.answer))text=en?'Only the next-tier threshold is available. A direct jump across tiers cannot be calculated.':'当前资料只明确下一等级门槛，暂不能计算跨级升级。';
  else if(/周期快照日期/.test(d.answer))text=en?'The rule or account-snapshot dates do not apply to this calculation.':'规则或账户快照日期不适用，暂不能计算。';
  else if(/未提供本会员周期有效房晚/.test(d.answer))text=en?'Your qualifying nights for this cycle are unavailable. Completed stays cannot replace qualifying nights.':'缺少本会员周期有效房晚，暂不能计算。入住次数不能替代有效房晚。';
  else if(r.status==='conflict')text=en?'Upgrade rules conflict. The applicable threshold needs confirmation before calculation.':'升级规则存在冲突，需要确认适用门槛后再计算。';
  return '<div class="source-card"><strong>'+esc(text)+'</strong>'+(d.as_of?'<p>'+esc(t('cycle',{start:d.cycle_start,end:d.cycle_end,date:d.as_of}))+'</p>':'')+(d.no_show_limit?'<p>'+esc(t('noShows',{limit:d.no_show_limit}))+'</p>':'')+'</div>'+details;
 }
 if(reply.kind==='handover')return '<div class="selection-card"><h3>'+esc(r.status==='ok'?t('handoverReady'):t('error'))+'</h3>'+(r.status==='ok'?button(t('editCopy'),'v2handover'):'')+'</div>'+details;
 if(reply.kind==='travel_advice'){const a=care(d,locale);return '<h3>'+esc(a.title)+'</h3><p>'+esc(a.message)+'</p>'+chips(d.strategy==='service_first'?[[en?'Prepare questions for support':'整理待核查问题','请整理人工交接摘要'],[t('plan'),'有出行计划']]:[[t('plan'),'有出行计划'],[t('decline'),'暂不出行']])+details;}
 if(reply.kind==='selection')return '<div class="selection-card"><h3>'+esc(d.hotel?.title||d.hotel?.display_name)+'</h3>'+conditions(d.query,locale)+'<p>'+esc(t('selected'))+'</p>'+button(t('preview'),'v2preview')+'</div>';
 if(reply.kind==='hotels'||reply.kind==='catalogue'){
  if(!['ok','no_match'].includes(r.status))return esc(t('error'))+details;
  const brandOnly=reply.kind==='catalogue'&&/品牌|全季.*桔子|桔子.*全季/.test(d.query_text||'');
  if(brandOnly)return (d.brands||[]).map(b=>'<p class="rule-answer">'+esc(en?(b.brand_name||b.brand_name_zh):(b.brand_name_zh||b.brand_name))+' · '+esc(en?String(b.segment).replace(/（[^）]*）|\([^)]*\)/g,''):b.segment)+'</p>').join('')+details;
  const hotels=d.hotels||[];let html='<p>'+esc(hotels.length?(en?'Compare the hotel options below.':'可以对比以下酒店选项。'):t('none'))+'</p>'+conditions(d.query||context,locale);
  html+=hotels.map((h,i)=>'<article class="hotel-card"><div class="hotel-info"><h3>'+esc((i+1)+'. '+(h.display_name||h.title))+'</h3><p>'+esc([I.term(h.city,locale),I.term(h.district,locale)].filter(Boolean).join(' · '))+'</p><p>'+esc((h.facilities||h.features||[]).map(f=>facility(f,locale)).join(' · '))+'</p><p>'+esc(locale==='en'?'Confirm facility hours and fees with the hotel.':'设施开放时间与费用请联系酒店确认。')+'</p><p>'+esc(t('rates'))+'</p>'+(h.price!=null?'<p>¥'+esc(h.price)+' / '+esc(t('perNight'))+' · '+esc(en?(h.data_mode==='simulated'?'Sample rate':'Historical observation'):(h.data_mode==='simulated'?'示例价格':'历史观察价格'))+'</p>':'')+(reply.kind==='hotels'||reply.selectable?button(t('select'),'v2select',h.hotel_id):'')+'</div></article>').join('');return html+details;
 }
 if(reply.kind==='member_profile'){const m=d.member||{},b=d.declared_preferences?.budget_range;return '<strong>'+esc(m.display_name)+' · '+esc(I.term(m.membership_tier,locale))+'</strong>'+(b?'<p>'+esc(t('perNight'))+' ¥'+b.min+'–'+b.max+'</p>':'')+'<p>'+esc(en?'Account details use the recorded snapshot.':'账户资料按已记录的快照展示。')+'</p>'+details;}
 if(reply.kind==='interactions')return '<h3>'+esc(en?'Your activity records':'你的互动记录')+'</h3>'+(d.events||[]).map(e=>'<p>'+esc(e.event_date)+' · '+esc(({member_registered:['注册','Registered'],consent_changed:['授权变更','Consent updated'],preference_declared:['偏好更新','Preferences updated'],stay_booked:['预订记录','Booking record'],booking_cancelled:['取消记录','Cancellation record'],stay_completed:['完成入住','Stay completed'],service_issue_opened:['服务问题','Service issue'],service_issue_resolved:['服务问题已解决','Service issue resolved'],hotel_viewed:['浏览酒店','Hotel viewed'],benefit_question:['权益咨询','Benefit question'],stay_feedback:['入住反馈','Stay feedback'],marketing_feedback:['营销偏好反馈','Marketing preferences']}[e.event_type]||[e.event_type,e.event_type])[en?1:0])+' '+(e.feedback?esc(e.feedback.text):'')+'</p>').join('')+details;
 if(reply.care_dismissed)return esc(t('declined'));
 // Model-authored clarification is already requested in the selected language. Never translate quotes.
 if(reply.kind==='text'){
  if(reply.text&&((en&&!/[\u3400-\u9fff]/.test(reply.text))||(!en&&!/课堂|演示|密钥|本版/.test(reply.text))))return esc(reply.text);
  return esc(en?'I can help you find hotels, review member benefits or plan a trip. Tell me what you need.':'我可以帮你找酒店、了解会员权益或规划出行。请告诉我你的需求。')+details;
 }
 return esc(t('uncertain'))+details;
}
return {render,conditions,rule,care,summary,knowledge};
});
