// ==================== تقييم الموظف (شهري + سنوي) — للأدمن بس ====================
// الشهري يبدأ بـ 100، والسنوي تراكمي (يبدأ السنة بـ 100 وينخصم منه كل شي صار فيها).
// الإنجازات: بس أنواع جدول الـ Highlight (SC_ACH). الليدر ما له نقاط. M time والمرضية −2 لليوم. الزيادة بس من الإنجازات.
const SC_RULES={
  'X-Time':{pts:-5,label:'X-Time'},'Z-Time':{pts:-5,label:'Z-Time'},'Unplan Vacation':{pts:-5,label:'Unplan Vacation'},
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
  const neg=[['تأخير (للمرة)','−2'],['تأخير: زيادة لكل 30 دقيقة','−1'],['استئذان (لكل ساعة)','−1'],['M time / مرضية (لليوم)','−2'],['X-Time / Z-Time (لليوم)','−5'],['Unplan Vacation','−5'],['Remove From Duty','−3'],['Counseling Session','−5'],['Memo to File','−10'],['Warning Notice','−15'],['Dismissal Warning','−25'],['Observations (01,02,03)','−3']];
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
  if(L.length){const extra=L.reduce((n,r)=>n+Math.floor((Number(r.minutes)||0)/30),0);add(`تأخير ${L.length} ${L.length===1?'مرة':'مرات'}`,-(L.length*2+extra),0,`Late × ${L.length}`)}
  if(X.length){const h=Math.floor(X.reduce((n,r)=>n+(Number(r.minutes)||0),0)/60);add(`استئذان ${h} ساعة`,-h,0,`Excuse ${h}h`)}
  // M time + المرضية: −2 لليوم، واليوم المسجل في الاثنين مرة وحدة
  const sick=(state.leaves||[]).filter(l=>l.type==='sick'&&l.employeeId===id&&l.start<=to&&l.end>=from);
  const sd=sick.reduce((n,l)=>n+(typeof sickDaysIn==='function'?sickDaysIn(l,from,to):0),0);
  const md=recs.filter(r=>r.type==='M time'&&!sick.some(l=>l.start<=r.date&&l.end>=r.date)).length,mt=sd+md;
  add(`M time ومرضية ${mt} ${mt===1?'يوم':mt===2?'يومين':'أيام'}`,-2*mt,0,`M time / sick ${mt} day${mt>1?'s':''}`);
  const by={};recs.forEach(r=>{const R=SC_RULES[r.type];if(R?.pts)by[r.type]=(by[r.type]||0)+1});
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
const scPts=p=>`<bdi dir="ltr">${(p>0?'+':'−')+(Number.isInteger(Math.abs(p))?Math.abs(p):Math.abs(p).toFixed(1))}</bdi>`;
/* بطاقة في ملف الموظف */
async function scRenderProfile(){
  const side=document.querySelector('#employeeProfileView .pf-side');if(!side)return;
  let box=document.getElementById('pfSideScore');
  if(!isAdmin()){if(box)box.remove();return}
  if(!box){box=document.createElement('div');box.className='section';box.id='pfSideScore';side.prepend(box)}
  const id=typeof selectedEmployeeId!=='undefined'?selectedEmployeeId:null;if(!id){box.innerHTML='';return}
  const draw=()=>{const ym=todayISO().slice(0,7),y=+ym.slice(0,4),M=scMonth(id,ym),Y=scYear(id,y);
    box.innerHTML=`<div class="sc-head"><h3>التقييم</h3><button type="button" class="sc-link" onclick="scOpenReport()">ترتيب الفريق</button></div>
      <div class="sc-figs">${[[SC_MONTHS[+ym.slice(5,7)-1],M],['سنة '+y,Y]].map(([k,P])=>`<div><span class="sc-k">${k}</span><b class="sc-n sc-${scColor(P.disc)}">${P.total}</b><span class="sc-split">انضباط <b class="sc-${scColor(P.disc)}">${P.disc}</b> · إنجاز <b class="${P.ach?'pos':''}">${P.ach?'+'+P.ach+' ★':'–'}</b></span></div>`).join('')}</div>
      ${M.rfd>=3?`<div class="sc-warn">Remove From Duty ${M.rfd} مرات هذا الشهر</div>`:''}
      <div class="sc-items">${M.items.length?M.items.map(i=>`<div><span>${scLab(i)}</span><b class="${i.pts<0?'neg':'pos'}">${scPts(i.pts)}</b></div>`).join(''):'<div class="sc-none">ما فيه شي أثر على تقييم هذا الشهر</div>'}</div>${scRulesCard(false)}`};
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
  const cnt=k=>rows.filter(r=>scColor(r.disc)===k).length;
  box.innerHTML=`<div class="sc-legend"><span class="sc-lg-h">الانضباط:</span><span><i class="sc-dot sc-g"></i>90 وفوق · ${cnt('g')}</span><span><i class="sc-dot sc-y"></i>75–89 · ${cnt('y')}</span><span><i class="sc-dot sc-r"></i>تحت 75 · ${cnt('r')}</span></div>
  <div class="att-wrap"><table class="att-table sc-table"><thead><tr><th>#</th><th>الموظف</th><th>الباج</th><th>الانضباط</th><th>الإنجاز</th><th>المجموع</th><th>وش أثر عليه</th>${ym?'':'<th>الأشهر</th>'}</tr></thead><tbody>
  ${rows.map((r,i)=>`<tr><td>${i+1}</td><td class="att-name"><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}</a></td><td>${esc(r.e.empId||'')}</td><td><b class="sc-pill sc-${scColor(r.disc)}">${r.disc}</b></td><td class="${r.ach?'pos sc-ach':'sc-dim'}">${r.ach?`<bdi dir="ltr">+${r.ach}</bdi> ★`:'–'}</td><td><b class="sc-total">${r.total}</b></td>
    <td class="sc-why">${r.items?(r.items.length?r.items.map(x=>`<span class="${x.pts<0?'neg':'pos'}">${scLab(x)} ${scPts(x.pts)}</span>`).join(''):'–')+(r.rfd>=3?'<span class="sc-warn-in">تكرار Remove From Duty</span>':''):''}</td>${ym?'':`<td>${scMonthsStrip(r.e.id,year)}</td>`}</tr>`).join('')}
  </tbody></table></div>`;
}
function scMonthsStrip(id,year){const now=todayISO(),cy=+now.slice(0,4),last=year<cy?12:+now.slice(5,7);let h='';for(let m=1;m<=last;m++){const P=scMonth(id,`${year}-${String(m).padStart(2,'0')}`);h+=`<span class="sc-mo sc-${scColor(P.disc)}" title="${SC_MONTHS[m-1]}: انضباط ${P.disc}${P.ach?' · إنجاز +'+P.ach:''}">${P.total}</span>`}return `<div class="sc-strip">${h}</div>`}
{const _s=window.selectReportType;window.selectReportType=function(type,btn){_s(type,btn);if(type==='score'){const p=document.getElementById('scPeriod');if(p&&!p.dataset.init){p.value=todayISO().slice(5,7);p.dataset.init=1}renderScoreReport()}}}
