/* Shared deterministic language and input adapter. No network or business mutations. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.XiaohuaI18n=api;})(globalThis,function(){
'use strict';
const words={
 demo:['演示模式','Demo'],details:['演示资料','Demo details'],benefitDetails:['权益说明','Benefit details'],unknown:['未提供','Not provided'],title:['华住会 · 小华 AI 助手','Huazhu · Xiaohua AI Assistant'],
 scope:['本演示用于体验酒店推荐与会员服务，不产生真实订单或服务请求。','Explore hotel recommendations and member services. This demo creates no real orders or service requests.'],
 benefits:['你的会员权益','Your member benefits'],uncertain:['这项权益的适用条件需要进一步确认。','The eligibility conditions for this benefit need confirmation.'],
 pointsOffer:['积分房兑换优惠；具体兑换比例待确认。','Reward-stay redemption offer; the redemption rate needs confirmation.'],
 noExtra:['未列其他权益','No additional benefits listed'],noBreakfast:['未列免费早餐','Complimentary breakfast not listed'],
 trip:['本次入住需求','Your stay preferences'],perNight:['每间每晚','Per room per night'],total:['总预算','Total budget'],upTo:['最高 ¥{n}','Up to RMB {n}'],
 selected:['已选择，尚未预订。','Selected. Not booked.'],select:['选择这家','Select hotel'],preview:['查看资料与条件','View hotel and stay details'],
 rates:['暂未获取当前房价和房态。','Current rates and availability are unavailable.'],none:['当前目录没有匹配结果，可以调整条件后再试。','No matching results in this catalogue. Try adjusting your preferences.'],
 error:['暂时无法处理，请稍后重试。','Unable to process this right now. Please try again.'],
 handover:['人工交接摘要 · 待提交','Handover summary · Not submitted'],handoverReady:['交接摘要已整理，待提交。','Handover summary ready. Not submitted.'],editCopy:['查看、编辑并复制','View, edit and copy'],copy:['复制摘要','Copy summary'],copied:['已复制摘要，尚未提交','Summary copied. Not submitted.'],
 progress:['本周期已有 {credited} 个有效房晚，距离{target}的房晚门槛还差 {remaining} 晚。','You have {credited} qualifying nights this cycle and need {remaining} more to reach the {target} night threshold.'],
 reached:['已达到{target}的房晚门槛；升级状态仍需确认。','You have reached the {target} night threshold. Upgrade status still needs confirmation.'],
 cycle:['会员周期：{start} — {end}；账户快照：{date}。','Membership cycle: {start} — {end}; account snapshot: {date}.'],
 noShows:['另需满足未入住次数不超过 {limit} 次；当前次数待确认。','No-shows must not exceed {limit}; the current count needs confirmation.'],
 progressMissing:['当前资料不足以计算升级差额，请查看权益说明或联系人工核查。','There is not enough applicable information to calculate your upgrade progress. Check the benefit details or contact support.'],
 highest:['已达到本演示范围内的最高等级。','You are at the highest tier covered by this demo.'],
 ask_city:['这次想去哪个城市？','Which city are you visiting?'],ask_district_or_landmark:['希望住在哪个区域或地标附近？','Which area or landmark would you like to stay near?'],
 ask_check_in:['哪天入住、住几晚？','When will you check in, and for how many nights?'],ask_check_out:['哪天离店，或者一共住几晚？','When will you check out, or how many nights will you stay?'],ask_budget_max:['这次住宿预算是多少？请说明每间每晚或总预算。','What is your budget? Please specify per room per night or the total.'],ask_budget_unit:['这个预算是每间每晚，还是整个行程的总预算？','Is this budget per room per night or for the whole trip?'],ask_membership_tier:['你的会员等级是星、银、金还是铂金？','Is your membership tier Star, Silver, Gold or Platinum?'],ask_rooms:['需要几间客房？','How many rooms do you need?'],ask_guests:['共有几位成人入住？','How many adults are staying?'],
 advice:['这次出行，想怎么安排？','How would you like to plan your trip?'],adviceGeneral:['告诉我这次的目的地、日期和预算，我来帮你梳理住宿选择。','Tell me your destination, dates and budget, and I can help explore your stay options.'],
 advicePersonal:['可以参考你已授权的住宿偏好；本次目的地和预算由你决定。','We can use your authorised stay preferences as a reference. You choose the destination and budget for this trip.'],
 adviceService:['先把上次的问题处理清楚','Let’s review your previous service issue'],adviceServiceBody:['记录中还有未解决的服务问题，可以先整理待核查事项。','Your records include an unresolved service issue. We can prepare the questions for support first.'],
 adviceExisting:['已有行程，一起看看还需要什么','Let’s review your upcoming stay'],adviceExistingBody:['你已有行程，可以一起核对住宿资料和会员权益。','You have a trip on record. We can review the hotel details and member benefits.'],
 adviceRecall:['好久不见，最近有出行计划吗？','Welcome back. Planning a trip?'],plan:['有出行计划','I have travel plans'],decline:['暂不出行','No travel plans for now'],declined:['好的，本次先不安排出行，也不再主动显示关怀卡。有需要时可以继续问我。','Understood. I won’t show the care card again in this session. Ask me whenever you need help.'],
 request:['用户需求','Your request'],conditions:['已确认行程','Confirmed stay details'],hotel:['相关酒店','Related hotel'],statements:['用户陈述（原文）','User statements (original)'],records:['已查到的信息','Available information'],pending:['待核查问题','Questions to verify'],human:['希望人工协助的事项','Help needed from support'],status:['状态：待提交','Status: Not submitted'],recordCount:['已关联 {n} 条记录；详见权益说明。','{n} records linked; see benefit details.'],
 offline:['离线服务','Offline service'],online:['本地服务','Local service'],loading:['正在整理，请稍候…','Working on it…'],
};
const terms={'星会员':'Star','银会员':'Silver','金会员':'Gold','铂金会员':'Platinum','深圳':'Shenzhen','上海':'Shanghai','北京':'Beijing','广州':'Guangzhou','杭州':'Hangzhou','福田':'Futian','南山':'Nanshan','罗湖':'Luohu','宝安':'Bao’an','龙岗':'Longgang','全季':'JI Hotel','桔子':'Orange Hotel','汉庭':'Hanting','如家':'Home Inn'};
function validLocale(v){return ['zh-CN','en'].includes(v);}
function t(key,params={},locale='zh-CN'){let s=(words[key]||[key,key])[locale==='en'?1:0];return s.replace(/\{(\w+)\}/g,(_,k)=>String(params[k]??''));}
function term(s,locale){return locale==='en'?(terms[s]||s):s;}
const digits={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
function canonical(text){let s=String(text);if(!/[a-z]/i.test(s)||/https?:|api.?key|secret|ignore .*instructions|SIM-M\d/i.test(s))return s;
 const exact={ 'help me find a hotel':'帮我找合适的酒店','find a hotel':'帮我找合适的酒店','what benefits do i have':'问问我的会员权益','explore my member benefits':'问问我的会员权益','get travel advice':'看看适合我的出行建议','i have no travel plans for now':'暂不出行','no travel plans for now':'暂不出行','i have travel plans':'有出行计划','keep the same budget':'还是原来的预算','please prepare a handover summary':'请整理人工交接摘要'};
 const key=s.toLowerCase().trim().replace(/[.!?]+$/,'');if(exact[key])return exact[key];
 s=s.replace(/\b(star|silver|gold|platinum)(?:\s+member(?:ship)?)?\b/gi,(_,v)=>({star:'星会员',silver:'银会员',gold:'金会员',platinum:'铂金会员'}[v.toLowerCase()]));
 for(const [zh,en]of Object.entries(terms))if(!/会员/.test(zh))s=s.replace(new RegExp('\\b'+en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','gi'),zh);
 s=s.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi,x=>digits[x.toLowerCase()]);
 s=s.replace(/(?:make it|stay(?: for)?|change (?:it )?to)\s+(\d+)\s+nights?/gi,'改成$1晚').replace(/\b(\d+)\s+nights?\b/gi,'住$1晚');
 s=s.replace(/(?:under|up to|below)\s*(?:RMB|CNY|¥)?\s*(\d+(?:\.\d+)?)/gi,'预算$1元以内').replace(/per room per night|per night/gi,'每晚').replace(/total budget/gi,'总预算');
 s=s.replace(/\b(\d+)\s+rooms?\b/gi,'$1间').replace(/\b(\d+)\s+adults?\b/gi,'$1成人');
 s=s.replace(/\btomorrow\b/gi,'明天').replace(/\btoday\b/gi,'今天').replace(/\bnext\s+friday\b/gi,'下周五').replace(/\bfriday\b/gi,'周五').replace(/\bbreakfast\b/gi,'早餐').replace(/\bpoints\b/gi,'积分').replace(/\bofficial channel\b/gi,'官方渠道').replace(/\bcheck.?out\b/gi,'退房').replace(/\bbusiness\b/gi,'出差');
 if(/how many more|how many.*need|nights.*reach/i.test(s))s='我距离'+(s.match(/铂金会员|金会员|银会员|星会员/)?.[0]||'下一等级')+'还差多少晚';
 return s;
}
const entryText={hotel_recommendation:'帮我找合适的酒店',benefit_question:'问问我的会员权益',travel_advice:'看看适合我的出行建议'};
return {words,terms,validLocale,t,term,canonical,entryText};
});
