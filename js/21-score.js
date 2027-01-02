// ==================== تقييم الموظف (شهري + سنوي) — للأدمن بس ====================
// الشهري يبدأ بـ 100، والسنوي تراكمي (يبدأ السنة بـ 100 وينخصم منه كل شي صار فيها).
// الإنجازات: بس أنواع جدول الـ Highlight (SC_ACH). الليدر ما له نقاط. M time والمرضية −2 لليوم. الزيادة بس من الإنجازات.
const SC_RULES={
  'X-Time':{pts:-5,label:'X-Time'},'Z-Time':{pts:-5,label:'Z-Time'},'Unplan Vacation':{pts:-5,label:'Unplanned leave'},
  'Remove From Duty':{pts:-3,label:'Remove From Duty'},'Counseling Session':{pts:-5,label:'Counseling'},'Memo to File':{pts:-10,label:'Memo'},
  'Warning Notice':{pts:-15,label:'Warning'},'Dismissal Warning':{pts:-25,label:'Dismissal Warning'},'Observations (01,02,03)':{pts:-3,label:'Observations'}
};
// الإنجازات: بس اللي لها خانة في جدول الـ Highlight (أسماء الأنواع نفس HL_BLOCKS)
const SC_ACH=[
  {label:'Appreciated Letter',types:['شكر وتقدير','Appreciated Letter'],pts:5},{label:'Smuggling case',types:['Smuggling Case'],pts:5},
  {label:'Development Course',types:['Development Course'],pts:3},{label:'Safety suggestion',types:['اقتراح تطويري','Safety Suggestion'],pts:3},
  {label:'Near miss',types:['بلاغ عن مشكلة','Near Miss'],pts:3},{label:'Work improvement',types:['Work Improvement'],pts:3},
  {label:'Safety Talk',types:['Safety Talk'],pts:2},{label:'Observations By Email',types:['Observations By Email'],pts:2},{label:'Security Log',types:['Security Log'],pts:2},
  {label:'Violation (صادها)',rec:'Violation',pts:1}
];
const SC_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function scRulesCard(open){
  const neg=[['تأخير (للمرة)','−2'],['تأخير: زيادة لكل 30 دقيقة','−1'],['حد أقصى للتأخير الواحد','−4'],['استئذان أقل من ساعتين (للمرة)','−1'],['استئذان من ساعتين إلى 4 ساعات','−2'],['استئذان أكثر من 4 ساعات','−3'],['M time (لليوم)','−2'],['X-Time / Z-Time (لليوم)','−5'],['Unplanned (إجازة غير مجدولة)','−5'],['Remove From Duty','−3'],['Counseling Session','−5'],['Memo to File','−10'],['Warning Notice','−15'],['Dismissal Warning','−25'],['Observations (01,02,03)','−3']];
  const pos=[...SC_ACH.map(a=>[a.label,'+'+a.pts])];
  const tb=(h,rows,cls)=>`<table class="sc-rt"><thead><tr><th>${h}</th><th>النقاط</th></tr></thead><tbody>${rows.map(([a,b])=>`<tr><td><bdi>${a}</bdi></td><td class="${cls}" dir="rtl">${/^[−+][\d.]+$/.test(b)?`<bdi dir="ltr">${b}</bdi>`:b.replace(/([−+]\d+)/g,'<bdi dir="ltr">$1</bdi>')}</td></tr>`).join('')}</tbody></table>`;
  return `<details class="sc-rules"${open?' open':''}><summary>كيف ينحسب التقييم؟</summary><div class="sc-rules-body"><div class="sc-rules-grid">${tb('ينخصم',neg,'neg')}${tb('يزيد',pos,'pos')}</div>
    <ul class="sc-rules-notes"><li><b>الانضباط:</b> يبدأ بـ 100 وينخصم منه بس (ما ينزل تحت 0 ولا يطلع فوق 100). الشهري يبدأ كل شهر من 100، والسنوي تراكمي من أول السنة</li><li><b>الإنجاز:</b> نقاط الإنجازات لحالها ★</li><li><b>المجموع</b> = الانضباط + الإنجاز، والترتيب حسبه</li><li>لون الانضباط: <i class="sc-dot sc-g"></i> 90 وفوق · <i class="sc-dot sc-y"></i> 75–89 · <i class="sc-dot sc-r"></i> تحت 75</li><li>الإنجازات اللي ما لها خانة في جدول الـ Highlight (مثل Performance) ما تنحسب</li></ul></div></details>`;
}
function scColor(s){return s>=90?'g':s>=75?'y':'r'}
/* حساب فترة (شهر أو سنة): نفس القواعد، الفرق بس في المدى */
function scPeriod(id,from,to){
  const items=[],add=(label,pts,n,en)=>{if(pts)items.push({label,pts,n,en:en||label})},inP=d=>d>=from&&d<=to;
  const recs=(state.records||[]).filter(r=>r.employeeId===id&&inP(String(r.date||'')));
  const L=recs.filter(r=>r.type==='Late'),X=recs.filter(r=>r.type==='Excuse');
  // التأخير: −2 للمرة و −1 لكل 30 دقيقة، بحد أقصى −4 للتأخير الواحد (دايم أخف من غياب X/Z)
  if(L.length){const p=L.reduce((n,r)=>n+Math.min(4,2+Math.floor((Number(r.minutes)||0)/30)),0);add(`تأخير ${L.length} ${L.length===1?'مرة':'مرات'}`,-p,0,`Late × ${L.length}`)}
  // الاستئذان بشرائح لكل مرة: أقل من ساعتين −1 · من ساعتين إلى 4 −2 · أكثر من 4 −3 (الدوام 8 ساعات) (دايم أخف من غياب X/Z)
  if(X.length){const p=X.reduce((n,r)=>{const m=Number(r.minutes)||0;return n+(m>240?3:m>=120?2:1)},0);add(`استئذان ${X.length} ${X.length===1?'مرة':'مرات'}`,-p,0,`Excuse × ${X.length}`)}
  // M time + المرضية: −2 لليوم، واليوم المسجل في الاثنين مرة وحدة
  const sick=(state.leaves||[]).filter(l=>l.type==='sick'&&l.employeeId===id&&l.start<=to&&l.end>=from);
  const sd=sick.reduce((n,l)=>n+(typeof sickDaysIn==='function'?sickDaysIn(l,from,to):0),0);
  const md=recs.filter(r=>r.type==='M time'&&!sick.some(l=>l.start<=r.date&&l.end>=r.date)).length,mt=sd+md;
  add(`M time · ${mt===1?'يوم':mt===2?'يومين':mt+' أيام'}`,-2*mt,0,`M time ${mt} day${mt>1?'s':''}`);
  const by={};recs.forEach(r=>{const R=SC_RULES[r.type];if(R?.pts)by[r.type]=(by[r.type]||0)+1});
  // إجازة Unplanned: −5 للإجازة كاملة (تنحسب في الفترة اللي تبدأ فيها)
  {const u=(state.leaves||[]).filter(l=>String(l.employeeId)===String(id)&&l.type==='unplanned'&&l.start>=from&&l.start<=to).length;if(u)by['Unplan Vacation']=(by['Unplan Vacation']||0)+u}
  Object.entries(by).forEach(([t,n])=>add(SC_RULES[t].label,SC_RULES[t].pts*n,n>1?n:0,t+(n>1?` × ${n}`:'')));
  SC_ACH.forEach(A=>{const n=A.rec?recs.filter(r=>r.type===A.rec).length:(state.achievements||[]).filter(x=>x.employeeId===id&&inP(String(x.date||''))&&A.types.includes(x.type)).length;add(A.label,A.pts*n,n>1?n:0,(A.rec?'Violation (caught)':A.label)+(n>1?` × ${n}`:''))});
  // الانضباط (من 100، خصم بس) والإنجاز (نقاط لحالها) والمجموع للترتيب
  const neg=items.filter(i=>i.pts<0).reduce((n,i)=>n+i.pts,0),ach=items.filter(i=>i.pts>0).reduce((n,i)=>n+i.pts,0);
  const disc=Math.max(0,Math.min(100,Math.round(100+neg))),total=disc+ach;
  return {score:disc,disc,ach,total,items:items.sort((a,b)=>a.pts-b.pts),rfd:by['Remove From Duty']||0};
}
function scMonth(id,ym){const last=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();return scPeriod(id,ym+'-01',`${ym}-${String(last).padStart(2,'0')}`)}
/* السنوي تراكمي: يبدأ السنة بـ 100 وينخصم منه كل شي صار فيها */
function scYearFull(id,year){const cy=+todayISO().slice(0,4);if(year>cy)return null;return scPeriod(id,`${year}-01-01`,`${year}-12-31`)}
function scYear(id,year){return scYearFull(id,year)}
const scLab=i=>`<bdi>${esc(i.label)}</bdi>${i.n?` · ${i.n} مرات`:''}`;
/* الملاحظات كمربعات: الخصم سطر، والإنجاز سطر، الأكبر أول */
function scTags(items){const by=f=>items.filter(f).sort((a,b)=>Math.abs(b.pts)-Math.abs(a.pts)).map(i=>`<span class="sc-tag ${i.pts<0?'neg':'pos'}"><span>${scLab(i)}</span><b>${scPts(i.pts)}</b></span>`).join('');const n=by(i=>i.pts<0),p=by(i=>i.pts>0);return (n?`<div class="sc-tags">${n}</div>`:'')+(p?`<div class="sc-tags">${p}</div>`:'')}
const scPts=p=>`<bdi dir="ltr">${(p>0?'+':'−')+(Number.isInteger(Math.abs(p))?Math.abs(p):Math.abs(p).toFixed(1))}</bdi>`;
/* بطاقة في ملف الموظف */
async function scRenderProfile(){
  const side=document.querySelector('#employeeProfileView .pf-side');if(!side)return;
  let box=document.getElementById('pfSideScore');
  if(!isAdmin()){if(box)box.remove();return}
  if(!box){box=document.createElement('div');box.className='section';box.id='pfSideScore';side.prepend(box)}
  const id=typeof selectedEmployeeId!=='undefined'?selectedEmployeeId:null;if(!id){box.innerHTML='';return}
  const draw=()=>{const ym=todayISO().slice(0,7),y=+ym.slice(0,4),M=scMonth(id,ym),Y=scYear(id,y);
    box.innerHTML=`<div class="pf-ph sc-ph"><h3>التقييم</h3><button type="button" class="sc-link" onclick="scOpenReport()">ترتيب الفريق</button></div><div class="pf-body">
      <div class="sc-figs">${[[SC_MONTHS[+ym.slice(5,7)-1],M],['سنة '+y,Y]].map(([k,P])=>`<div><span class="sc-k">${k}</span><b class="sc-n sc-${scColor(P.disc)}">${P.total}</b><span class="sc-split">انضباط <b class="sc-${scColor(P.disc)}">${P.disc}</b> · إنجاز <b class="${P.ach?'pos':''}">${P.ach?'+'+P.ach+' ★':'–'}</b></span></div>`).join('')}</div>
      ${M.rfd>=3?`<div class="sc-warn">Remove From Duty ${M.rfd} مرات هذا الشهر</div>`:''}
      <div class="sc-items sc-items2">${M.items.length?scTags(M.items):'<div class="sc-none">ما فيه شي أثر على تقييم هذا الشهر</div>'}</div>${scRulesCard(false)}</div>`};
  draw();
}
{const _r=window.renderEmployeeProfile;if(_r)window.renderEmployeeProfile=function(){const v=_r.apply(this,arguments);try{scRenderProfile()}catch(e){console.warn(e)}return v}}
/* تقرير ترتيب الفريق */
function scOpenReport(){showView('reportsView');const b=document.querySelector('.report-choice[data-report="score"]');if(b)selectReportType('score',b)}
async function renderScoreReport(){
  const box=document.getElementById('scoreReportBox');if(!box)return;
  if(!isAdmin()){box.innerHTML='<div class="empty">التقييم للأدمن فقط</div>';return}
  const ys=document.getElementById('scYear'),ps=document.getElementById('scPeriod');
  const rb=document.getElementById('scRulesBox');if(rb&&!rb.innerHTML)rb.innerHTML=scRulesCard(false);
  if(!ys.options.length){const cy=+todayISO().slice(0,4);[cy,cy-1].forEach(y=>ys.add(new Option(y,y)))}
  const year=+ys.value;
  const per=ps.value,ym=per==='year'?null:`${year}-${per}`;
  if(ym&&ym>todayISO().slice(0,7)){box.innerHTML='<div class="empty">هذا الشهر ما بدأ للحين</div>';return}
  const rows=(state.employees||[]).map(e=>{const m=ym?scMonth(e.id,ym):scYearFull(e.id,year);return m?{e,disc:m.disc,ach:m.ach,total:m.total,items:m.items,rfd:ym?m.rfd:0}:null}).filter(Boolean)
    .sort((a,b)=>b.total-a.total||b.disc-a.disc||String(a.e.nameAr||a.e.name).localeCompare(String(b.e.nameAr||b.e.name),'ar'));
  if(!rows.length){box.innerHTML='<div class="empty">ما فيه بيانات</div>';return}
  const top=rows.filter(r=>r.total>100),low=rows.filter(r=>r.total<100).sort((a,b)=>a.total-b.total||a.disc-b.disc),zero=rows.filter(r=>r.total===100);
  const top10=top.slice(0,10),topRest=top.slice(10);
  const rank=r=>1+top.filter(x=>x.total>r.total).length;
  const nameCell=r=>`<a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}</a><small class="sc-badge">#${esc(r.e.empId||'')}</small>`;
  const why=r=>r.items&&r.items.length?`<div class="sc-why2">${scTags(r.items)}${r.rfd>=3?'<span class="sc-warn-in">تكرار Remove From Duty</span>':''}</div>`:'';
  const head=withRank=>`<thead><tr>${withRank?'<th class="sc-c-rk">#</th>':''}<th>الموظف</th><th class="sc-c-n">الانضباط</th><th class="sc-c-n">الإنجاز</th><th class="sc-c-n">المجموع</th>${ym?'':`<th class="sc-c-mo">${scMonthsHead(year)}</th>`}</tr></thead>`;
  const row=(r,withRank)=>`<tr>${withRank?`<td class="sc-c-rk"><b>${rank(r)}</b></td>`:''}<td class="sc-c-emp">${nameCell(r)}${why(r)}</td><td class="sc-c-n"><b class="sc-pill sc-${scColor(r.disc)}">${r.disc}</b></td><td class="sc-c-n ${r.ach?'pos sc-ach':'sc-dim'}">${r.ach?`<bdi dir="ltr">+${r.ach}</bdi> ★`:'–'}</td><td class="sc-c-n"><b class="sc-total">${r.total}</b></td>${ym?'':`<td class="sc-c-mo">${scMonthsStrip(r.e.id,year)}</td>`}</tr>`;
  const chips=list=>`<div class="sc-chips">${list.map(r=>`<a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}${r.total!==100?` <b>${r.total}</b>`:''}</a>`).join('')}</div>`;
  const best=rows[0],worst=[...rows].sort((a,b)=>a.disc-b.disc)[0];
  box.innerHTML=`<div class="sc-sum">
    <div class="sc-sum-i g"><span>فوق 100</span><b>${top.length}</b><small>إنجازاتهم أكثر من خصمهم</small></div>
    <div class="sc-sum-i r"><span>تحت 100</span><b>${low.length}</b><small>عليهم ملاحظات</small></div>
    <div class="sc-sum-i"><span>ما عليهم شي</span><b>${zero.length}</b><small>المجموع 100</small></div>
    <div class="sc-sum-i"><span>الأعلى</span><b>${best.total}</b><small>${esc(best.e.nameAr||best.e.name)}</small></div>
  </div>
  <section class="sc-sec"><h4 class="sc-h">Top 10<span>المجموع فوق 100 · الأعلى أول</span></h4>
    ${top10.length?`<div class="att-wrap"><table class="att-table sc-table sc-t2">${head(true)}<tbody>${top10.map(r=>row(r,true)).join('')}</tbody></table></div>${topRest.length?`<div class="sc-more"><span>وفوق 100 بعد (${topRest.length}):</span>${chips(topRest)}</div>`:''}`:'<div class="empty">ما فيه أحد مجموعه فوق 100 في هذي الفترة</div>'}
  </section>
  <section class="sc-sec"><h4 class="sc-h">عليهم ملاحظات<span>المجموع تحت 100 · الأقل أول</span></h4>
    ${low.length?`<div class="att-wrap"><table class="att-table sc-table sc-t2">${head(false)}<tbody>${low.map(r=>row(r,false)).join('')}</tbody></table></div>`:'<div class="empty">ما فيه أحد عليه ملاحظات في هذي الفترة</div>'}
  </section>
  <section class="sc-sec"><h4 class="sc-h">ما عليهم شي<span>${zero.length} موظف · المجموع 100</span></h4>
    ${zero.length?chips(zero):'<div class="empty">—</div>'}
  </section>`;
}
const SC_MO_AB=['ينا','فبر','مار','أبر','ماي','يون','يول','أغس','سبت','أكت','نوف','ديس'];
function scMonthsHead(year){return `<div class="sc-strip2 sc-strip-h">${SC_MO_AB.map(m=>`<span>${m}</span>`).join('')}</div>`}
function scMonthsStrip(id,year){const now=todayISO(),cy=+now.slice(0,4),last=year<cy?12:year>cy?0:+now.slice(5,7);let h='';for(let m=1;m<=12;m++){if(m>last){h+='<span class="sc-sq off"></span>';continue}const P=scMonth(id,`${year}-${String(m).padStart(2,'0')}`);h+=`<span class="sc-sq sc-${scColor(P.disc)}${P.disc<100?' hit':''}" title="${SC_MONTHS[m-1]}: انضباط ${P.disc}${P.ach?' · إنجاز +'+P.ach:''}">${P.disc<100?P.disc:''}${P.ach?'<i>★</i>':''}</span>`}return `<div class="sc-strip2">${h}</div>`}
{const _s=window.selectReportType;window.selectReportType=function(type,btn){_s(type,btn);if(type==='score'){const p=document.getElementById('scPeriod');if(p&&!p.dataset.init){p.value=todayISO().slice(5,7);p.dataset.init=1}renderScoreReport()}}}
/* Excel التقييم: حسب السنة/الفترة المختارة. ورقة التقييم + ورقة النقاط بالتفصيل (كل نوع إنجاز عمود) */
function scExcel(){
  if(!isAdmin())return;
  const year=+document.getElementById('scYear').value,per=document.getElementById('scPeriod').value,ym=per==='year'?null:`${year}-${per}`;
  if(ym&&ym>todayISO().slice(0,7)){alert('هذا الشهر ما بدأ للحين');return}
  const nm=e=>typeof thShortName==='function'?thShortName(e):(e.nameAr||e.name);
  const rows=(state.employees||[]).map(e=>{const m=ym?scMonth(e.id,ym):scYearFull(e.id,year);return m?{e,...m}:null}).filter(Boolean)
    .sort((a,b)=>b.total-a.total||b.disc-a.disc||String(nm(a.e)).localeCompare(String(nm(b.e)),'ar'));
  if(!rows.length){alert('ما فيه بيانات');return}
  const perLabel=ym?`${SC_MONTHS[+per-1]} ${year}`:`سنة ${year} كاملة`;
  const H=v=>({v,s:'head'}),C=(v,z)=>({v,s:z?'zebraC':'bodyC'}),W=(v,z)=>({v,s:z?'zebraWrap':'wrap'});
  const lab=i=>`${i.en||i.label} (${i.pts>0?'+':'−'}${Math.abs(i.pts)})`;
  const s1=[{height:28,cells:[{v:'تقييم الموظفين',s:'title'},...Array(6).fill(null)]},{cells:[{v:`${perLabel} · المجموع = الانضباط (من 100) + نقاط الإنجاز`,s:'sub'},...Array(6).fill(null)]},
    {height:22,cells:[H('#'),H('الموظف'),H('الانضباط (من 100)'),H('نقاط الإنجاز'),H('المجموع'),H('الخصومات'),H('الإنجازات')]}];
  rows.forEach((r,i)=>{const z=i%2;s1.push({cells:[C(i+1,z),W(nm(r.e),z),C(r.disc,z),C(r.ach||'',z),C(r.total,z),W(r.items.filter(x=>x.pts<0).map(lab).join('\n'),z),W(r.items.filter(x=>x.pts>0).sort((a,b)=>b.pts-a.pts).map(lab).join('\n'),z)]})});
  const n=SC_ACH.length+3,last=lpxCol(n-1);
  const s2=[{height:28,cells:[{v:'النقاط اللي كسبوها',s:'title'},...Array(n-1).fill(null)]},{cells:[{v:`${perLabel} · الرقم = النقاط من هذا النوع · الخانة الفاضية = ما عنده`,s:'sub'},...Array(n-1).fill(null)]},
    {height:34,cells:[H('#'),H('الموظف'),...SC_ACH.map(A=>H(`${A.label} (+${A.pts})`)),H('المجموع')]}];
  rows.forEach((r,i)=>{const z=i%2;s2.push({cells:[C(i+1,z),W(nm(r.e),z),...SC_ACH.map(A=>C(r.items.find(x=>x.label===A.label)?.pts||'',z)),C(r.ach||'',z)]})});
  lpxDownload(lpxWorkbook([
    {name:'التقييم',cols:[5,22,14,12,10,34,40],rows:s1,merges:['A1:G1','A2:G2'],freeze:3,filter:`A3:G${s1.length}`},
    {name:'النقاط بالتفصيل',cols:[5,22,...SC_ACH.map(()=>14),10],rows:s2,merges:[`A1:${last}1`,`A2:${last}2`],freeze:3,filter:`A3:${last}${s2.length}`}
  ]),`Group_A_Rating_${ym||year}.xlsx`);
}
/* PDF التقييم: تقرير A4 للفترة المختارة. بس اللي عندهم نقاط أو ملاحظات (اللي ما عنده شي ما يطلع) */
function scPdf(){
  if(!isAdmin())return;
  const year=+document.getElementById('scYear').value,per=document.getElementById('scPeriod').value,ym=per==='year'?null:`${year}-${per}`;
  if(ym&&ym>todayISO().slice(0,7)){alert('هذا الشهر ما بدأ للحين');return}
  const nm=e=>typeof thShortName==='function'?thShortName(e):(e.nameAr||e.name);
  const all=(state.employees||[]).map(e=>{const m=ym?scMonth(e.id,ym):scYearFull(e.id,year);return m?{e,...m}:null}).filter(Boolean);
  const rows=all.filter(r=>r.items.length).sort((a,b)=>b.total-a.total||b.disc-a.disc||String(nm(a.e)).localeCompare(String(nm(b.e)),'ar'));
  if(!rows.length){alert('ما فيه أحد عنده نقاط أو ملاحظات في هذي الفترة');return}
  const w=window.open('','_blank');if(!w){alert('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة وجرب مرة ثانية');return}
  const X=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const perLabel=ym?`${SC_MONTHS[+per-1]} ${year}`:`سنة ${year} كاملة`;
  const top=rows.filter(r=>r.total>=100&&r.ach>0).filter(r=>r.total>100),low=rows.filter(r=>r.total<100),even=rows.filter(r=>r.total===100);
  const achSum=rows.reduce((n,r)=>n+r.ach,0),best=rows[0],worst=[...rows].sort((a,b)=>a.total-b.total)[0];
  const sg=p=>`<bdi dir="ltr">${p>0?'+':'−'}${Math.abs(p)}</bdi>`;
  const tags=(items,neg)=>items.filter(i=>neg?i.pts<0:i.pts>0).sort((a,b)=>Math.abs(b.pts)-Math.abs(a.pts)).map(i=>`<span class="tg ${neg?'n':'p'}"><bdi>${X(i.en||i.label)}</bdi> <b>${sg(i.pts)}</b></span>`).join('');
  // الرسم 1: مجموع كل موظف (أخضر = إنجاز، أحمر = خصم)، خط عند 100
  const maxT=Math.max(110,...rows.map(r=>r.total)),minD=Math.min(80,...rows.map(r=>r.disc)),LW=150,CW=470,BH=16,G=6,H=rows.length*(BH+G)+28;
  const xs=v=>LW+(v-minD)/(maxT-minD)*CW;
  const bars=rows.map((r,i)=>{const y=14+i*(BH+G),x0=xs(minD),xd=xs(r.disc),x1=xs(r.total),x100=xs(100);
    return `<text x="${LW-8}" y="${y+BH-4}" text-anchor="end" class="bl">${X(nm(r.e))}</text>
      <rect x="${x0}" y="${y}" width="${Math.max(0,xd-x0)}" height="${BH}" rx="3" fill="#c9d3e0"/>
      ${r.disc<100?`<rect x="${xd}" y="${y}" width="${x100-xd}" height="${BH}" rx="3" fill="#e4a1a1"/>`:''}
      ${r.ach?`<rect x="${xd}" y="${y}" width="${x1-xd}" height="${BH}" rx="3" fill="#3f9a6b"/>`:''}
      <text x="${Math.max(x1,x100)+6}" y="${y+BH-4}" class="bv">${r.total}</text>`}).join('');
  const ticks=[];for(let v=Math.ceil(minD/10)*10;v<=maxT;v+=10)ticks.push(v);
  const chart1=`<svg viewBox="0 0 ${LW+CW+40} ${H}" width="100%">${ticks.map(v=>`<line x1="${xs(v)}" x2="${xs(v)}" y1="8" y2="${H-18}" stroke="${v===100?'#1f3a5f':'#e6eaf0'}" stroke-width="${v===100?1.5:1}" ${v===100?'stroke-dasharray="4 3"':''}/><text x="${xs(v)}" y="${H-4}" text-anchor="middle" class="tk">${v}</text>`).join('')}${bars}</svg>`;
  // الرسم 2: النقاط حسب نوع الإنجاز
  const byT=SC_ACH.map(A=>({l:A.label,v:rows.reduce((n,r)=>n+(r.items.find(x=>x.label===A.label)?.pts||0),0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const mx2=Math.max(1,...byT.map(x=>x.v)),H2=byT.length*24+6;
  const chart2=byT.length?`<svg viewBox="0 0 660 ${H2}" width="100%">${byT.map((x,i)=>{const y=4+i*24,wd=x.v/mx2*380;return `<text x="190" y="${y+14}" text-anchor="end" class="bl">${X(x.l)}</text><rect x="200" y="${y}" width="${wd}" height="17" rx="3" fill="#3f9a6b"/><text x="${206+wd}" y="${y+14}" class="bv">+${x.v}</text>`}).join('')}</svg>`:'<p class="mut">ما فيه نقاط إنجاز في هذي الفترة</p>';
  const table=(list,withRank,neg)=>`<table><thead><tr>${withRank?'<th class="c">#</th>':''}<th>الموظف</th><th class="c">الانضباط</th><th class="c">الإنجاز</th><th class="c">المجموع</th><th>${neg?'الخصومات':'الإنجازات'}</th><th>${neg?'الإنجازات':'الخصومات'}</th></tr></thead><tbody>${list.map((r,i)=>`<tr>${withRank?`<td class="c rk">${i+1}</td>`:''}<td class="nm">${X(nm(r.e))}<small>#${X(r.e.empId||'')}</small></td><td class="c"><span class="pl ${r.disc>=90?'g':r.disc>=75?'y':'r'}">${r.disc}</span></td><td class="c ${r.ach?'pos':''}">${r.ach?`<bdi dir="ltr">+${r.ach}</bdi>`:'—'}</td><td class="c tot">${r.total}</td><td>${tags(r.items,!!neg)||'<span class="mut">—</span>'}</td><td>${tags(r.items,!neg)||'<span class="mut">—</span>'}</td></tr>`).join('')}</tbody></table>`;
  const today=todayISO().split('-').reverse().join('/');
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقييم الموظفين — ${X(perLabel)}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:"IBM Plex Sans Arabic",Tahoma,Arial,sans-serif;color:#1a2233;font-size:11px;margin:0}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f3a5f;padding-bottom:10px;margin-bottom:14px}
.hd h1{font-size:22px;font-weight:600;margin:0;color:#1f3a5f}.hd .sub{color:#5d6b80;font-size:12px;margin-top:2px}.hd .dt{color:#5d6b80;font-size:11px;text-align:left}
.kp{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:16px}.kp div{border:1px solid #e3e8ef;border-radius:10px;padding:8px 10px}
.kp span{display:block;color:#5d6b80;font-size:10px}.kp b{font-size:20px;font-weight:600}.kp small{display:block;color:#5d6b80;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp .g b{color:#2f7d55}.kp .r b{color:#b3263a}
h2{font-size:14px;font-weight:600;color:#1f3a5f;margin:18px 0 8px;display:flex;align-items:baseline;gap:8px}h2 span{font-size:10.5px;color:#5d6b80;font-weight:400}
.card{border:1px solid #e3e8ef;border-radius:12px;padding:10px 12px;break-inside:avoid}
.lg{display:flex;gap:14px;font-size:10px;color:#5d6b80;margin:2px 0 6px}.lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-left:4px;vertical-align:-1px}
svg{direction:ltr}svg .bl{font-size:10.5px;fill:#1a2233;font-family:inherit}svg text{direction:ltr}svg .bv{font-size:10px;fill:#1a2233;font-weight:600;direction:ltr}svg .tk{font-size:9px;fill:#8a96a8}
table{width:100%;border-collapse:collapse;font-size:10.5px}thead{display:table-header-group}tr{break-inside:avoid}
th{background:#1f3a5f;color:#fff;font-weight:500;padding:6px;text-align:right}td{padding:6px;border-bottom:1px solid #eef1f5;vertical-align:top}
tbody tr:nth-child(even) td{background:#f8fafc}.c{text-align:center}.rk{font-weight:600;color:#1f3a5f}.nm{font-weight:500;white-space:nowrap}.nm small{display:block;color:#8a96a8;font-size:9px;font-weight:400}
.tot{font-weight:600;font-size:12px}.pos{color:#2f7d55;font-weight:600}.pl{display:inline-block;min-width:30px;padding:1px 6px;border-radius:10px;font-weight:600}.pl.g{background:#e3f3ea;color:#2f7d55}.pl.y{background:#fbf1dc;color:#8f5c14}.pl.r{background:#f8e1e4;color:#b3263a}
.tg{display:inline-block;border-radius:6px;padding:1px 6px;margin:1px 0 1px 3px;font-size:9.5px;white-space:nowrap}.tg.p{background:#e3f3ea;color:#1f6b45}.tg.n{background:#f8e1e4;color:#9b1f31}
.mut{color:#8a96a8}.sec{break-before:page}.ft{margin-top:14px;color:#8a96a8;font-size:9.5px;border-top:1px solid #e3e8ef;padding-top:6px}</style></head><body>
<div class="hd"><div><h1>تقييم الموظفين</h1><div class="sub">Group A · ${X(perLabel)} · المجموع = الانضباط (من 100) + نقاط الإنجاز</div></div><div class="dt">تاريخ الإصدار<br><b>${today}</b></div></div>
<div class="kp"><div class="g"><span>فوق 100</span><b>${top.length}</b><small>إنجازاتهم أكثر من خصمهم</small></div><div class="r"><span>تحت 100</span><b>${low.length}</b><small>عليهم ملاحظات</small></div>
<div><span>الأعلى</span><b>${best.total}</b><small>${X(nm(best.e))}</small></div><div><span>الأقل</span><b>${worst.total}</b><small>${X(nm(worst.e))}</small></div><div class="g"><span>نقاط الإنجاز</span><b><bdi dir="ltr">+${achSum}</bdi></b><small>مجموع الفريق</small></div></div>
<div class="card"><h2 style="margin-top:0">المجموع لكل موظف<span>${rows.length} موظف عندهم نقاط أو ملاحظات · الخط المتقطع = 100</span></h2>
<div class="lg"><span><i style="background:#c9d3e0"></i>الانضباط</span><span><i style="background:#3f9a6b"></i>نقاط الإنجاز</span><span><i style="background:#e4a1a1"></i>الخصم من 100</span></div>${chart1}</div>
<div class="card" style="margin-top:12px"><h2 style="margin-top:0">نقاط الإنجاز حسب النوع</h2>${chart2}</div>
${top.length?`<div class="sec"><h2>المتميزين<span>المجموع فوق 100 · الأعلى أول</span></h2>${table(top,true,false)}</div>`:''}
${low.length?`<div${top.length?'':' class="sec"'}><h2>عليهم ملاحظات<span>المجموع تحت 100 · الأقل أول</span></h2>${table([...low].sort((a,b)=>a.total-b.total),false,true)}</div>`:''}
${even.length?`<div><h2>متعادلين<span>إنجازاتهم تساوي خصمهم · المجموع 100</span></h2>${table(even,false,false)}</div>`:''}
<div class="ft">اللي ما عليه ولا ملاحظة وما عنده إنجاز ما يطلع في التقرير · Shift Manager</div>
<script>document.fonts&&document.fonts.ready?document.fonts.ready.then(()=>setTimeout(()=>print(),250)):window.onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}
