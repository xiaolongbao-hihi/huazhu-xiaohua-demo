/* UI integration: locale is a view preference, never session identity or trip state. */
'use strict';
const XiaohuaUI=(()=>{
 const I=XiaohuaI18n,P=XiaohuaPresentation;let locale='zh-CN';try{const saved=localStorage.getItem('xiaohua.locale');if(I.validLocale(saved))locale=saved;}catch{}
 let pending=null,nextId=0,currentId=null,intent=null,overlayKind=null,detailsId=null;
 const drafts=new Map(),draftInputs=new Map();
 const t=(k,p)=>I.t(k,p,locale);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const originalSubmit=submit;submit=function(text){if(state.busy)return;draftInputs.delete('chat-input');const input=document.querySelector('#chat-input');if(input)input.value='';originalSubmit(text);};
 const originalOutput=output;
 output=function(reply){pending={id:'reply-'+(++nextId),reply:copy(reply),context:copy(agentSession.context),locale};return P.render(reply,pending.context,locale,pending.id);};
 const addAssistant=assistant;
 assistant=function(html){addAssistant(html);const m=state.messages.at(-1);if(pending){Object.assign(m,{resultView:pending,id:pending.id});currentId=pending.id;pending=null;}else{m.id='message-'+(++nextId);} };
 const originalUser=user;user=function(text){pending=null;originalUser(text);};
 const takeIntent=()=>{const value=intent;intent=null;return value;};
 // Static chrome uses an exact audited dictionary; historical chat and source quotations are excluded.
 const chrome={
 '华住会':'HUAZHU','小华':'Xiaohua','AI助手':'AI Assistant','首页':'Home','商城':'Shop','服务':'Services','会员':'Membership','我的':'Account',
 '小华，你的华住会助手':'Xiaohua, your Huazhu assistant','一句话，':'Just ask.','开启好住体验。':'Find your next stay.','从出差订房，到住店服务。':'From business trips to hotel services.','把需求告诉小华，剩下的一起安排。':'Tell Xiaohua what you need.',
 '点击首页左上角「小华」':'Open Xiaohua at the top left','说说你的出差订房需求':'Tell us about your stay','对比特点，选一家合适的酒店':'Compare hotels and choose your stay','直接体验小华':'Try Xiaohua','回到首页':'Back to home','查看本版说明':'About this demo',
 '华住会手机应用演示':'Huazhu mobile app demo','华住会界面模拟':'Huazhu app demo','体验入口与订房对话流程':'Explore hotel and member services','交互原型 V0.1':'Interactive demo','华住会 · 小华':'Huazhu · Xiaohua',
 '下午好，尊敬的客人':'Welcome to Huazhu','登录/注册':'Sign in / Register','国内/国际':'Domestic / International','时租房':'Hourly stay','旅居':'Extended stay','新':'New','位置/酒店/关键词':'Area / Hotel / Keyword','今天入住':'Check in today','明天离店':'Check out tomorrow','月':' / ','日':'','-1晚-':'1 night','品牌/价格':'Brand / Price','查询':'Search',
 '上海周边':'Around Shanghai','上海迪士尼度假区':'Shanghai Disney Resort','上海浦东国际机场':'Shanghai Pudong Airport','安心订 贵即赔 ›':'Booking price protection ›','新客专享':'New guest offers','超值惊喜好礼':'Explore welcome offers','折券':'% rate voucher','首单立享':'First booking offer','立减券×2':'2 discount vouchers','积分':'Points','积分券':'Points voucher','礼遇卡':'Gift card','企业预订':'Business booking','华住商城':'Huazhu shop','逛逛':'Explore','会员礼遇日':'Member offers','让每一次出发，都有新的期待':'Something to look forward to on every trip','H · 华住会':'H · HUAZHU',
 '嗨，我是小华':'Hi, I’m Xiaohua','从出发到回家，都可以问我':'Here to help with your trip','帮我找合适的酒店':'Find a hotel','说说目的地，找一间合适的房':'Tell me where you’re going','问问我的会员权益':'Explore my member benefits','有来源地了解会员礼遇与适用条件':'Review benefits and eligibility','看看适合我的出行建议':'Get travel advice','结合已授权偏好，一起聊聊这次出行':'Plan with your authorised preferences','也可以直接输入你想做的事':'Or tell me what you need',
 '返回华住会首页':'Back to Huazhu home','新建对话':'New chat','查看本次对话':'View this conversation','与小华的对话':'Conversation with Xiaohua','小华正在回复':'Xiaohua is replying','切换为按住说话':'Switch to voice input','切换为文字输入':'Switch to text input','有需要，和我说说…':'Tell me what you need…','给小华发送消息':'Message Xiaohua','发送消息':'Send message','按住 说话':'Hold to speak','关闭':'Close','关闭弹窗':'Close dialog',
 '新对话会清空当前演示中的聊天和酒店选择。':'A new chat clears this conversation and hotel selection.','开始新的对话？':'Start a new chat?','开始新对话':'Start new chat','继续当前对话':'Continue this chat','本次对话':'This conversation','让小华帮我找':'Ask Xiaohua','会员中心 ›':'Member centre ›','演示账户':'Demo account','常用工具':'Useful tools','酒店订单':'Hotel orders','待支付':'Awaiting payment','待入住':'Upcoming stays','待评价':'Review a stay','待开票':'Invoice pending','全部订单':'All orders','我的储值':'Stored balance','客服':'Support','会员卡':'Membership card','优惠券':'Coupons','贵即赔':'Price protection',
 '行程服务':'Stay services','客房服务':'Room services','餐饮':'Dining','洗衣清洁':'Laundry','其他':'Other','30秒入住':'Quick check-in','在线选房':'Choose a room','访客邀请':'Invite a visitor','在线续住':'Extend a stay','开发票':'Request invoice','客房清洁':'Housekeeping','补充用品':'Extra amenities','餐饮服务':'Dining services','智慧洗衣':'Self-service laundry','联系酒店':'Contact hotel',
 '问问我的积分':'Ask about my points','确认语音内容':'Review voice input','检查一下识别内容，也可以修改后发送。':'Review and edit the transcript before sending.','语音识别内容':'Voice transcript','发送':'Send','取消':'Cancel','已取消语音录入':'Voice input cancelled','按住说话':'Hold to speak','松开发送，上滑取消':'Release to review; swipe up to cancel',
 '选择这家':'Select hotel','查看预订信息预览':'View stay preview','条件已变，请重新选择酒店':'Your preferences changed. Please select a hotel again.','预订信息预览':'Stay preview','资料选择预览':'Hotel details preview','查看资料与条件预览':'View hotel and stay details',
 '小华个性化关怀':'Personalised care from Xiaohua','本次不再显示关怀卡':'Dismiss care card for this session','本次入住需求':'Your stay preferences','酒店预订':'Hotel booking','华住会主要功能':'Huazhu navigation','打开小华 AI 助手':'Open Xiaohua AI Assistant','扫一扫':'Scan','请使用系统复制快捷键复制选中内容':'Use your system copy shortcut to copy the selected text',
 };
 Object.assign(chrome,{
 '入住日期':'Check-in date','离店日期':'Check-out date','确认入住日期':'Confirm dates','修改':'Edit','保留当前条件':'Keep preferences','发送给小华':'Send to Xiaohua','改用文字输入':'Use text input','体验语音示例':'Try a voice example','关于语音':'About voice input','开始体验':'Get started','继续体验':'Continue','返回继续聊天':'Back to chat','还没有对话，选一个示例问题就能开始。':'Choose an example to start a conversation.','这是预设的演示文本，可以修改。':'This is a preset example. You can edit it.','语音示例使用预设文本，不是对你刚才讲话的识别结果。':'This example uses preset text rather than a recording of your speech.',
 '商城订单 | 服务订单':'Shop orders | Service orders','勋章 | 足迹':'Badges | Travel history','记录你的旅途':'Your travel history','星会员，开启你的旅途':'Start your journey with Star membership','全程服务 安心高效':'Services for your stay','洗衣烘干随时看':'Check laundry status','服务介绍':'Service information','积分当钱花':'Use points','签到':'Daily check-in','积分 0':'0 points','当前积分：0':'Points: 0','查看会员页':'View membership','房费折扣、标准积分奖励等权益可在会员页查看。':'Review room discounts and points benefits on the membership page.','查看刚才选择的酒店':'View your selected hotel','寻找酒店同款':'Find hotel products','把喜欢的住店体验带回家':'Bring your favourite hotel comforts home','先确认品牌与款式，再到商城查看。':'Confirm the brand and product before browsing the shop.','枕头、洗护用品，也可以问问小华。':'Ask Xiaohua about pillows and toiletries.','枕头':'Pillows','洗手液等洗护用品':'Hand wash and toiletries','问问小华':'Ask Xiaohua','或':'or','可以从':'Browse',
 '演示范围':'Demo scope','暂无入住行程':'No stay on record','当前演示账户':'Demo account','星会员 · 0积分':'Star · 0 points','演示账户：星会员 · 0积分':'Demo account: Star · 0 points','本次原型使用模拟星会员账户：0积分、暂无入住行程。不需要登录或填写个人信息。':'This sample account has Star membership, 0 points and no current stay.',
 '此功能需要关联真实入住行程。本次演示账户暂无行程。':'This service needs a linked stay. There is no stay on this account.','此版本只保留当前打开页面中的会话。':'This conversation is kept for the current page session.','立即预订':'Review stay','查看预订信息':'View stay details','完成本次体验':'Finish','先体验订酒店':'Explore hotels','体验订酒店':'Explore hotels',
 });
 const serviceCopies={
 '课堂演示账户，不关联真实个人数据':['演示模式','Demo'],
 '本页依据你提供的APP截图模拟，具体规则以官方说明为准。':['可通过小华了解会员权益与适用条件。','Ask Xiaohua about member benefits and eligibility.'],
 '此入口依据APP参考截图展示。本版尚未接入真实账户或服务规则，请以华住会官方页面为准。':['这个入口暂不可用，可以让小华为你整理下一步操作。','This option is currently unavailable. Ask Xiaohua for the next step.'],
 '页面中的活动为参考截图，不代表当前有效优惠':['查看活动详情以确认适用条件。','Check offer details for eligibility.'],
 '首页优惠和商城活动依据你提供的APP截图展示，不代表当前可领取或使用的真实优惠。具体活动规则请以官方页面为准。':['可在官方活动页面查看当前可用优惠与适用条件。','Check the official offers page for current promotions and eligibility.'],
 '本版不展示未经核验的商品价格和库存。':['商品价格与库存请在商城查看。','Check the shop for product prices and stock.'],
 '需求已整理，尚未发送给酒店。是否可提供服务以及具体时间，需由入住酒店确认。':['需求已整理，待提交；服务时间请与酒店确认。','Request prepared, not submitted. Confirm service times with the hotel.'],
 };
 Object.assign(chrome,I.terms);
 const textOrigins=new WeakMap(),attributeOrigins=new WeakMap();
 function translate(root){if(!root)return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode())){if(n.parentElement.closest('.message,.demo-original,script,style,textarea,pre,.studio-foot,.care-card'))continue;let original=textOrigins.get(n);if(original===undefined){original=n.textContent;textOrigins.set(n,original);}const v=original.trim();if(serviceCopies[v])n.textContent=original.replace(v,serviceCopies[v][locale==='en'?1:0]);else if(chrome[v]!==undefined)n.textContent=locale==='en'?original.replace(v,chrome[v]):original;}
 for(const el of root.querySelectorAll('[aria-label],[placeholder],[alt],[title]')){if(el.closest('.message,.demo-original'))continue;let original=attributeOrigins.get(el);if(!original){original={};attributeOrigins.set(el,original);}for(const a of ['aria-label','placeholder','alt','title']){if(!(a in original))original[a]=el.getAttribute(a);const v=original[a];if(chrome[v]!==undefined)el.setAttribute(a,locale==='en'?chrome[v]:v);}}
 }

 function remember(){for(const el of document.querySelectorAll('#chat-input,#v2-summary,#voice-transcript,[data-date-form] input'))if(el.id||el.name)draftInputs.set(el.id||el.name,{value:el.value,start:el.selectionStart,end:el.selectionEnd,focused:el===document.activeElement});}
 function restore(){for(const el of document.querySelectorAll('#chat-input,#v2-summary,#voice-transcript,[data-date-form] input')){const saved=draftInputs.get(el.id||el.name);if(saved){el.value=saved.value;if(saved.focused){el.focus();try{el.setSelectionRange(saved.start,saved.end);}catch{}}}}}
 function decorate(){
  document.documentElement.lang=locale;document.title=t('title');
  const old=document.querySelector('.language-controls');if(old)old.remove();
  const controls=document.createElement('div');controls.className='language-controls';controls.innerHTML='<button data-action="set-locale" data-value="zh-CN" aria-pressed="'+(locale==='zh-CN')+'">中文</button><span>/</span><button data-action="set-locale" data-value="en" aria-pressed="'+(locale==='en')+'">EN</button><button class="demo-badge" data-action="demo-details">'+esc(t('demo'))+'</button>';
  const anchor=document.querySelector('.agent-header,.home-topline,.standard-header');if(anchor)anchor.append(controls);else document.querySelector('#app').prepend(controls);
  document.querySelector('.v2bar')?.remove();
  const foot=document.querySelector('.composer-foot');if(foot)foot.textContent=t('demo');
  const intro=document.querySelector('.studio-foot');if(intro)intro.innerHTML='<span class="version">'+esc(t('demo'))+'</span><p>'+esc(t('scope'))+'</p><button data-action="demo-details" class="text-button">'+esc(t('details'))+'</button>';
  const card=document.querySelector('.care-card');if(card&&careHomeCache?.result?.data){const a=P.care(careHomeCache.result.data,locale);card.querySelector('h3').textContent=a.title;card.querySelector('p').textContent=a.message;card.querySelector('small')?.remove();card.querySelector('.care-cta').innerHTML=esc(locale==='en'?'Let’s plan your trip':'和小华聊聊出行计划')+icon('chevron');card.querySelector('.care-top>span').innerHTML=avatar()+' '+esc(locale==='en'?'A thought from Xiaohua':'小华为你想一想');}
  const live=state.messages.find(m=>m.id===currentId);if(live?.resultView){const v=live.resultView;live.html=P.render(v.reply,v.context,locale,v.id);const rows=document.querySelectorAll('.message.assistant');let ai=0;for(const m of state.messages)if(m.role==='assistant'){if(m===live&&rows[ai])rows[ai].querySelector('.assistant-text').innerHTML=live.html;ai++;}}
  translate(document.body);document.querySelectorAll('.assistant-label').forEach(el=>el.innerHTML=avatar()+' '+esc(locale==='en'?'Xiaohua':'小华'));document.querySelector('.typing')?.setAttribute('aria-label',t('loading'));restore();
 }
 const priorRender=render;render=function(){remember();priorRender();decorate();};
 const priorSheet=sheet;sheet=function(title,body){priorSheet(title,body);translate(document.querySelector('#overlay'));};
 const priorToast=toast;toast=function(text){priorToast(text==='已复制摘要，尚未提交'?t('copied'):locale==='en'?(chrome[text]||text):text);};
 const baseClose=closeSheet;closeSheet=function(){remember();overlayKind=null;baseClose();};
 function showDetails(id){overlayKind='details';detailsId=id||null;const m=state.messages.find(m=>m.id===id),v=m?.resultView;
  sheet(t('details'),'<p>'+esc(t('scope'))+'</p><div class="demo-original"><details><summary>'+esc(locale==='en'?'Evidence and original result':'证据与原始结果')+'</summary><pre class="debug-pre">'+esc(JSON.stringify(v?.reply||{},null,2))+'</pre></details><details><summary>'+esc(locale==='en'?'Runtime and tool records':'运行状态与工具记录')+'</summary><pre class="debug-pre">'+esc(JSON.stringify({mode:agentSession.mode,member_id:agentSession.memberId,model_status:agentSession.modelStatus||null,transport:agentSession.transport,logs:agentSession.logs},null,2))+'</pre></details></div><button class="secondary-button" data-action="v2member">'+esc(locale==='en'?'Choose demo member':'选择演示会员')+'</button><button class="secondary-button" data-action="v2mode">'+esc(locale==='en'?'Choose catalogue mode':'选择资料模式')+'</button><button class="secondary-button" data-action="v2debug">'+esc(locale==='en'?'Diagnostics and fault simulation':'诊断与故障演示')+'</button>');
 }
 showHandover=function(){const h=agentSession.context.handover;if(!h)return;overlayKind='handover';const draft=drafts.get(h)??P.summary(h,locale);sheet(t('handover'),'<textarea class="transcript" style="height:300px" id="v2-summary" aria-label="'+esc(t('handover'))+'">'+esc(draft)+'</textarea><button class="primary-button" data-action="v2copy">'+esc(t('copy'))+'</button>');};
 about=function(){showDetails();};
 function preview(){const q=agentSession.context,h=q.last_results?.hotels.find(x=>x.hotel_id===q.selected_hotel_id);if(!h){toast(locale==='en'?'Please select a hotel again.':'请重新选择酒店。');return;}overlayKind='preview';sheet(t('preview'),'<h3>'+esc(h.title||h.display_name)+'</h3>'+P.conditions(q,locale)+'<p>'+esc(t('rates'))+'</p><p>'+esc(t('selected'))+'</p>');}
 function setLocale(value){if(!I.validLocale(value)||value===locale)return;remember();const kind=overlayKind,id=detailsId;locale=value;try{localStorage.setItem('xiaohua.locale',locale);}catch{}
  // Refresh only the current structured result; previous messages retain their original HTML.
  const m=state.messages.find(m=>m.id===currentId);if(m?.resultView){m.html=P.render(m.resultView.reply,m.resultView.context,locale,m.id);m.resultView.locale=locale;}
  render();if(kind==='handover')showHandover();else if(kind==='details')showDetails(id);else if(kind==='preview')preview();else translate(document.querySelector('#overlay'));
 }
 document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el)return;const a=el.dataset.action;
  if(a==='set-locale'){e.preventDefault();e.stopImmediatePropagation();setLocale(el.dataset.value);}
  if(a==='demo-details'){e.preventDefault();e.stopImmediatePropagation();showDetails(el.dataset.value);}
  if(a==='entry-intent'){e.preventDefault();e.stopImmediatePropagation();intent=el.dataset.value;const text=I.entryText[intent];if(text)submit(locale==='en'?({hotel_recommendation:'Help me find a hotel.',benefit_question:'What benefits do I have?',travel_advice:'Get travel advice.'}[intent]):text);}
 },true);
 const reset=resetDemoSession;resetDemoSession=function(options){draftInputs.clear();drafts.clear();currentId=null;return reset(options);};
 // Speech recognition uses the same view locale; permission remains browser-controlled.
 const begin=beginVoice;beginVoice=function(e){begin(e);if(recognition)recognition.lang=locale==='en'?'en-US':'zh-CN';};
 document.addEventListener('input',e=>{if(e.target.id==='v2-summary'&&agentSession.context.handover)drafts.set(agentSession.context.handover,e.target.value);});
 return {get locale(){return locale;},setLocale,t,takeIntent,decorate,showDetails,preview};
})();
const bilingualStyles=document.createElement('style');bilingualStyles.textContent='.language-controls{display:flex;align-items:center;gap:3px;font-size:11px;flex-shrink:0;flex-wrap:wrap}.language-controls button{padding:4px;color:#654b85;border-radius:7px;background:#ffffffdb}.language-controls button[aria-pressed="true"]{background:#e9dff5;font-weight:650}.language-controls .demo-badge{font-size:9px;color:#8a789a}.agent-header{gap:5px}.agent-title{min-width:0}.agent-title small{display:none}.agent-header .header-sep{display:none}html[lang="en"] .search-hotels{letter-spacing:0}html[lang="en"] .quick-grid button,html[lang="en"] .nav-item{white-space:normal;text-align:center;font-size:10px}html[lang="en"] .booking-tabs button{font-size:12px}html[lang="en"] .location-placeholder{font-size:11px}html[lang="en"] .coupon small{white-space:normal;font-size:9px}html[lang="en"] .home-greeting h2{font-size:17px}.chip,.primary-button,.secondary-button{white-space:normal;overflow-wrap:anywhere}.source-card pre{white-space:pre-wrap}.demo-original{overflow-wrap:anywhere}.agent-title strong{font-size:14px}.device{max-width:100%}.sheet textarea{font-size:12px}';document.head.append(bilingualStyles);
render();
