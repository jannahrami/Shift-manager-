// ==================== (1) الراجعون من الإجازة + فحص التحضير ====================
// يضيف فوق جدول «متابعة الإجازات» سطر باللي يرجعون اليوم/بكره، وينبه لو للحين في L-Time/M-Time بتحضير يوم رجوعهم.
const RT_DAY_AR=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function rtReturning(){
  const t=todayISO(),tm=addDaysISO(t,1),out=[];
  (state.leaves||[]).forEach(l=>{if(l.status==='rejected')return;const rd=(typeof firstWorkDayAfterLeave==='function'?firstWorkDayAfterLeave(l.end)?.date:null)||addDaysISO(l.end,1);
    if(rd!==t&&rd!==tm)return;const e=(state.employees||[]).find(x=>x.id===l.employeeId);if(!e)return;
    // لو عنده إجازة ثانية تبدأ يوم الرجوع أو قبله فهو ما رجع فعلياً
    if((state.leaves||[]).some(o=>o!==l&&o.employeeId===l.employeeId&&o.start<=rd&&o.end>=rd))return;
    if(!out.some(x=>x.e.id===e.id))out.push({e,l,rd})});
  return out.sort((a,b)=>a.rd.localeCompare(b.rd));
}
const rtSheetCache={};
async function rtSheet(day){
  if(day in rtSheetCache&&Date.now()-rtSheetCache[day].at<60000)return rtSheetCache[day].d;
  let d=null;try{const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=eq.${day}&select=data`);if(r.ok){const j=await r.json();d=j[0]?.data||null}}catch{}
  rtSheetCache[day]={d,at:Date.now()};return d;
}
function rtInLeaveRows(sheet,emp){
  if(!sheet||typeof thFindEmp!=='function')return '';let hit='';
  [sheet,sheet.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>(s.rows||[]).forEach(x=>{const k=String(x.label||'').toLowerCase().replace(/\s+/g,'');
    if(k!=='l-time'&&k!=='m-time')return;(x.names||[]).forEach(n=>{if(thFindEmp(n.n)?.id===emp.id)hit=x.label})})));
  return hit;
}
async function renderReturningStrip(){
  const box=document.getElementById('currentLeaveTable');if(!box)return;
  let el=document.getElementById('rtStrip');const list=rtReturning();
  if(!list.length){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='rtStrip';el.className='rt-strip'}
  if(el.parentNode!==box.parentNode||el.nextSibling!==box)box.parentNode.insertBefore(el,box);
  const t=todayISO(),nm=e=>esc(e.nameAr||e.name);
  const draw=warn=>{el.innerHTML=`<div class="rt-h">يرجعون من الإجازة</div>${list.map(r=>`<div class="rt-row"><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${nm(r.e)}</a><span class="rt-when">${r.rd===t?'اليوم':'بكره'} · ${fmtDate(r.rd)}</span>${warn[r.e.id]?`<span class="rt-warn">للحين في ${esc(warn[r.e.id])} بتحضير ${r.rd===t?'اليوم':'بكره'} · رجّعه لموقعه</span>`:''}</div>`).join('')}`};
  draw({});
  if(!isAdmin())return;
  const warn={};for(const r of list){const sh=await rtSheet(r.rd);const h=rtInLeaveRows(sh,r.e);if(h)warn[r.e.id]=h}
  if(Object.keys(warn).length)draw(warn);
}

// ==================== (2) نمط الغياب في ملف الموظف (آخر 12 شهر) ====================
function absenceDays(id){
  const t=todayISO(),from=addDaysISO(t,-365),days=new Map();
  (state.records||[]).forEach(r=>{if(r.employeeId===id&&r.type==='M time'&&r.date>=from&&r.date<=t)days.set(r.date,'M time')});
  (state.leaves||[]).forEach(l=>{if(l.employeeId!==id||(l.type!=='sick'&&l.type!=='unplanned')||l.status==='rejected')return;
    for(let d=l.start<from?from:l.start;d<=l.end&&d<=t;d=addDaysISO(d,1))days.set(d,l.type==='sick'?'M time':'Unplanned')});
  return [...days.entries()].map(([d,k])=>({d,k})).sort((a,b)=>a.d.localeCompare(b.d));
}
function absencePattern(id){
  const list=absenceDays(id),n=list.length,wd=Array(7).fill(0);
  const off=d=>typeof groupShiftForDate==='function'&&groupShiftForDate(d)?.code==='OFF';
  const annual=(state.leaves||[]).filter(l=>l.employeeId===id&&l.type!=='sick'&&l.type!=='unplanned'&&l.status!=='rejected');
  let nearOff=0,nearLeave=0;
  list.forEach(({d})=>{wd[new Date(d+'T12:00:00').getDay()]++;
    if(off(addDaysISO(d,-1))||off(addDaysISO(d,1)))nearOff++;
    if(annual.some(l=>addDaysISO(l.end,1)===d||addDaysISO(l.start,-1)===d||addDaysISO(l.end,2)===d||addDaysISO(l.start,-2)===d))nearLeave++});
  const top=wd.indexOf(Math.max(...wd)),flags=[];
  if(n>=3&&wd[top]>=3&&wd[top]/n>=0.4)flags.push(`${wd[top]} من ${n} أيام يوم ${RT_DAY_AR[top]}`);
  if(n>=4&&nearOff/n>=0.6)flags.push(`${nearOff} من ${n} جنب إجازة الشفت (OFF)`);
  if(nearLeave>=2)flags.push(`${nearLeave} مرات قبل أو بعد إجازته السنوية مباشرة`);
  return {n,wd,top,flags,mt:list.filter(x=>x.k==='M time').length,un:list.filter(x=>x.k==='Unplanned').length};
}
function renderAbsenceCard(id){
  const side=document.querySelector('.pf-side');if(!side)return;
  let el=document.getElementById('pfSideAbsence');
  if(!isAdmin()||!id){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.className='section';el.id='pfSideAbsence';side.appendChild(el)}
  const P=absencePattern(id),max=Math.max(1,...P.wd);
  el.innerHTML=`<div class="pf-ph"><h3>نمط الغياب</h3><span>آخر 12 شهر</span></div><div class="pf-body">
   ${P.n?`<div class="ab-sum">${P.n} يوم غياب · M time ${P.mt}${P.un?` · Unplanned ${P.un}`:''}</div>
   <div class="ab-wd">${P.wd.map((c,i)=>`<div class="ab-c ${P.flags.length&&i===P.top&&c>=3?'hi':''}"><i style="height:${c?Math.max(6,Math.round(c/max*56)):2}px"></i><b>${c||''}</b><span>${RT_DAY_AR[i].replace('ال','').slice(0,3)}</span></div>`).join('')}</div>
   ${P.flags.length?P.flags.map(f=>`<div class="ab-flag">${f}</div>`).join(''):'<div class="ab-ok">ما فيه نمط واضح</div>'}`:'<div class="ab-ok">ما عنده غياب في آخر 12 شهر</div>'}</div>`;
}
document.addEventListener('DOMContentLoaded',()=>{
  const _c=window.renderCurrentLeaveTable;if(_c)window.renderCurrentLeaveTable=function(){const r=_c.apply(this,arguments);try{renderReturningStrip()}catch(e){console.warn(e)}return r};
  const _p=window.renderEmployeeProfile;if(_p)window.renderEmployeeProfile=function(){const r=_p.apply(this,arguments);try{renderAbsenceCard(selectedEmployeeId)}catch(e){console.warn(e)}return r};
});
