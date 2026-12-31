// ==================== تقييم الموظف (شهري + سنوي) — للأدمن بس ====================
// الشهري يبدأ بـ 100، والسنوي تراكمي (يبدأ السنة بـ 100 وينخصم منه كل شي صار فيها).
// الإنجازات ما لها نقاط (الدوام واجب). M time والمرضية −2 لليوم. أيام الليدر من التحضير المحفوظ (sm_tahdeer).
const SC_RULES={
  'X-Time':{pts:-5,label:'X-Time'},'Z-Time':{pts:-5,label:'Z-Time'},'Unplan Vacation':{pts:-5,label:'Unplan Vacation'},
  'Remove From Duty':{pts:-3,label:'Remove From Duty'},'Counseling Session':{pts:-5,label:'Counseling'},'Memo to File':{pts:-10,label:'Memo'},
  'Warning Notice':{pts:-15,label:'Warning'},'Dismissal Warning':{pts:-25,label:'Dismissal Warning'},'Observations (01,02,03)':{pts:-3,label:'Observations'}
};
const SC_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
let scLead={},scLeadYears={};
async function scLoadLead(year){
  if(scLeadYears[year])return scLeadYears[year];
  scLeadYears[year]=(async()=>{try{
    const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${year}-01-01&day=lte.${year}-12-31&select=day,data`);if(!r.ok)throw 0;
    const cache=new Map(),who=n=>{if(!cache.has(n))cache.set(n,typeof thFindEmp==='function'?thFindEmp(n)?.id||null:null);return cache.get(n)};
    (await r.json()).forEach(({day,data})=>{const ym=day.slice(0,7),seen=new Set();
      [data,data?.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>s.rows.forEach(x=>x.names.forEach(n=>{if(!n.lead)return;const id=who(n.n);if(id&&!seen.has(id)){seen.add(id);const k=id+'|'+ym;scLead[k]=(scLead[k]||0)+1}}))))});
  }catch{delete scLeadYears[year]}})();
  return scLeadYears[year];
}
function scColor(s){return s>=90?'g':s>=75?'y':'r'}
/* حساب فترة (شهر أو سنة): نفس القواعد، الفرق بس في المدى */
function scPeriod(id,from,to){
  const items=[],add=(label,pts,n)=>{if(pts)items.push({label,pts,n})},inP=d=>d>=from&&d<=to;
  const recs=(state.records||[]).filter(r=>r.employeeId===id&&inP(String(r.date||'')));
  const L=recs.filter(r=>r.type==='Late'),X=recs.filter(r=>r.type==='Excuse');
  if(L.length){const extra=L.reduce((n,r)=>n+Math.floor((Number(r.minutes)||0)/30),0);add(`تأخير ${L.length} ${L.length===1?'مرة':'مرات'}`,-(L.length*2+extra))}
  if(X.length){const h=Math.floor(X.reduce((n,r)=>n+(Number(r.minutes)||0),0)/60);add(`استئذان ${h} ساعة`,-h)}
  // M time + المرضية: −2 لليوم، واليوم المسجل في الاثنين مرة وحدة
  const sick=(state.leaves||[]).filter(l=>l.type==='sick'&&l.employeeId===id&&l.start<=to&&l.end>=from);
  const sd=sick.reduce((n,l)=>n+(typeof sickDaysIn==='function'?sickDaysIn(l,from,to):0),0);
  const md=recs.filter(r=>r.type==='M time'&&!sick.some(l=>l.start<=r.date&&l.end>=r.date)).length,mt=sd+md;
  add(`M time ومرضية ${mt} ${mt===1?'يوم':mt===2?'يومين':'أيام'}`,-2*mt);
  const by={};recs.forEach(r=>{const R=SC_RULES[r.type];if(R?.pts)by[r.type]=(by[r.type]||0)+1});
  Object.entries(by).forEach(([t,n])=>add(SC_RULES[t].label,SC_RULES[t].pts*n,n>1?n:0));
  const tc=(state.tempCoverage||[]).filter(t=>t.employeeId===id&&inP(String(t.start||''))).length;add(`تغطية خارج الجدول${tc>1?` (${tc})`:''}`,tc*2);
  let ld=0;Object.keys(scLead).forEach(k=>{const [eid,ym]=k.split('|');if(eid===id&&ym>=from.slice(0,7)&&ym<=to.slice(0,7))ld+=scLead[k]});
  add(`ليدر ${ld} ${ld===1?'يوم':ld===2?'يومين':'أيام'}`,ld*0.5);
  const raw=100+items.reduce((n,i)=>n+i.pts,0),score=Math.max(0,Math.min(100,Math.round(raw)));
  return {score,items:items.sort((a,b)=>a.pts-b.pts),rfd:by['Remove From Duty']||0};
}
function scMonth(id,ym){const last=new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();return scPeriod(id,ym+'-01',`${ym}-${String(last).padStart(2,'0')}`)}
/* السنوي تراكمي: يبدأ السنة بـ 100 وينخصم منه كل شي صار فيها */
function scYearFull(id,year){const cy=+todayISO().slice(0,4);if(year>cy)return null;return scPeriod(id,`${year}-01-01`,`${year}-12-31`)}
function scYear(id,year){return scYearFull(id,year)?.score??null}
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
      <div class="sc-figs"><div><span class="sc-k">${SC_MONTHS[+ym.slice(5,7)-1]}</span><b class="sc-n sc-${scColor(M.score)}">${M.score}</b></div><div><span class="sc-k">سنة ${y}</span><b class="sc-n sc-${scColor(Y)}">${Y}</b></div></div>
      ${M.rfd>=3?`<div class="sc-warn">Remove From Duty ${M.rfd} مرات هذا الشهر</div>`:''}
      <div class="sc-items">${M.items.length?M.items.map(i=>`<div><span>${scLab(i)}</span><b class="${i.pts<0?'neg':'pos'}">${scPts(i.pts)}</b></div>`).join(''):'<div class="sc-none">ما فيه شي أثر على تقييم هذا الشهر</div>'}</div>`};
  draw();const y=+todayISO().slice(0,4);if(!scLeadYears[y]){await scLoadLead(y);if(selectedEmployeeId===id)draw()}
}
{const _r=window.renderEmployeeProfile;if(_r)window.renderEmployeeProfile=function(){const v=_r.apply(this,arguments);try{scRenderProfile()}catch(e){console.warn(e)}return v}}
/* تقرير ترتيب الفريق */
function scOpenReport(){showView('reportsView');const b=document.querySelector('.report-choice[data-report="score"]');if(b)selectReportType('score',b)}
async function renderScoreReport(){
  const box=document.getElementById('scoreReportBox');if(!box)return;
  if(!isAdmin()){box.innerHTML='<div class="empty">التقييم للأدمن فقط</div>';return}
  const ys=document.getElementById('scYear'),ps=document.getElementById('scPeriod');
  if(!ys.options.length){const cy=+todayISO().slice(0,4);[cy,cy-1].forEach(y=>ys.add(new Option(y,y)))}
  const year=+ys.value;box.innerHTML='<div class="empty">جاري الحساب...</div>';await scLoadLead(year);
  const per=ps.value,ym=per==='year'?null:`${year}-${per}`;
  if(ym&&ym>todayISO().slice(0,7)){box.innerHTML='<div class="empty">هذا الشهر ما بدأ للحين</div>';return}
  const rows=(state.employees||[]).map(e=>{const m=ym?scMonth(e.id,ym):scYearFull(e.id,year);return m?{e,score:m.score,items:m.items,rfd:ym?m.rfd:0}:null}).filter(Boolean)
    .sort((a,b)=>b.score-a.score||String(a.e.nameAr||a.e.name).localeCompare(String(b.e.nameAr||b.e.name),'ar'));
  if(!rows.length){box.innerHTML='<div class="empty">ما فيه بيانات</div>';return}
  const cnt=k=>rows.filter(r=>scColor(r.score)===k).length;
  box.innerHTML=`<div class="sc-legend"><span><i class="sc-dot sc-g"></i>90 وفوق · ${cnt('g')}</span><span><i class="sc-dot sc-y"></i>75–89 · ${cnt('y')}</span><span><i class="sc-dot sc-r"></i>تحت 75 · ${cnt('r')}</span></div>
  <div class="att-wrap"><table class="att-table sc-table"><thead><tr><th>#</th><th>الموظف</th><th>الباج</th><th>التقييم</th><th>وش أثر عليه</th>${ym?'':'<th>الأشهر</th>'}</tr></thead><tbody>
  ${rows.map((r,i)=>`<tr><td>${i+1}</td><td class="att-name"><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}</a></td><td>${esc(r.e.empId||'')}</td><td><b class="sc-pill sc-${scColor(r.score)}">${r.score}</b></td>
    <td class="sc-why">${r.items?(r.items.length?r.items.map(x=>`<span class="${x.pts<0?'neg':'pos'}">${scLab(x)} ${scPts(x.pts)}</span>`).join(''):'–')+(r.rfd>=3?'<span class="sc-warn-in">تكرار Remove From Duty</span>':''):''}</td>${ym?'':`<td>${scMonthsStrip(r.e.id,year)}</td>`}</tr>`).join('')}
  </tbody></table></div>`;
}
function scMonthsStrip(id,year){const now=todayISO(),cy=+now.slice(0,4),last=year<cy?12:+now.slice(5,7);let h='';for(let m=1;m<=last;m++){const s=scMonth(id,`${year}-${String(m).padStart(2,'0')}`).score;h+=`<span class="sc-mo sc-${scColor(s)}" title="${SC_MONTHS[m-1]}: ${s}">${s}</span>`}return `<div class="sc-strip">${h}</div>`}
{const _s=window.selectReportType;window.selectReportType=function(type,btn){_s(type,btn);if(type==='score'){const p=document.getElementById('scPeriod');if(p&&!p.dataset.init){p.value=todayISO().slice(5,7);p.dataset.init=1}renderScoreReport()}}}
