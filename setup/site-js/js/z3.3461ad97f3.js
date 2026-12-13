(function(){
/* expose agents + extra demo agents (Ethiopia / Philippines / Bangladesh) */
var R=window.XP_RPATCH=window.XP_RPATCH||{};
(R['x.js']=R['x.js']||[]).push(["var AGENTS = [","var AGENTS = window.XP_AGENTS = [\n  { n: 'الماسية', co: 'إثيوبيا', act: 6, del: 28, avg: 58, late: 14, r: 4.4, owed: 9800, paid: 52300 },\n  { n: 'الفاروق', co: 'إثيوبيا', act: 4, del: 19, avg: 63, late: 18, r: 4.0, owed: 7200, paid: 38900 },\n  { n: 'سيبو جولد', co: 'الفلبين', act: 3, del: 15, avg: 49, late: 7, r: 4.5, owed: 5600, paid: 30100 },\n  { n: 'ماهي', co: 'بنغلاديش', act: 5, del: 21, avg: 66, late: 19, r: 3.9, owed: 6900, paid: 35400 },"]);
var DAY=864e5,TODAY=new Date();TODAY.setHours(0,0,0,0);
var CN=['آل منصور','اليامي','آل هتيلة','الوادعي','آل حيدر','الصقور','آل مريح','آل عباس','آل سعيد','القحطاني','آل سالم','الشهري'],CF=['فهد','سالم','محمد','عبدالله','نورة','ريم','منى','سعيد','علي','حمد','هند','خالد'];
var WN={'إثيوبيا':['ألماز','تيغست','هاوا','مسكرم','بيزا','زينب','فاطمة','ميرون'],'الفلبين':['ماريا','جوي','روز','غريس','ليزا','آنا','كريستين','جين'],'كينيا':['فيث','جين','مرسي','لوسي','أجنس','مارثا','جوي','سارة'],'أوغندا':['سوسان','نالوكا','بروسي','سارة','آنا','ريتا','إستر','جوان'],'إندونيسيا':['ديوي','سري','سيتي','نور','ريني','وتي','إيكا','ليلي'],'بنغلاديش':['روكسانا','مارينا','شيرين','نسرين','رحيمة','سلمى','بيغوم','فريدة'],'سريلانكا':['شاني','ديلاني','نيلوفر','كومالي','سيتا','مالكا','بريا','أنوشا']};
function rng(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return function(){h+=0x6D2B79F5;var t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
var K='xp-agview';function ld(){try{return JSON.parse(localStorage.getItem(K))||{};}catch(e){return {};}}function sv(){try{localStorage.setItem(K,JSON.stringify(S));}catch(e){}}
var S=ld();S.sel=S.sel||null;S.tg=S.tg||{};
function tg(co){var t=S.tg[co]||{};return {v:+t.v||35,c:+t.c||60};}
function d2(d){return d?('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear():'—';}
var CACHE={};
function orders(a){var key=a.n+'|'+a.co,out;if(CACHE[key])out=CACHE[key];else{var r=rng(a.n),T={v:35,c:60},wn=WN[a.co]||['—'],i,k;
 out=[];var lateN=Math.round(a.del*(a.late||0)/100);
 for(i=0;i<a.del;i++){var late=i<lateN,tot=late?T.c+3+Math.floor(r()*28):Math.max(28,Math.min(T.c-1,Math.round((a.avg||50)-8+r()*14))),vis=Math.round(tot*(.42+r()*.16));if(late&&r()<.5)vis=Math.max(vis,T.v+2+Math.floor(r()*12));if(!late&&vis>T.v)vis=T.v-1-Math.floor(r()*6);
  var start=new Date(TODAY.getTime()-(tot+5+Math.floor(r()*240))*DAY);out.push({id:'ع-'+(1000+Math.floor(r()*8999)),c:CF[Math.floor(r()*CF.length)]+' '+CN[Math.floor(r()*CN.length)],w:wn[Math.floor(r()*wn.length)],cd:start,vd:new Date(start.getTime()+vis*DAY),ad:new Date(start.getTime()+tot*DAY),vis:vis,tot:tot,done:1});}
 var V=(window.XP_V&&window.XP_V.VISA)||[],VS=(window.XP_V&&window.XP_V.VSTEPS)||[],vi=VS.indexOf('التفييز');var real=V.filter(function(v){return v.ag===a.n;});
 real.forEach(function(v){var el=+v.days||0,st=new Date(TODAY.getTime()-el*DAY),visDone=v.st>vi,vis=visDone?Math.round(el*.55):null;out.push({id:v.id,c:v.c,w:v.w,cd:st,vd:visDone?new Date(st.getTime()+vis*DAY):null,ad:null,vis:vis,tot:null,el:el,stg:VS[v.st]||'',done:0,real:1});});
 for(k=real.length;k<a.act;k++){var el2=5+Math.floor(r()*(T.c+15)),stn=Math.min(VS.length-2,2+Math.floor(el2/(T.c/6))),vd2=stn>vi;var st2=new Date(TODAY.getTime()-el2*DAY),vis2=vd2?Math.round(el2*.6):null;
  out.push({id:'س-'+(300+Math.floor(r()*600)),c:CF[Math.floor(r()*CF.length)]+' '+CN[Math.floor(r()*CN.length)],w:wn[Math.floor(r()*wn.length)],cd:st2,vd:vd2?new Date(st2.getTime()+vis2*DAY):null,ad:null,vis:vis2,tot:null,el:el2,stg:VS[stn]||'',done:0});}
 CACHE[key]=out;}
 out.forEach(function(o){var T2=tg(a.co);o.vLate=o.vis!=null?o.vis>T2.v:(o.el>T2.v);o.cLate=o.tot!=null?o.tot>T2.c:(o.el>T2.c);o.lateBy=o.tot!=null?Math.max(0,o.tot-T2.c):Math.max(0,o.el-T2.c);});
 return out;}
function stats(list){var o=[],a;list.forEach(function(x){o=o.concat(orders(x));});var dn=o.filter(function(x){return x.done;}),vs=o.filter(function(x){return x.vis!=null;});
 function avg(arr,f){return arr.length?Math.round(arr.reduce(function(s,x){return s+f(x);},0)/arr.length):0;}
 function pc(arr,f){return arr.length?Math.round(arr.filter(f).length*100/arr.length):0;}
 return {n:o.length,done:dn.length,act:o.length-dn.length,avgC:avg(dn,function(x){return x.tot;}),avgV:avg(vs,function(x){return x.vis;}),lateC:pc(dn,function(x){return x.cLate;}),lateV:pc(vs,function(x){return x.vLate;}),lateAct:o.filter(function(x){return !x.done&&(x.cLate||x.vLate);}).length,owed:list.reduce(function(s,x){return s+(x.owed||0);},0),paid:list.reduce(function(s,x){return s+(x.paid||0);},0),orders:o};}
function AG(){return window.XP_AGENTS||[];}
function selList(){var A=AG();if(!S.sel)return A.slice();return A.filter(function(a){return S.sel.indexOf(a.n)>=0;});}
function tone(p){return p>20?'r':p>10?'a':'g';}
function page(){var U=window.XP_U,esc=U.esc,fmt=U.fmt,A=AG(),cos=[],L=selList(),st=stats(L);A.forEach(function(a){if(cos.indexOf(a.co)<0)cos.push(a.co);});
 var selN=L.map(function(a){return a.n;});
 var coChips=cos.map(function(co){var all=A.filter(function(a){return a.co===co;}),on=all.every(function(a){return selN.indexOf(a.n)>=0;}),part=!on&&all.some(function(a){return selN.indexOf(a.n)>=0;});return '<button type="button" class="xfc'+(on?' on':part?' zpart':'')+'" data-act="agco" data-co="'+esc(co)+'" aria-pressed="'+on+'">'+esc(co)+' <b>'+all.length+'</b></button>';}).join('');
 var agChips=cos.map(function(co){return '<div class="zagrp"><span class="mut sm">'+esc(co)+'</span>'+A.filter(function(a){return a.co===co;}).map(function(a){var on=selN.indexOf(a.n)>=0;return '<button type="button" class="xfc'+(on?' on':'')+'" data-act="agone" data-n="'+esc(a.n)+'" aria-pressed="'+on+'">'+(on?'✓ ':'')+esc(a.n)+'</button>';}).join('')+'</div>';}).join('');
 var title=!S.sel||L.length===A.length?'كل الوكلاء':L.length===1?L[0].n:(function(){var c={};L.forEach(function(a){c[a.co]=1;});return 'مجموعة: '+Object.keys(c).join(' + ')+' · '+L.length+' وكلاء';})();
 var rows=L.map(function(a){var s=stats([a]);return {a:a,s:s};});
 var cmp='<div class="xtw"><table class="xt zagt"><thead><tr><th>الوكيل</th><th>الدولة</th><th>الطلبات</th><th>تم توريدها</th><th>جارية</th><th>متوسط مدة التفييز</th><th>تأخير التفييز</th><th>متوسط مدة العقد</th><th>تأخير العقد</th><th>جارية متأخرة</th><th>المستحق</th><th></th></tr></thead><tbody>'+
  rows.map(function(x){var s=x.s,a=x.a,T=tg(a.co);return '<tr><td><b>'+esc(a.n)+'</b></td><td>'+esc(a.co)+'</td><td>'+s.n+'</td><td>'+s.done+'</td><td>'+s.act+'</td><td>'+s.avgV+' يوم <small class="mut">/ '+T.v+'</small></td><td><b class="zt-'+tone(s.lateV)+'">'+s.lateV+'%</b>'+U.bar(s.lateV,tone(s.lateV))+'</td><td>'+s.avgC+' يوم <small class="mut">/ '+T.c+'</small></td><td><b class="zt-'+tone(s.lateC)+'">'+s.lateC+'%</b>'+U.bar(s.lateC,tone(s.lateC))+'</td><td>'+(s.lateAct?'<b class="zt-r">'+s.lateAct+'</b>':'0')+'</td><td>'+fmt(s.owed)+' ر.س</td><td><button type="button" class="xbt sm ghost" data-act="agsheet" data-n="'+esc(a.n)+'">📄 الشيت</button></td></tr>';}).join('')+'</tbody></table></div>';
 var sheet='';if(S.sheet){var sa=A.filter(function(a){return a.n===S.sheet;})[0];if(sa){var ss=stats([sa]),T=tg(sa.co);
  sheet=U.card('شيت الوكيل · '+sa.n+' ('+sa.co+')',U.kpis([{l:'الطلبات',v:ss.n},{l:'متوسط مدة التفييز',v:ss.avgV,suf:' يوم',s:'الهدف '+T.v+' يوم'},{l:'تأخير التفييز',v:ss.lateV,suf:'%',tone:tone(ss.lateV)},{l:'متوسط مدة العقد',v:ss.avgC,suf:' يوم',s:'الهدف '+T.c+' يوم'},{l:'تأخير العقد',v:ss.lateC,suf:'%',tone:tone(ss.lateC)},{l:'المستحق له',v:sa.owed||0,suf:' ر.س',tone:'a'}])+
  U.table([{l:'رقم الطلب',k:'id'},{l:'العميل',k:'c'},{l:'العاملة',k:'w'},{l:'تاريخ العقد (مساند)',r:function(o){return d2(o.cd);}},{l:'تاريخ التفييز',r:function(o){return d2(o.vd);}},{l:'تاريخ الوصول',r:function(o){return d2(o.ad);}},{l:'مدة التفييز',r:function(o){return o.vis!=null?'<span class="'+(o.vLate?'zt-r':'')+'">'+o.vis+' يوم</span>':'—';}},{l:'مدة العقد',r:function(o){return o.tot!=null?'<span class="'+(o.cLate?'zt-r':'')+'">'+o.tot+' يوم</span>':'<span class="mut">'+o.el+' يوم حتى الآن</span>';}},{l:'الحالة',r:function(o){return o.done?(o.cLate?U.chip('وصلت متأخرة '+o.lateBy+' يوم','r'):U.chip('وصلت في الوقت','g')):(o.cLate||o.vLate?U.chip('جارية · متأخرة','r'):U.chip('جارية · '+(o.stg||''),'b'));}}],ss.orders.slice().sort(function(x,y){return y.cd-x.cd;}),{ph:'ابحث برقم الطلب أو العميل أو العاملة…',title:'شيت '+sa.n,tag:function(o){return o.done?(o.cLate?'late':'ok'):'act';},chips:[['','الكل',ss.n],['late','متأخرة',ss.orders.filter(function(o){return o.done&&o.cLate;}).length],['ok','في الوقت',ss.orders.filter(function(o){return o.done&&!o.cLate;}).length],['act','جارية',ss.act]]}),
  '<div class="xrow"><button type="button" class="xbt sm" data-act="agxls" data-one="'+esc(sa.n)+'">⬇ تنزيل الشيت Excel</button><button type="button" class="xbt sm ghost" data-act="agsheet" data-n="">✕ إغلاق الشيت</button></div>');}}
 var tgt=cos.map(function(co){var T=tg(co);return '<div class="ztg"><b>'+esc(co)+'</b><label>التفييز <input type="number" min="5" max="200" data-tg="v" data-co="'+esc(co)+'" value="'+T.v+'"> يوم</label><label>العقد كامل <input type="number" min="10" max="300" data-tg="c" data-co="'+esc(co)+'" value="'+T.c+'"> يوم</label></div>';}).join('');
 return U.head('الوكلاء الخارجيون','لكل وكيل شيت خاص · مدة العقد ومدة التفييز ونسب التأخير · اختر وكيلًا أو دولة أو اجمع أكثر من دولة',U.btn('⬇ تنزيل المحدد Excel','agxls')+' '+U.btn('+ إضافة وكيل','demo','','ghost'))+
 '<section class="xcd zsel"><div class="xcdh"><h2>اختر الوكلاء</h2><div class="xrow"><button type="button" class="xbt sm ghost" data-act="agall">الكل</button><button type="button" class="xbt sm ghost" data-act="agclr">مسح</button></div></div><p class="mut sm">اضغط دولة لإضافة كل وكلائها أو إزالتهم (تقدر تجمع إثيوبيا + الفلبين)، أو اضغط وكيلًا واحدًا لإضافته للمجموعة.</p><div class="xf zcoc">'+coChips+'</div><div class="zags">'+agChips+'</div></section>'+
 '<h2 class="zsect">'+esc(title)+'</h2>'+
 U.kpis([{l:'الوكلاء المحددون',v:L.length},{l:'إجمالي الطلبات',v:st.n,s:st.done+' وصلت · '+st.act+' جارية'},{l:'متوسط مدة التفييز',v:st.avgV,suf:' يوم'},{l:'نسبة تأخير التفييز',v:st.lateV,suf:'%',tone:tone(st.lateV)},{l:'متوسط مدة العقد',v:st.avgC,suf:' يوم'},{l:'نسبة تأخير العقد',v:st.lateC,suf:'%',tone:tone(st.lateC)},{l:'طلبات جارية متأخرة الآن',v:st.lateAct,tone:st.lateAct?'r':'g'},{l:'المستحق للمحددين',v:st.owed,suf:' ر.س',tone:'a'}])+
 U.card('مقارنة الوكلاء المحددين',L.length?cmp:'<p class="mut">لم تحدد أي وكيل — اختر دولة أو وكيلًا.</p>')+
 sheet+
 '<details class="xcd ztgs"><summary><b>⚙ أهداف المدة لكل دولة</b> <span class="mut sm">(تُحسب نسبة التأخير على أساسها)</span></summary><p class="mut sm">مدة التفييز = من تاريخ العقد في مساند حتى صدور التأشيرة · مدة العقد = من تاريخ العقد حتى وصول العاملة.</p>'+tgt+'</details>';}
var CSS='.zsel .xf{flex-wrap:wrap}.zcoc .xfc b{opacity:.7;margin-inline-start:4px}.xfc.zpart{border-style:dashed;border-color:#3D8BFF;color:#1F5FBF}.zags{display:flex;flex-direction:column;gap:8px;margin-top:10px}.zagrp{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.zagrp>span{min-width:70px}'+
'.zsect{margin:18px 0 8px;font-size:18px}.zagt td{white-space:nowrap}.zagt .xb{display:block;width:90px;margin-top:4px}.zt-r{color:#C0392B}.zt-a{color:#B7791F}.zt-g{color:#1E8E5A}'+
'.ztgs{padding:14px}.ztgs summary{cursor:pointer;list-style:none}.ztg{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:8px 0;border-top:1px solid #E3E8F0}.ztg b{min-width:80px}.ztg input{width:70px;min-height:36px;border:1.5px solid #DCE4F0;border-radius:8px;padding:0 8px;font:500 14px Tajawal,sans-serif}';
var XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',xl=null;
function loadX(){if(xl)return xl;xl=new Promise(function(ok,no){var s=document.createElement('script');s.src=XLSX_URL;s.onload=ok;s.onerror=function(){xl=null;no();};document.head.appendChild(s);});return xl;}
function sname(s,used){s=String(s).replace(/[\[\]\*\?\/\\:]/g,' ').slice(0,28);var b=s,i=2;while(used[s])s=b+' '+(i++);used[s]=1;return s;}
function exportX(list,fname){loadX().then(function(){var X=window.XLSX,wb=X.utils.book_new(),used={};
 var sum=[['الوكيل','الدولة','الطلبات','تم توريدها','جارية','متوسط مدة التفييز (يوم)','هدف التفييز','نسبة تأخير التفييز %','متوسط مدة العقد (يوم)','هدف العقد','نسبة تأخير العقد %','جارية متأخرة','المستحق (ر.س)','المدفوع (ر.س)']];
 list.forEach(function(a){var s=stats([a]),T=tg(a.co);sum.push([a.n,a.co,s.n,s.done,s.act,s.avgV,T.v,s.lateV,s.avgC,T.c,s.lateC,s.lateAct,a.owed||0,a.paid||0]);});
 var all=stats(list);sum.push([]);sum.push(['الإجمالي','',all.n,all.done,all.act,all.avgV,'',all.lateV,all.avgC,'',all.lateC,all.lateAct,all.owed,all.paid]);
 var ws=X.utils.aoa_to_sheet(sum);ws['!cols']=sum[0].map(function(){return {wch:16};});X.utils.book_append_sheet(wb,ws,sname('الملخص',used));
 list.forEach(function(a){var s=stats([a]),rows=[['رقم الطلب','العميل','العاملة','تاريخ العقد (مساند)','تاريخ التفييز','تاريخ الوصول','مدة التفييز (يوم)','مدة العقد (يوم)','الحالة','أيام التأخير']];
  s.orders.slice().sort(function(x,y){return y.cd-x.cd;}).forEach(function(o){rows.push([o.id,o.c,o.w,d2(o.cd),d2(o.vd),d2(o.ad),o.vis!=null?o.vis:'',o.tot!=null?o.tot:(o.el+' (جارية)'),o.done?(o.cLate?'وصلت متأخرة':'وصلت في الوقت'):(o.cLate||o.vLate?'جارية متأخرة':'جارية'),o.lateBy||0]);});
  var w2=X.utils.aoa_to_sheet(rows);w2['!cols']=rows[0].map(function(){return {wch:16};});X.utils.book_append_sheet(wb,w2,sname(a.n,used));});
 wb.Workbook={Views:[{RTL:false}]};X.writeFile(wb,fname+'.xlsx');try{window.XP_U.toast('✓ تم تنزيل '+fname+'.xlsx');}catch(e){}}).catch(function(){try{window.XP_U.toast('⚠ تعذّر تحميل أداة Excel، حاول مرة أخرى');}catch(e){}});}
function rr(){CACHE={};sv();try{window.XP_HOST.reopen();}catch(e){}}
function reg(){var U=window.XP_U;if(!U||!U.P||!U.P.Agents||!U.ACT||!window.XP_AGENTS){setTimeout(reg,80);return;}
 U.P.Agents.r=page;var A=U.ACT,ag=function(){return AG();};
 A.agco=function(t){var co=t.dataset.co,names=ag().filter(function(a){return a.co===co;}).map(function(a){return a.n;}),cur=S.sel?S.sel.slice():ag().map(function(a){return a.n;});var all=names.every(function(n){return cur.indexOf(n)>=0;});
  if(!S.sel){cur=[];all=false;}cur=all?cur.filter(function(n){return names.indexOf(n)<0;}):cur.concat(names.filter(function(n){return cur.indexOf(n)<0;}));S.sel=cur;rr();};
 A.agone=function(t){var n=t.dataset.n,cur=S.sel?S.sel.slice():[];if(!S.sel){cur=[n];}else{var i=cur.indexOf(n);if(i>=0)cur.splice(i,1);else cur.push(n);}S.sel=cur;if(cur.length===1)S.sheet=cur[0];rr();};
 A.agall=function(){S.sel=null;rr();};A.agclr=function(){S.sel=[];S.sheet='';rr();};
 A.agsheet=function(t){S.sheet=t.dataset.n||'';rr();if(S.sheet)setTimeout(function(){var e=document.querySelector('.xcd .xt[data-title^="شيت"]');if(e)e.closest('.xcd').scrollIntoView({behavior:'smooth',block:'start'});},120);};
 A.agxls=function(t){var one=t.dataset.one;if(one){exportX(ag().filter(function(a){return a.n===one;}),'شيت-'+one);return;}var L=selList();if(!L.length){U.toast('اختر وكيلًا أو دولة أولًا');return;}var c={};L.forEach(function(a){c[a.co]=1;});exportX(L,'الوكلاء-'+Object.keys(c).join('-'));};
 if(/Agents/.test(location.hash))rr();}
reg();
document.addEventListener('change',function(e){var i=e.target;if(!i||!i.dataset||!i.dataset.tg)return;var co=i.dataset.co,v=Math.max(1,+i.value||0);S.tg[co]=S.tg[co]||{};S.tg[co][i.dataset.tg]=v;rr();});
var s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
})();
