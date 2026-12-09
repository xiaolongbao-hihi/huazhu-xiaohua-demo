(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.Xiaohua,root.XiaohuaI18n,root.XiaohuaUpgrade,root.XIAOHUA_PROGRESS);})(globalThis,function(api,I,U,db){
if(api.languageConnected)return;api.languageConnected=true;
const prior=api.Session.prototype.turn;
api.Session.prototype.turn=function(raw){const text=I.canonical(raw),start=this.context.user_statements.length;
 U.installUpgradeTool(this,db);
 const m=text.match(/我距离(铂金会员|金会员|银会员|星会员|下一等级)还差多少晚/);
 let reply;if(text==='暂不出行'){this.context.user_statements.push(raw);this.careDismissed=true;this.travelAdviceActive=false;this.context.active_intent=null;return {kind:'text',care_dismissed:true};}if(m){this.context.user_statements.push(raw);reply={kind:'upgrade_progress',result:this.call('calculate_upgrade_progress',{target_tier:m[1]==='下一等级'?null:m[1]})};}
 else reply=prior.call(this,text);
 // Canonical input is only a parser adapter. Audit and handover keep the user's words.
 for(let i=start;i<this.context.user_statements.length;i++)if(this.context.user_statements[i]===text)this.context.user_statements[i]=raw;
 if(reply.kind==='handover'){for(const h of [this.context.handover,reply.result?.data])if(h){h.user_statements=this.context.user_statements.slice(-8);if(h.user_request===text)h.user_request=raw;}}
 return reply;
};
});
