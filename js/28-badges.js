// ==================== شارات الإنجاز — كرت في ملف الموظف (للأدمن) ====================
// تنحسب تلقائي لكل سنة، وكل شارة مرة وحدة في السنة. نقاطها للتحفيز بس، ما تدخل في التقييم.
const BD_GATES=['STN# 01','STN# 04','STN# 05','STN# 06','STN# 07','STN# 10','STN# 16A','STN# 17'];
const BD_PATS=['05','06','07','08','09','010','011','012','013'].map(n=>`Patrol# (${n})`);
const BD_T={
  safety:['بلاغ عن مشكلة','Near Miss','اقتراح تطويري','Safety Suggestion','Observations By Email'],
  talk:['Safety Talk'],smug:['Smuggling Case'],letter:['شكر وتقدير','Appreciated Letter'],course:['Development Course']
};
const BD_LIST=[
  {id:'p3',name:'منضبط',desc:'3 شهور متتالية نظيفة',pts:2,ic:'clock'},
  {id:'p6',name:'منضبط ذهبي',desc:'6 شهور متتالية نظيفة',pts:5,ic:'clock2'},
  {id:'att',name:'حاضر دائماً',desc:'6 شهور متتالية نظيفة',pts:3,ic:'check'},
  {id:'safe',name:'عين السلامة',desc:'5 بلاغات سلامة (Near Miss / Safety Suggestion / Observations)',pts:3,ic:'eye',need:5,t:'safety'},
  {id:'talk',name:'صوت السلامة',desc:'5 Safety Talk',pts:2,ic:'mic',need:5,t:'talk'},
  {id:'smug',name:'صائد التهريب',desc:'أول Smuggling Case',pts:3,ic:'search',need:1,t:'smug'},
  {id:'letter',name:'شكر وتقدير',desc:'2 Appreciated Letter',pts:3,ic:'mail',need:2,t:'letter'},
  {id:'gates',name:'غطى كل البوابات',desc:'اشتغل في البوابات الثمان كلها',pts:3,ic:'gate'},
  {id:'pats',name:'غطى كل الدوريات',desc:'اشتغل في الدوريات التسع كلها',pts:3,ic:'route'},
  {id:'course',name:'متطور',desc:'3 Development Course',pts:2,ic:'book',need:3,t:'course'}
];
const BD_IC={
  clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>',
  clock2:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/><path d="M8 2.5h8"/>',
  check:'<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.5"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  search:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  gate:'<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6"/>',
  route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  book:'<path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5V5.5"/>'
};
let bdYearSel=null;
const bdMonthEnd=ym=>{const [y,m]=ym.split('-').map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)};
const bdFmt=d=>d?`${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`:'';
const bdNorm=l=>String(l||'').trim().replace(/^STN#\s*17A$/i,'STN# 17').replace(/^STN#?\s*/i,'STN# ').replace(/^Patrol#?\s*/i,'Patrol# ');
/* أطول سلسلة شهور نظيفة في السنة (الشهور المكتملة بس). شهر أغلبه إجازة ما يكسر السلسلة وما يحسب منها */
function bdStreak(empId,year,isBad,need){
  const today=todayISO(),leaves=(state.leaves||[]).filter(l=>l.employeeId===empId&&l.type!=='sick');
  let run=0,best=0,got=null;
  for(let m=1;m<=12;m++){
    const ym=`${year}-${String(m).padStart(2,'0')}`,from=ym+'-01',to=bdMonthEnd(ym);if(to>=today)break;
    if(isBad(from,to)){run=0;continue}
    let lv=0;for(let d=from;d<=to;d=addDaysISO(d,1))if(leaves.some(l=>l.start<=d&&l.end>=d))lv++;
    if(lv>=20)continue;
    run++;if(run>best)best=run;if(!got&&run>=need)got=to;
  }
  return {got,run,best};
}
async function bdCompute(empId,year){
  const recs=(state.records||[]).filter(r=>r.employeeId===empId&&String(r.date||'').startsWith(String(year)));
  const sick=(state.leaves||[]).filter(l=>l.employeeId===empId&&l.type==='sick');
  const ach=(state.achievements||[]).filter(a=>a.employeeId===empId&&String(a.date||'').startsWith(String(year))).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  // الشهر النظيف: بدون تأخير/استئذان/مرضية/غياب/Remove From Duty/Counseling
  const anyBad=(f,t)=>recs.some(r=>/^(Late|Excuse|M time|X-Time|Z-Time|Remove From Duty|Counseling Session)$/.test(r.type)&&r.date>=f&&r.date<=t)||sick.some(l=>l.start<=t&&l.end>=f);
  const lateBad=anyBad,attBad=anyBad;
  let rel=null;
  // المواقع: التوزيع الشهري + التحضير اليومي، مع تاريخ أول مرة لكل موقع
  const first={},seen=(loc,d)=>{const k=bdNorm(loc);if(!first[k]||d<first[k])first[k]=d};
  for(let m=1;m<=12;m++){const ym=`${year}-${String(m).padStart(2,'0')}`;if(ym+'-01'>todayISO())break;
    try{(getEmployeeLocationHistory(empId,year).find(x=>x.month===ym)?.locations||[]).forEach(l=>{const e=bdMonthEnd(ym);seen(l,e<todayISO()?e:todayISO())})}catch{}}
  try{const rows=typeof rlLoad==='function'?await rlLoad(year):[];
    if(typeof rlCompute==='function')rel=rlCompute(empId,rows,year).pct;
    rows.forEach(({day,data})=>[data,data?.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>(s.rows||[]).forEach(x=>{
      if((x.names||[]).some(n=>{const e=typeof thFindEmp==='function'?thFindEmp(n.n):null;return e&&e.id===empId}))seen(x.label,day)}))))}catch(e){console.warn(e)}
  const cover=list=>{const has=list.filter(l=>first[l]);return {n:has.length,of:list.length,got:has.length===list.length?has.map(l=>first[l]).sort().pop():null,miss:list.filter(l=>!first[l])}};
  const s3=bdStreak(empId,year,lateBad,3),s6=bdStreak(empId,year,lateBad,6),sa=bdStreak(empId,year,attBad,6),G=cover(BD_GATES),P=cover(BD_PATS);
  return BD_LIST.map(b=>{
    let got=null,left='';
    if(b.id==='p3'||b.id==='p6'||b.id==='att'){const S=b.id==='p3'?s3:b.id==='p6'?s6:sa,n=b.id==='p3'?3:6;
      if(rel!=null&&rel<70)left=`مقفلة: الاعتمادية ${rel} (تحت 70)`;else{got=S.got;if(!got)left=`السلسلة الحالية ${S.run} من ${n} شهور`}}
    else if(b.t){const L=ach.filter(a=>BD_T[b.t].includes(a.type));got=L.length>=b.need?L[b.need-1].date:null;if(!got)left=`${L.length} من ${b.need}`}
    else{const C=b.id==='gates'?G:P;got=C.got;if(!got)left=`${C.n} من ${C.of} · باقي: ${C.miss.map(l=>l.replace(/^STN#\s*/,'STN ').replace(/^Patrol#\s*\((\d+)\)$/,'P $1')).join('، ')}`}
    return {...b,got,left};
  });
}
async function bdRenderProfile(){
  const side=document.querySelector('#employeeProfileView .pf-side');if(!side)return;
  let box=document.getElementById('pfSideBadges');
  if(!isAdmin()){if(box)box.remove();return}
  if(!box){box=document.createElement('div');box.className='section';box.id='pfSideBadges';const after=document.getElementById('pfSideRel')||document.getElementById('pfSideScore');if(after)after.after(box);else side.prepend(box)}
  const id=typeof selectedEmployeeId!=='undefined'?selectedEmployeeId:null;if(!id){box.innerHTML='';return}
  const cy=+todayISO().slice(0,4),year=bdYearSel||cy,years=[cy,cy-1].filter(y=>y>=2026);
  const sel=years.length>1?`<select class="bd-ysel" onchange="bdYearSel=+this.value;bdRenderProfile()">${years.map(y=>`<option value="${y}" ${y===year?'selected':''}>${y}</option>`).join('')}</select>`:`<span class="bd-yl">${year}</span>`;
  const head=pts=>`<div class="pf-ph"><h3>الشارات</h3><div class="bd-hr">${pts!=null?`<span class="bd-pts"><b>${pts}</b> نقطة</span>`:''}${sel}</div></div>`;
  box.innerHTML=head(null)+'<div class="pf-body"><div class="bd-none">جاري الحساب...</div></div>';
  try{
    const L=await bdCompute(id,year);if(selectedEmployeeId!==id)return;
    const won=L.filter(b=>b.got).sort((a,b)=>a.got.localeCompare(b.got)),rest=L.filter(b=>!b.got),pts=won.reduce((s,b)=>s+b.pts,0);
    const tile=b=>`<div class="bd-t ${b.got?'on':'off'}" title="${esc(b.desc)}"><span class="bd-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${BD_IC[b.ic]}</svg></span><span class="bd-tx"><b>${esc(b.name)}</b><small>${b.got?`${bdFmt(b.got)} · <bdi dir="ltr">+${b.pts}</bdi>`:esc(b.left)}</small></span></div>`;
    box.innerHTML=head(pts)+`<div class="pf-body">
      ${won.length?`<div class="bd-g">${won.map(tile).join('')}</div>`:`<div class="bd-none">ما أخذ شارات في ${year} للحين</div>`}
      ${rest.length?`<div class="bd-sub">الباقية</div><div class="bd-g">${rest.map(tile).join('')}</div>`:''}
      <details class="bd-how"><summary>الشروط</summary><ul>${BD_LIST.map(b=>`<li><b>${esc(b.name)}</b> (<bdi dir="ltr">+${b.pts}</bdi>): ${esc(b.desc)}</li>`).join('')}</ul><p>الشهر النظيف: بدون تأخير ولا استئذان ولا مرضية ولا غياب ولا Remove From Duty ولا Counseling. شارات الانضباط والحضور تحتاج اعتمادية 70 أو أكثر في نفس السنة. كل شارة مرة وحدة في السنة. النقاط للتحفيز بس وما تدخل في التقييم. شهر أغلبه إجازة ما يكسر السلسلة وما ينحسب منها.</p></details></div>`;
  }catch(e){box.innerHTML=head(null)+`<div class="pf-body"><div class="bd-none">تعذر الحساب: ${esc(e.message||e)}</div></div>`}
}
{const s=document.createElement('style');s.textContent=`
#pfSideBadges .pf-ph{display:flex;align-items:center;justify-content:space-between;gap:8px}
#pfSideBadges .bd-hr{display:flex;align-items:center;gap:8px}#pfSideBadges .bd-pts{font-size:12px;color:var(--t2,#5d6b80)}#pfSideBadges .bd-pts b{font-size:15px;color:#8a5a00;font-variant-numeric:tabular-nums}
#pfSideBadges .bd-ysel{font:inherit;font-size:12px;padding:2px 6px;border-radius:8px}#pfSideBadges .bd-yl{font-size:12px;color:var(--t3,#8a96a8)}
#pfSideBadges .bd-g{display:grid;grid-template-columns:1fr;gap:6px}
#pfSideBadges .bd-t{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:10px;border:1px solid var(--line,#e6eaf0)}
#pfSideBadges .bd-ic{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center}
#pfSideBadges .bd-t.on{background:#fdf6e7;border-color:#f0dfb4}#pfSideBadges .bd-t.on .bd-ic{background:#f3d98f;color:#6b4500;box-shadow:inset 0 0 0 1px #e2c069}
#pfSideBadges .bd-t.off .bd-ic{background:var(--line,#eef1f5);color:#a6b0be}#pfSideBadges .bd-t.off .bd-tx b{color:var(--t3,#8a96a8);font-weight:500}
#pfSideBadges .bd-tx{display:flex;flex-direction:column;min-width:0}#pfSideBadges .bd-tx b{font-size:13px;font-weight:600}#pfSideBadges .bd-tx small{font-size:11.5px;color:var(--t3,#8a96a8);line-height:1.5}
#pfSideBadges .bd-t.on .bd-tx small{color:#8a5a00}
#pfSideBadges .bd-sub{font-size:12px;color:var(--t3,#8a96a8);margin:12px 0 6px}#pfSideBadges .bd-none{font-size:12.5px;color:var(--t3,#8a96a8)}
#pfSideBadges .bd-how{margin-top:10px;font-size:12px;color:var(--t2,#5d6b80)}#pfSideBadges .bd-how summary{cursor:pointer}#pfSideBadges .bd-how ul{margin:6px 0;padding-inline-start:18px;line-height:1.8}#pfSideBadges .bd-how p{margin:4px 0 0;line-height:1.7}`;document.head.appendChild(s)}
{const _r=window.renderEmployeeProfile;if(_r)window.renderEmployeeProfile=function(){const v=_r.apply(this,arguments);try{bdRenderProfile()}catch(e){console.warn(e)}return v}}
