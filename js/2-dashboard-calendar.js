// ==================== الداشبورد ولوحة المؤشرات ====================
function employeeStatus(emp){
  const t=todayISO();
  const active=state.leaves.find(l=>l.employeeId===emp.id && l.start<=t && l.end>=t);
  return active ? {text:'إجازة',cls:'b-blue'}:{text:'دوام',cls:'b-green'};
}

function renderInsightsDashboard(){
  const box=document.getElementById('insightsDashboardBox');if(!box)return;
  const total=state.employees.length;
  const inLeave=state.employees.filter(e=>employeeStatus(e).text==='إجازة').length;
  const working=total-inLeave,workingPct=total?Math.round(working/total*100):0;
  const overCarry=state.employees.filter(e=>(Number(e.leaveBalance)||0)>9),overPct=total?Math.round(overCarry.length/total*100):0;
  const mr=insMarine(),mAttn=mr.expired.length+mr.d30.length+mr.d60.length,expiredPct=mr.withCard?Math.round(mAttn/mr.withCard*100):0;
  const ye=insYearEnd(),lostPct=total?Math.round(ye.needs.length/total*100):0;
  const blocks=insShiftBlocks(8),fullN=blocks.filter(b=>b.max>=INS_CAP[b.code]).length,nearN=blocks.filter(b=>b.max===INS_CAP[b.code]-1).length;
  const t=todayISO(),dd=new Date(t+'T12:00:00');
  const sub=document.getElementById('dashSub');if(sub)sub.textContent=`${dd.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long'})} ${dd.getDate()} ${INS_MONTHS[dd.getMonth()]} ${dd.getFullYear()} · ${total} موظف`;
  const kpi=(o)=>`<div class="kpi ${o.lvl||''} ${o.go?'ins-link':''}" ${o.go?`onclick="insGo('${o.go}')"`:''}><div class="kpi-top"><span>${o.label}</span>${o.badge?`<em class="kpi-badge ${o.lvl}">${o.badge}</em>`:''}</div><div class="kpi-num">${o.num}${o.of!=null?`<small>/${o.of}</small>`:''}</div>${o.pct!=null?`<div class="kpi-bar"><i style="width:${Math.min(100,o.pct)}%"></i></div>`:''}<div class="kpi-foot">${o.foot}</div></div>`;
  box.innerHTML=[
    kpi({label:'على رأس العمل',num:working,of:total,pct:workingPct,foot:`${workingPct}% حاضرين · ${inLeave} في إجازة`,lvl:'ok'}),
    kpi({label:'ضغط الشفتات',num:fullN,foot:fullN?`شفت ممتلئ خلال 8 أسابيع${nearN?` · ${nearN} قريب يمتلئ`:''}`:nearN?`${nearN} شفت باقي فيه مكان واحد`:'كل الشفتات فيها مجال',lvl:fullN?'bad':nearN?'warn':'ok',badge:fullN?'ممتلئ':nearN?'انتبه':'سليم',go:'insSecLoad'}),
    kpi({label:'رصيد فوق حد الترحيل',num:overCarry.length,of:total,pct:overPct,foot:`رصيدهم أكثر من 9 أيام`,lvl:overCarry.length?'warn':'ok',go:'insSecYE'}),
    kpi({label:'أيام لازم تنصرف',num:formatDays(ye.excessTotal),foot:`قبل 31 ديسمبر · باقي ${ye.daysLeft} يوم`,lvl:ye.excessTotal?(ye.daysLeft<=60?'bad':'warn'):'ok',badge:ye.excessTotal?`${ye.needs.length} موظف`:'سليم',go:'insSecYE'}),
    kpi({label:'Marine ID',num:mAttn,foot:`${mr.expired.length} منتهية · ${mr.d30.length+mr.d60.length} خلال 60 يوم`,lvl:mr.expired.length?'bad':mAttn?'warn':'ok',badge:mr.expired.length?'منتهية':mAttn?'تجديد':'سارية',go:'insSecMarine'})
  ].join('');

  renderInsightsAttention(mr,ye,blocks);renderInsightsShiftLoad(blocks);renderInsightsYearEnd(ye);renderInsightsMonths();renderInsightsMarine(mr);renderInsightsRecords();insApplyCollapsed();
}
/* ===== أقسام تنطوي وتنفتح + التنقل من البطاقات ===== */
function insCollapsedSet(){try{return new Set(JSON.parse(localStorage.getItem('smInsCollapsed')||'[]'))}catch(e){return new Set()}}
function insApplyCollapsed(){const c=insCollapsedSet();document.querySelectorAll('#insightsView .ins-sec').forEach(s=>s.classList.toggle('collapsed',c.has(s.id)))}
function insToggleSec(id,open){
  const sec=document.getElementById(id);if(!sec)return;
  const c=insCollapsedSet(),willOpen=open??sec.classList.contains('collapsed');
  sec.classList.toggle('collapsed',!willOpen);willOpen?c.delete(id):c.add(id);
  try{localStorage.setItem('smInsCollapsed',JSON.stringify([...c]))}catch(e){}
}
function insGo(id){insToggleSec(id,true);const sec=document.getElementById(id);if(sec)sec.scrollIntoView({behavior:'smooth',block:'start'})}
document.addEventListener('click',e=>{
  const h=e.target.closest('#insightsView .ins-toggle');if(!h||e.target.closest('button'))return;
  insToggleSec(h.closest('.ins-sec').id);
});
/* ===== يحتاج انتباهك: كل اللي يحتاج تصرف في مكان واحد، الأهم أول ===== */
function renderInsightsAttention(mr,ye,blocks){
  const box=document.getElementById('insightsAttention');if(!box)return;
  const today=todayISO(),nm=e=>esc(rosterEmployeeName(e)||e?.name||'');
  const chips=list=>`<div class="who">${list.slice(0,8).map(x=>`<span>${x}</span>`).join('')}${list.length>8?`<span class="more">+${list.length-8}</span>`:''}</div>`;
  const sd=d=>{const x=new Date(d+'T12:00:00');return `${x.getDate()} ${INS_MONTHS[x.getMonth()]}`};
  const items=[];
  if(mr.expired.length)items.push({lvl:'red',ic:'🪪',t:`${mr.expired.length} بطاقة Marine منتهية`,s:'ما يقدرون يدخلون الموقع لين تتجدد',go:'insSecMarine',w:mr.expired.map(r=>nm(r.e))});
  blocks.filter(b=>b.max>=INS_CAP[b.code]).forEach(b=>items.push({lvl:'red',ic:'⛔',t:`شفت ${INS_WORD[b.code]} ممتلئ (${b.max}/${INS_CAP[b.code]})`,s:`${sd(b.start)} – ${sd(b.end)}${b.start<=today?' · الحين':''} · لا تعتمد إجازة جديدة فيه`,go:'insSecLoad',w:[...b.who.keys()].map(id=>nm(state.employees.find(x=>x.id===id)))}));
  const noPlan=ye.needs.filter(r=>!r.upDays),partial=ye.needs.filter(r=>r.upDays);
  if(noPlan.length)items.push({lvl:ye.daysLeft<=60?'red':'amber',ic:'⏳',t:`${noPlan.length} موظف رصيدهم فوق 9 وما جدولوا ولا يوم`,s:`مجموع ${formatDays(noPlan.reduce((a,r)=>a+r.excess,0))} يوم لازم ينصرف · باقي ${ye.daysLeft} يوم على نهاية السنة`,go:'insSecYE',w:noPlan.map(r=>`${nm(r.e)} · ${formatDays(r.excess)}`)});
  if(mr.d30.length)items.push({lvl:'amber',ic:'🪪',t:`${mr.d30.length} بطاقة Marine تنتهي خلال 30 يوم`,s:'ابدأ التجديد الحين',go:'insSecMarine',w:mr.d30.map(r=>`${nm(r.e)} · ${r.days} يوم`)});
  const near=blocks.filter(b=>b.max===INS_CAP[b.code]-1);
  if(near.length)items.push({lvl:'amber',ic:'⚠️',t:`${near.length} شفت باقي فيه مكان واحد`,s:'أي إجازة زيادة فيها تملّي الشفت',go:'insSecLoad',w:near.map(b=>`${INS_WORD[b.code]} ${sd(b.start)}`)});
  if(partial.length)items.push({lvl:'amber',ic:'📅',t:`${partial.length} موظف جدولوا إجازة بس الرصيد لسا فوق 9`,s:'يحتاجون يجدولون أيام زيادة قبل 31 ديسمبر',go:'insSecYE',w:partial.map(r=>`${nm(r.e)} · ${formatDays(r.excess)}`)});
  box.innerHTML=(items.length?items.map(i=>`<div class="ins-attn-i ${i.lvl}" onclick="insGo('${i.go}')"><div class="ic">${i.ic}</div><div class="tx"><b>${i.t}</b><small>${i.s}</small>${i.w.length?chips(i.w):''}</div><span class="go">‹</span></div>`).join(''):'<div class="ins-attn-i ok"><div class="ic">✅</div><div class="tx"><b>كل شي تمام</b><small>ما فيه شفت ممتلئ ولا بطاقة منتهية ولا رصيد معلّق</small></div></div>');
}
/* توزيع الإجازات على أشهر السنة: الإجازات المدخلة + خطة الإجازة المعتمدة (اللي ما تحولت لإجازة بعد) */
const INS_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
let insMonthsYear=null,insMonthSel=0;const insPlanCache={};
async function insLoadPlans(year){
  if(!session||insPlanCache[year])return;
  try{
    const [plans,st]=await Promise.all([lpApi(`/rest/v1/leave_plans?year=eq.${year}&select=employee_id,name,assigned_month,status,dates_status`),lpApi(`/rest/v1/leave_plan_settings?year=eq.${year}&select=max_per_month`)]);
    insPlanCache[year]={plans:plans||[],max:st?.[0]?.max_per_month||null};
  }catch(e){insPlanCache[year]={plans:[],max:null}}
  if(insMonthsYear===year)renderInsightsMonths();
}
function insMonthData(year){
  const emps=new Map(state.employees.map(e=>[e.id,e])),notLeave=typeof LP_NOT_LEAVE!=='undefined'?LP_NOT_LEAVE:/cour|دورة|تدريب|training/i;
  const months=Array.from({length:12},()=>({entered:new Map(),planned:new Map()}));
  (state.leaves||[]).forEach(l=>{
    if(!emps.has(l.employeeId)||notLeave.test(l.note||''))return;
    for(let m=0;m<12;m++){
      const ms=`${year}-${String(m+1).padStart(2,'0')}-01`,me=addDaysISO(m===11?`${year+1}-01-01`:`${year}-${String(m+2).padStart(2,'0')}-01`,-1);
      if(l.start>me||l.end<ms)continue;
      const days=diffDays(l.end<me?l.end:me,l.start>ms?l.start:ms)+1,cur=months[m].entered.get(l.employeeId)||0;
      months[m].entered.set(l.employeeId,cur+days);
    }
  });
  const pc=insPlanCache[year];
  (pc?.plans||[]).forEach(p=>{
    if(p.status!=='approved'||p.dates_status==='approved')return;
    const m=months[p.assigned_month-1];if(!m.entered.has(String(p.employee_id)))m.planned.set(String(p.employee_id),p.name);
  });
  return {months,max:pc?.max||null};
}
function renderInsightsMonths(){
  const box=document.getElementById('insightsMonths'),tabs=document.getElementById('insMonthsTabs');if(!box)return;
  const cy=Number(todayISO().slice(0,4));if(!insMonthsYear)insMonthsYear=cy;
  tabs.innerHTML=[cy,cy+1].map(y=>`<button class="secondary ${insMonthsYear===y?'on':''}" onclick="insMonthsYear=${y};insMonthSel=0;renderInsightsMonths()">${y}</button>`).join('');
  if(!insPlanCache[insMonthsYear])insLoadPlans(insMonthsYear);
  const {months,max}=insMonthData(insMonthsYear);
  const totals=months.map(m=>m.entered.size+m.planned.size),top=Math.max(max||0,...totals,1)+1;
  const curM=insMonthsYear===cy?Number(todayISO().slice(5,7)):0;
  box.innerHTML=`<div class="ins-months">${max?`<div class="ins-cap" style="bottom:${Math.round(max/top*180)+22}px"><span>الحد ${max} في الشهر</span></div>`:''}${months.map((m,i)=>{
      const n=totals[i],over=max&&n>max,days=[...m.entered.values()].reduce((a,b)=>a+b,0);
      const h=v=>Math.round(v/top*180);
      return `<div class="ins-m ${over?'over':''} ${insMonthSel===i+1?'sel':''}" onclick="insMonthSel=${i+1};renderInsightsMonths()" title="${days} يوم إجازة مدخلة"><b>${n||''}</b><div class="stack"><i style="height:${h(m.entered.size)}px"></i>${m.planned.size?`<i class="plan" style="height:${h(m.planned.size)}px"></i>`:''}</div><small style="${curM===i+1?'color:var(--text);font-weight:800':''}">${INS_MONTHS[i]}</small></div>`}).join('')}</div>
    <div class="ins-legend"><span><i></i>إجازة مدخلة في البرنامج</span><span><i class="plan"></i>خطة إجازة معتمدة (ما انحددت تواريخها بعد)</span>${max?`<span style="color:#c0303f">- - الحد الشهري في خطة الإجازة</span>`:''}<span>اضغط على أي شهر عشان تشوف الأسماء</span></div>
    ${insMonthSel?insMonthDetail(months[insMonthSel-1],insMonthSel):''}`;
}
function insMonthDetail(m,month){
  const name=id=>{const e=state.employees.find(x=>x.id===id);return esc(rosterEmployeeName(e)||e?.name||'')};
  const ent=[...m.entered.entries()].sort((a,b)=>b[1]-a[1]).map(([id,d])=>`<span>${name(id)} · ${d} يوم</span>`).join('');
  const pl=[...m.planned.entries()].map(([id,n])=>`<span class="plan">${name(id)||esc(n)} · مخطط</span>`).join('');
  return `<div class="ins-mdetail"><b>${INS_MONTHS[month-1]} ${insMonthsYear}</b> — ${m.entered.size+m.planned.size} موظف${m.planned.size?` (منهم ${m.planned.size} من خطة الإجازة)`:''}<div class="who">${ent+pl||'<span>ما فيه أحد مجاز</span>'}</div></div>`;
}
/* بطاقات Marine: بس الموظفين اللي عندهم صلاحية دخول (عندهم تاريخ) */
function insMarine(){
  const t=todayISO(),rows=state.employees.map(e=>({e,exp:marineExpiryFor(e)})).filter(r=>r.exp).map(r=>({...r,days:diffDays(r.exp,t)})).sort((a,b)=>a.days-b.days);
  return {withCard:rows.length,expired:rows.filter(r=>r.days<0),d30:rows.filter(r=>r.days>=0&&r.days<=30),d60:rows.filter(r=>r.days>30&&r.days<=60)};
}
function renderInsightsMarine(mr=insMarine()){
  const box=document.getElementById('insightsMarine');if(!box)return;
  const k=document.getElementById('insMarineKicker');if(k)k.textContent=`${mr.withCard} موظف عندهم صلاحية دخول`;
  const fd=d=>{const x=new Date(d+'T12:00:00');return `${x.getDate()} ${INS_MONTHS[x.getMonth()]} ${x.getFullYear()}`};
  const row=r=>`<div class="ye-r"><div><b>${esc(rosterEmployeeName(r.e)||r.e.name)}</b><small>#${esc(r.e.empId||'-')} · تنتهي ${fd(r.exp)}</small></div><span class="tag ${r.days<0?'lose':r.days<=30?'warn':'soon'}">${r.days<0?`منتهية من ${-r.days} يوم`:r.days===0?'تنتهي اليوم':`باقي ${r.days} يوم`}</span></div>`;
  const grp=(title,list)=>list.length?`<h4 class="ins-mgrp">${title} (${list.length})</h4>${list.map(row).join('')}`:'';
  const all=grp('منتهية',mr.expired)+grp('تنتهي خلال 30 يوم',mr.d30)+grp('تنتهي خلال 31 – 60 يوم',mr.d60);
  box.innerHTML=`<div class="ins-ye-list">${all||'<div class="empty">كل البطاقات سارية لأكثر من 60 يوم 👌</div>'}</div>`;
}
/* ضغط الإجازات على كل شفت (7 أيام) خلال الأسابيع الجاية، مقابل الحد */
const INS_CAP={N:6,A:5,M:5},INS_WORD={N:'ليل',A:'مساء',M:'صباح'};
function insShiftBlocks(weeks=8){
  const today=todayISO(),end=addDaysISO(today,weeks*7),blocks=new Map();
  const emps=new Map(state.employees.map(e=>[e.id,e]));
  const leaves=(state.leaves||[]).filter(l=>emps.has(l.employeeId)&&l.end>=today&&l.start<=end);
  for(let d=today;d<=end;d=addDaysISO(d,1)){
    const sh=groupShiftForDate(d);if(!INS_CAP[sh.code])continue;
    const idx=((diffDays(d,SHIFT_ANCHOR)%28)+28)%28,start=addDaysISO(d,-(idx-sh.from));
    const key=sh.code+start;
    if(!blocks.has(key))blocks.set(key,{code:sh.code,start,end:addDaysISO(start,sh.to-sh.from),max:0,who:new Map()});
    const b=blocks.get(key),on=leaves.filter(l=>l.start<=d&&l.end>=d);
    b.max=Math.max(b.max,on.length);on.forEach(l=>b.who.set(l.employeeId,l));
  }
  return [...blocks.values()];
}
let insLoadSel=null;
function renderInsightsShiftLoad(rows=insShiftBlocks(8)){
  const box=document.getElementById('insightsShiftLoad');if(!box)return;
  const today=todayISO();
  if(!rows.length){box.innerHTML='<div class="empty">لا توجد شفتات</div>';return}
  const sd=d=>{const x=new Date(d+'T12:00:00');return `${x.getDate()} ${INS_MONTHS[x.getMonth()]}`};
  if(insLoadSel&&!rows.some(b=>b.code+b.start===insLoadSel))insLoadSel=null;
  const tiles=rows.map(b=>{
    const cap=INS_CAP[b.code],cls=b.max>=cap?'full':b.max>=cap-1?'near':b.max?'some':'free',now=b.start<=today&&b.end>=today,k=b.code+b.start;
    return `<button class="ins-tile ${cls} ${now?'now':''} ${insLoadSel===k?'sel':''}" onclick="insLoadSel=insLoadSel==='${k}'?null:'${k}';renderInsightsShiftLoad()"><div class="t-h"><b>${INS_WORD[b.code]}</b>${now?'<em>الحين</em>':''}</div><small>${sd(b.start)} – ${sd(b.end)}</small><div class="t-n">${b.max}<span>/${cap}</span></div><div class="t-dots">${Array.from({length:cap},(_,i)=>`<i class="${i<b.max?'on':''}"></i>`).join('')}</div></button>`;
  }).join('');
  const sel=rows.find(b=>b.code+b.start===insLoadSel);
  const detail=sel?`<div class="ins-mdetail"><b>${INS_WORD[sel.code]} · ${sd(sel.start)} – ${sd(sel.end)}</b> — أعلى عدد مجازين في يوم واحد ${sel.max} من ${INS_CAP[sel.code]}<div class="who">${[...sel.who.values()].map(l=>{const e=state.employees.find(x=>x.id===l.employeeId);return `<span>${esc(rosterEmployeeName(e)||e?.name||'')} · ${sd(l.start>sel.start?l.start:sel.start)}–${sd(l.end<sel.end?l.end:sel.end)}</span>`}).join('')||'<span>ما فيه أحد مجاز</span>'}</div></div>`:'';
  box.innerHTML=`<div class="ins-tiles">${tiles}</div><div class="ins-legend"><span><i style="background:#2fb872"></i>فيه مجال</span><span><i style="background:#e8a83c"></i>باقي مكان واحد</span><span><i style="background:#e0475a"></i>ممتلئ</span><span>الحد: ليل 6 · صباح ومساء 5 · اضغط على أي شفت تشوف الأسماء</span></div>${detail}`;
}
/* تصفية الأرصدة قبل 31 ديسمبر. الرصيد ينخصم وقت إدخال الإجازة، فالزايد عن 9 هو اللي لازم ينصرف قبل نهاية السنة (ما يترحّل). */
function insYearEnd(){
  const today=todayISO(),year=today.slice(0,4),yearEnd=year+'-12-31',daysLeft=diffDays(yearEnd,today)+1;
  const rows=state.employees.map(e=>{
    const bal=Number(e.leaveBalance)||0,excess=Math.max(0,bal-9);
    const upcoming=(state.leaves||[]).filter(l=>l.employeeId===e.id&&l.end>=today&&l.start<=yearEnd);
    const upDays=upcoming.reduce((s,l)=>s+diffDays(l.end>yearEnd?yearEnd:l.end,l.start>today?l.start:today)+1,0);
    return {e,bal,excess,upcoming,upDays};
  });
  const needs=rows.filter(r=>r.excess>0).sort((a,b)=>b.excess-a.excess);
  return {year,daysLeft,rows,needs,excessTotal:needs.reduce((s,r)=>s+r.excess,0),upcomingDays:rows.reduce((s,r)=>s+r.upDays,0),scheduledPeople:rows.filter(r=>r.upDays>0).length};
}
function renderInsightsYearEnd(ye=insYearEnd()){
  const box=document.getElementById('insightsYearEnd');if(!box)return;
  const k=document.getElementById('insightsYearEndKicker');if(k)k.textContent=`باقي ${ye.daysLeft} يوم على 31 ديسمبر ${ye.year}`;
  const top=Math.max(9,...ye.needs.map(r=>r.bal)),w=v=>(v/top*100).toFixed(1);
  const list=ye.needs.map(r=>`<div class="ye-r"><div><b>${esc(rosterEmployeeName(r.e)||r.e.name)}</b><small>#${esc(r.e.empId||'-')} · الرصيد ${formatDays(r.bal)} يوم${r.upDays?` · عنده ${r.upDays} يوم إجازة مجدولة قبل نهاية السنة`:' · ما عنده إجازة مجدولة'}</small><div class="ye-bar" title="9 أيام تترحّل · ${formatDays(r.excess)} لازم تنصرف"><i class="keep" style="width:${w(9)}%"></i><i class="ex" style="width:${w(r.excess)}%"></i></div></div><span class="tag ${r.upDays?'warn':'lose'}">يحتاج ${formatDays(r.excess)} يوم</span></div>`).join('');
  box.innerHTML=`<div class="ins-ye-top"><div class="${ye.excessTotal?'bad':''}"><b>${formatDays(ye.excessTotal)}</b><span>يوم لازم تنصرف قبل نهاية السنة</span></div><div><b>${ye.needs.length}</b><span>موظف رصيده فوق 9</span></div><div><b>${ye.upcomingDays}</b><span>يوم إجازة مجدولة لين نهاية السنة</span></div><div><b>${ye.daysLeft}</b><span>يوم باقي على نهاية السنة</span></div></div>
  ${list?'<div class="ins-legend" style="margin:0 0 6px"><span><i style="background:#9fd9b8"></i>يترحّل (9 أيام)</span><span><i style="background:#e0475a"></i>لازم ينصرف قبل 31 ديسمبر</span></div>':''}<div class="ins-ye-list">${list||'<div class="empty">كل الأرصدة ضمن حد الترحيل 👌 ما فيه أحد يحتاج يصرف رصيد</div>'}</div>
  <p class="small-note" style="margin-top:8px">نظام الشركة ما يرحّل أكثر من 9 أيام، فالزايد لازم يتجدول إجازة قبل 31 ديسمبر. الرصيد ينخصم وقت إدخال الإجازة، فالرقم هنا هو الباقي بعد الإجازات المدخلة.</p>`;
}

function exportLeaveInsightsPDF(){
  const today=todayISO(),year=today.slice(0,4),yearStart=year+'-01-01',yearEnd=year+'-12-31',total=state.employees.length;
  const yearLeaves=state.leaves.filter(l=>l.type!=='sick'&&l.start<=yearEnd&&l.end>=yearStart);
  const takenLeaves=yearLeaves.filter(l=>l.start<=today);
  const needs=state.employees.filter(e=>(Number(e.leaveBalance)||0)>9).sort((a,b)=>Number(b.leaveBalance)-Number(a.leaveBalance));
  const excessDays=needs.reduce((sum,e)=>sum+Math.max(0,(Number(e.leaveBalance)||0)-9),0);
  const completionPct=yearLeaves.length?Math.round(takenLeaves.length/yearLeaves.length*100):0,needsPct=total?Math.round(needs.length/total*100):0;
  const rows=needs.map((e,i)=>`<tr><td>${i+1}</td><td>${esc(e.name)}</td><td>${esc(e.empId)}</td><td>${formatDays(e.leaveBalance)} يوم</td><td>${formatDays(Number(e.leaveBalance)-9)} يوم</td></tr>`).join('');
  const win=window.open('','_blank');if(!win){alert('اسمح بالنوافذ المنبثقة لتصدير PDF');return}
  win.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>Leave Balance Indicators ${year}</title><style>
    *{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{font-family:Arial,Tahoma,sans-serif;margin:0;padding:28px;color:#172033;background:#fff}header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #315fe7;padding-bottom:14px;margin-bottom:20px}h1{font-size:23px;margin:0 0 5px}.sub{font-size:11px;color:#64748b}.charts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}.card{border:1px solid #d8e0ea;border-radius:16px;padding:15px;display:flex;align-items:center;gap:14px}.donut{--pct:0;--color:#315fe7;width:88px;height:88px;flex:0 0 auto;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--color) calc(var(--pct)*1%),#e2e8f0 0);position:relative}.donut:before{content:"";position:absolute;inset:11px;border-radius:50%;background:#fff}.donut b{position:relative;font-size:19px}.card h2{font-size:15px;margin:0 0 7px}.card p{font-size:11px;color:#64748b;line-height:1.5;margin:0}.card strong{display:block;margin-top:8px;font-size:13px}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px}.summary div{background:#eef3fb;border-radius:12px;padding:13px;text-align:center}.summary b{display:block;font-size:22px}.summary span{font-size:10px;color:#64748b}table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #d8e0ea;text-align:right;font-size:11px}th{background:#e9eef6}h3{font-size:16px;margin:0 0 10px}.empty{padding:24px;text-align:center;background:#f1f5f9;border-radius:12px;color:#64748b}@page{size:A4 landscape;margin:10mm}
  </style></head><body><header><div><h1>مؤشرات استخدام وتصفية رصيد الإجازات</h1><div class="sub">Group A · السنة ${year}</div></div><div class="sub">تاريخ التقرير: ${fmtDate(today)}</div></header>
  <div class="charts"><div class="card"><div class="donut" style="--pct:${needsPct};--color:#f59e0b"><b>${needsPct}%</b></div><div><h2>موظفون يحتاجون تصفية</h2><p>رصيدهم يتجاوز حد الترحيل وهو 9 أيام.</p><strong>${needs.length} من ${total} موظف</strong></div></div><div class="card"><div><h2>الإجازات المدخلة والمأخوذة</h2><p>مقارنة الإجازات المسجلة مع التي بدأ الموظفون فيها فعليًا.</p><strong>${yearLeaves.length} مدخلة · ${takenLeaves.length} مأخوذة</strong></div></div><div class="card"><div class="donut" style="--pct:${completionPct};--color:#16a085"><b>${completionPct}%</b></div><div><h2>نسبة الإنجاز</h2><p>الإجازات المأخوذة من إجمالي الإجازات المدخلة.</p><strong>${takenLeaves.length} من ${yearLeaves.length} إجازة</strong></div></div></div>
  <div class="summary"><div><b>${yearLeaves.length}</b><span>الإجازات المدخلة</span></div><div><b>${takenLeaves.length}</b><span>الإجازات المأخوذة</span></div><div><b>${needs.length}</b><span>يحتاجون تصفية</span></div><div><b>${formatDays(excessDays)}</b><span>إجمالي أيام التصفية</span></div></div>
  <h3>تفاصيل الموظفين المطلوب تصفية أرصدتهم</h3>${needs.length?`<table><thead><tr><th>#</th><th>الموظف</th><th>رقم الباج</th><th>الرصيد الحالي</th><th>المطلوب تصفيته</th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">جميع أرصدة الموظفين ضمن حد الترحيل</div>'}
  </body></html>`);
  win.document.close();win.focus();setTimeout(()=>win.print(),300);
}

// ==================== التنبيهات والبحث الشامل ====================
function getUpcomingNotifications(days=7){
  const t=todayISO(),items=[];
  state.leaves.forEach(l=>{
    const e=state.employees.find(x=>x.id===l.employeeId);if(!e)return;
    const ds=diffDays(l.start,t),de=diffDays(l.end,t);
    if(ds>=0&&ds<=days)items.push({date:l.start,icon:'🟡',title:e.name,text:ds===0?'تبدأ إجازته اليوم':`تبدأ إجازته بعد ${ds} ${ds===1?'يوم':'أيام'}`,employeeId:e.id});
    if(de>=0&&de<=days)items.push({date:l.end,icon:'🟢',title:e.name,text:de===0?'آخر يوم إجازة اليوم':`موعد عودته بعد ${de} ${de===1?'يوم':'أيام'}`,employeeId:e.id});
  });
  state.personalNotes.forEach(n=>{
    const d=diffDays(n.date,t);
    if(d>=0&&d<=days)items.push({date:n.date,icon:'📌',title:d===0?'ملاحظة اليوم':'ملاحظة قادمة',text:n.text});
  });
  return items.sort((a,b)=>a.date.localeCompare(b.date));
}
function renderNotificationBadge(){
  const count=getUpcomingNotifications().length,el=document.getElementById('notifyCount');
  el.textContent=count>99?'99+':count;el.classList.toggle('show',count>0);
}
function openNotifications(){
  const items=getUpcomingNotifications(),box=document.getElementById('notificationList');
  box.innerHTML=items.length?items.map(n=>`<div class="notification-item" ${n.employeeId?`onclick="closeModal('notificationsModal');openEmployeeProfile('${n.employeeId}')" style="cursor:pointer"`:''}>
    <div class="notification-icon">${n.icon}</div><div><div class="name">${esc(n.title)}</div><div class="meta">${fmtDate(n.date)} · ${esc(n.text)}</div></div>
  </div>`).join(''):'<div class="empty">لا توجد تنبيهات خلال 7 أيام 👌</div>';
  document.getElementById('notificationsModal').classList.add('show');
}

function renderGlobalSearch(){
  const input=document.getElementById('globalSearchInput'),box=document.getElementById('globalSearchResults');
  const q=input.value.trim().toLowerCase();
  if(!q){box.classList.remove('show');box.innerHTML='';return}
  const matches=state.employees.filter(e=>e.name.toLowerCase().includes(q)||(e.nameAr||'').toLowerCase().includes(q)||(e.empId||'').toLowerCase().includes(q)).slice(0,10);
  box.innerHTML=matches.length?matches.map(e=>{
    const leaves=state.leaves.filter(l=>l.employeeId===e.id).length,records=state.records.filter(r=>r.employeeId===e.id).length;
    return `<div class="search-result" onclick="selectGlobalEmployee('${e.id}')"><div class="name">${esc(e.nameAr||e.name)}</div><div class="meta">#${esc(e.empId)} · ${leaves} إجازة · ${records} ملاحظة</div></div>`;
  }).join(''):'<div class="empty">لا يوجد موظف مطابق</div>';
  box.classList.add('show');
}

// ==================== التقويم (Calendar) ====================
function calendarDateISO(year,month,day){
  return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
/* عرض فترة محددة (من/إلى) بدل الشهر */
let calendarRange=null;
function applyCalendarRange(){
  const f=document.getElementById('calRangeFrom').value,t=document.getElementById('calRangeTo').value;
  if(!f||!t){alert('اختر تاريخ البداية والنهاية');return}
  if(t<f){alert('تاريخ النهاية لازم يكون بعد البداية');return}
  if(diffDays(t,f)>120){alert('الفترة طويلة — اختر 120 يوم أو أقل');return}
  calendarRange={from:f,to:t};calendarMonth=f.slice(0,7);renderLeaveCalendar();
}
function clearCalendarRange(){calendarRange=null;const a=document.getElementById('calRangeFrom'),b=document.getElementById('calRangeTo');if(a)a.value='';if(b)b.value='';renderLeaveCalendar()}
function calendarRangeTitle(r){const o={day:'numeric',month:'long'},f=new Date(r.from+'T12:00:00'),t=new Date(r.to+'T12:00:00');if(f.getFullYear()!==t.getFullYear())o.year='numeric';
  return `من ${f.toLocaleDateString('ar-SA-u-ca-gregory',o)} إلى ${t.toLocaleDateString('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'})}`}
function exportCalendarExcel(){
  if(!calendarRange){exportLeavesExcel(calendarMonth);return}
  const {from,to}=calendarRange;
  const rows=state.leaves.filter(l=>l.start<=to&&l.end>=from).map(l=>({leave:l,employee:state.employees.find(e=>e.id===l.employeeId)})).filter(x=>x.employee).sort((a,b)=>a.leave.start.localeCompare(b.leave.start));
  if(!rows.length){alert('لا توجد إجازات في الفترة المحددة');return}
  downloadCsv(`Group_A_Leaves_${from}_to_${to}.csv`,['Employee Name / اسم الموظف','Badge Number / رقم الباج','Leave From / من','Leave To / إلى','Total Days / عدد الأيام'],rows.map(({leave,employee})=>[employee.name,employee.empId,leave.start,leave.end,diffDays(leave.end,leave.start)+1]));
}
function changeCalendarMonth(step){
  calendarRange=null;
  let [year,month]=calendarMonth.split('-').map(Number);
  month+=step;if(month<1){month=12;year--}if(month>12){month=1;year++}
  calendarMonth=`${year}-${String(month).padStart(2,'0')}`;renderLeaveCalendar();
}
function goCalendarToday(){calendarRange=null;calendarMonth=todayISO().slice(0,7);renderLeaveCalendar()}
function prepareCalendarEmail(){
  renderLeaveCalendar();
  const monthName=document.getElementById('calendarTitle').textContent;
  const originalTitle=document.title;
  document.title=`Group A Leave and Shift Calendar - ${monthName}`;
  window.print();
  document.title=originalTitle;
  setTimeout(()=>{
    if(!confirm('بعد حفظ التقويم بصيغة PDF، اضغط موافق لفتح رسالة البريد وإرفاق الملف.'))return;
    const subject=`Group A Leave and Shift Calendar - ${monthName}`;
    const body=`Dear Sir,\n\nPlease find attached the Group A leave and shift calendar for ${monthName}.\n\nBest regards,`;
    window.location.href=`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },250);
}
function renderLeaveCalendar(){
  const box=document.getElementById('leaveCalendar'),weekdays=document.getElementById('calendarWeekdays');
  if(!box||!weekdays)return;
  const [year,month]=calendarMonth.split('-').map(Number);
  const firstDay=new Date(year,month-1,1).getDay();
  const daysInMonth=new Date(year,month,0).getDate();
  document.getElementById('calendarTitle').textContent=new Date(year,month-1,1).toLocaleDateString('ar-SA-u-ca-gregory',{month:'long',year:'numeric'});
  weekdays.innerHTML=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map(d=>`<div class="calendar-weekday">${d}</div>`).join('');
  const clr=document.getElementById('calRangeClear');if(clr)clr.style.display=calendarRange?'':'none';
  let html='',totalCells=Math.ceil((firstDay+daysInMonth)/7)*7,gridStart=null;
  if(calendarRange){
    const f=new Date(calendarRange.from+'T12:00:00');gridStart=addDaysISO(calendarRange.from,-f.getDay());
    totalCells=Math.ceil((diffDays(calendarRange.to,gridStart)+1)/7)*7;
    document.getElementById('calendarTitle').textContent=calendarRangeTitle(calendarRange);
  }
  box.dataset.weeks=String(totalCells/7);
  const monthsAr=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  for(let i=0;i<totalCells;i++){
    let day=i-firstDay+1,date,dayLabel;
    if(calendarRange){
      date=addDaysISO(gridStart,i);
      if(date<calendarRange.from||date>calendarRange.to){html+='<div class="calendar-day other"></div>';continue}
      day=Number(date.slice(8));
      const mi=Number(date.slice(5,7));dayLabel=day.toLocaleString('ar-SA')+(date===calendarRange.from||day===1?` <span class="cal-mtag cal-m${mi%2}">${monthsAr[mi-1]}</span>`:'');
    }else{
      if(day<1||day>daysInMonth){html+='<div class="calendar-day other"></div>';continue}
      date=calendarDateISO(year,month,day);dayLabel=day.toLocaleString('ar-SA');
    }
    const groupShift=groupShiftForDate(date);
    const dayLeaves=state.leaves.filter(l=>l.start<=date&&l.end>=date).sort((a,b)=>a.start.localeCompare(b.start));
    const capacityClass=dayLeaves.length>6?'capacity-exceeded':dayLeaves.length===6?'capacity-full':'';
    const capacityLabel=dayLeaves.length>6?`<span class="capacity-label exceeded">تجاوز ${dayLeaves.length}/6</span>`:dayLeaves.length===6?'<span class="capacity-label">مكتمل 6/6</span>':'';
    const events=dayLeaves.map(l=>{
      const e=state.employees.find(x=>x.id===l.employeeId);if(!e)return '';
      const type=l.start===date?'start':l.end===date?'end':'active';
      const displayName=rosterEmployeeName(e);
      return `<button class="calendar-event ${type}${l.type==='sick'?' sick':''}" title="${esc(displayName)}${l.type==='sick'?' · M time (مرضية)':''}" onclick="openEmployeeProfile('${e.id}')">${l.type==='sick'?'🩺 ':''}${esc(displayName)}</button>`;
    }).join('');
    const shiftTag=`<div class="calendar-shift-tag ${groupShift.cls}" title="${groupShift.name}"><span>${groupShift.code}</span><small>${groupShift.arabic}</small></div>`;
    html+=`<div class="calendar-day ${date===todayISO()?'today':''} ${capacityClass}"><div class="calendar-day-number">${dayLabel}</div>${shiftTag}${capacityLabel}${events}</div>`;
  }
  box.innerHTML=html;
}

// ==================== دورة الشفت، التذكيرات اليومية والأسبوعية ====================
const SHIFT_ANCHOR='2026-08-30';
const SHIFT_CYCLE=[
  {from:0,to:6,code:'N',name:'Night',arabic:'ليلي',cls:'shift-night'},
  {from:7,to:8,code:'OFF',name:'Off',arabic:'راحة',cls:'shift-off'},
  {from:9,to:15,code:'A',name:'Afternoon',arabic:'مسائي',cls:'shift-afternoon'},
  {from:16,to:17,code:'OFF',name:'Off',arabic:'راحة',cls:'shift-off'},
  {from:18,to:24,code:'M',name:'Morning',arabic:'صباحي',cls:'shift-morning'},
  {from:25,to:27,code:'OFF',name:'Off',arabic:'راحة',cls:'shift-off'}
];
function groupShiftForDate(date){
  const raw=diffDays(date,SHIFT_ANCHOR),day=((raw%28)+28)%28;
  return SHIFT_CYCLE.find(s=>day>=s.from&&day<=s.to)||SHIFT_CYCLE[0];
}
function shiftPickerLabel(shift){
  if(shift.code==='M')return 'صباح';
  if(shift.code==='A')return 'ظهر';
  if(shift.code==='N')return 'ليل';
  return 'أوف';
}
function openShiftDatePicker(targetId){
  shiftDatePickerTarget=targetId;
  const selected=document.getElementById(targetId)?.value;
  shiftDatePickerMonth=(selected&&/^\d{4}-\d{2}-\d{2}$/.test(selected)?selected:todayISO()).slice(0,7);
  const labels={leaveStart:'اختيار بداية الإجازة',leaveEnd:'اختيار نهاية الإجازة',leaveRangeStart:'اختيار بداية فترة البحث',leaveRangeEnd:'اختيار نهاية فترة البحث'};
  document.getElementById('datePickerTargetLabel').textContent=labels[targetId]||'اختيار التاريخ';
  renderShiftDatePicker();document.getElementById('shiftDatePickerModal').classList.add('show');
}
function changeDatePickerMonth(step){
  let [year,month]=shiftDatePickerMonth.split('-').map(Number);month+=step;
  if(month<1){month=12;year--}if(month>12){month=1;year++}
  shiftDatePickerMonth=`${year}-${String(month).padStart(2,'0')}`;renderShiftDatePicker();
}
function goDatePickerToday(){shiftDatePickerMonth=todayISO().slice(0,7);renderShiftDatePicker()}
function chooseShiftDate(date){
  const input=document.getElementById(shiftDatePickerTarget);if(!input)return;
  input.value=date;
  const pairedEnd=shiftDatePickerTarget==='leaveStart'?'leaveEnd':shiftDatePickerTarget==='leaveRangeStart'?'leaveRangeEnd':'';
  if(pairedEnd){const end=document.getElementById(pairedEnd);if(end?.value&&end.value<date)end.value=''}
  closeModal('shiftDatePickerModal');
}
function renderShiftDatePicker(){
  const grid=document.getElementById('shiftDateGrid'),weekdays=document.getElementById('shiftDateWeekdays');if(!grid||!weekdays)return;
  const [year,month]=shiftDatePickerMonth.split('-').map(Number),firstDay=new Date(year,month-1,1).getDay(),daysInMonth=new Date(year,month,0).getDate();
  document.getElementById('datePickerTitle').textContent=new Date(year,month-1,1).toLocaleDateString('ar-SA-u-ca-gregory',{month:'long',year:'numeric'});
  weekdays.innerHTML=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map(x=>`<div>${x}</div>`).join('');
  const selected=document.getElementById(shiftDatePickerTarget)?.value||'';let html='';
  for(let i=0;i<42;i++){
    const day=i-firstDay+1;if(day<1||day>daysInMonth){html+='<div class="shift-date-day empty"></div>';continue}
    const date=calendarDateISO(year,month,day),shift=groupShiftForDate(date);
    html+=`<button type="button" class="shift-date-day ${date===selected?'selected':''}" onclick="chooseShiftDate('${date}')"><span class="shift-date-number">${day}</span><span class="shift-date-label ${shift.cls}">${shift.code} · ${shiftPickerLabel(shift)}</span></button>`;
  }
  grid.innerHTML=html;
}
function addDaysISO(date,days){
  const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function shortDate(date){
  return new Date(date+'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory',{day:'numeric',month:'long'});
}
function shiftPeriodEnd(date,code){
  let end=date;
  for(let i=1;i<=28;i++){
    const next=addDaysISO(date,i);if(groupShiftForDate(next).code!==code)break;end=next;
  }
  return end;
}
function shiftPeriodStart(date,code){
  let start=date;
  for(let i=1;i<=28;i++){
    const previous=addDaysISO(date,-i);if(groupShiftForDate(previous).code!==code)break;start=previous;
  }
  return start;
}
function nextWorkingShift(date,currentCode){
  for(let i=1;i<=35;i++){
    const nextDate=addDaysISO(date,i),info=groupShiftForDate(nextDate);
    if(info.code!=='OFF'&&info.code!==currentCode)return {date:nextDate,...info};
  }
  return null;
}
function firstWorkDayAfterLeave(endDate){
  for(let i=1;i<=7;i++){
    const date=addDaysISO(endDate,i),shift=groupShiftForDate(date);
    if(shift.code!=='OFF')return {date,...shift};
  }
  return null;
}
function renderDashboardShift(){
  const code=document.getElementById('dashboardShiftCode');
  if(!code)return;
  const t=todayISO(),current=groupShiftForDate(t),end=shiftPeriodEnd(t,current.code),next=nextWorkingShift(t,current.code);
  code.textContent=current.code;
  document.getElementById('dashboardShiftName').textContent=current.code==='OFF'?'يوم راحة':({N:'شفت الليل',A:'شفت المساء',M:'شفت الصباح'}[current.code]||current.name);
  document.getElementById('dashboardShiftPeriod').textContent=current.code==='OFF'?`الراحة مستمرة حتى ${shortDate(end)}`:`${current.arabic} حتى ${shortDate(end)}`;
  document.getElementById('dashboardNextShift').textContent=next?`القادم: ${({N:'ليل',A:'مساء',M:'صباح'}[next.code]||next.name)} — ${shortDate(next.date)}`:'—';
  renderConditionalReminder();
  renderReminderCards();
  renderLatestUpdatesCard();
}
const SHIFT_CONDITIONAL_REMINDERS=[
  {shift:'A',weekday:0,title:'Weekly Fence and Light Inspection'},
  {shift:'M',weekday:5,title:'Gate and Patrol Check'},
  {shift:'N',weekday:5,title:'Weapons Inspection'}
];
function conditionalShiftReminder(date){
  const shift=groupShiftForDate(date),weekday=new Date(date+'T12:00:00').getDay();
  return SHIFT_CONDITIONAL_REMINDERS.find(r=>r.shift===shift.code&&r.weekday===weekday)||null;
}
function personalNotesForToday(){
  return state.personalNotes.filter(n=>n.date===todayISO());
}
function upcomingLeaveReminders(){
  const target=addDaysISO(todayISO(),2);
  const items=[];
  state.leaves.forEach(leave=>{
    if(leave.start===target)items.push(`${aiEmployeeName(leave.employeeId)} يبدأ إجازته بعد يومين`);
    const returnDuty=firstWorkDayAfterLeave(leave.end);
    const returnDate=returnDuty?.date||addDaysISO(leave.end,1);
    if(returnDate===target)items.push(`${aiEmployeeName(leave.employeeId)} راجع من الإجازة بعد يومين`);
  });
  return items;
}
function todaySummaryItems(){
  const items=[];
  const shift=conditionalShiftReminder(todayISO());
  if(shift)items.push(shift.title);
  personalNotesForToday().forEach(n=>items.push(n.text));
  items.push(...upcomingLeaveReminders());
  return items;
}
function todaySummaryItemsTyped(){
  const items=[];
  const shift=conditionalShiftReminder(todayISO());
  if(shift)items.push({type:'shift',text:shift.title});
  personalNotesForToday().forEach(n=>items.push({type:'personal',text:n.text}));
  upcomingLeaveReminders().forEach(text=>items.push({type:'leave',text}));
  return items;
}
/* 3 تأخيرات أو أكثر هالسنة بعد آخر Counseling Session ← تنبيه */
/* ===== سلّم الانضباط للتأخير (يصفر كل سنة) =====
   3 تأخيرات ← Counseling. بعدها كل ما يوصل مجموع دقايق التأخير من بعد آخر إجراء 30 د أو أكثر ← الخطوة اللي بعدها:
   Memo ← Memo ← Memo ← Warning Notice ← Dismissal Warning.
   الـ Memo ينتهي لو مرت 3 شهور من آخر Memo بدون أي تأخير: يبقى في السجل بس ما ينحسب، ويرجع الموظف لبعد الـ Counseling. */
const LADDER_MIN=30,LADDER_ACTIONS=['Counseling Session','Memo to File','Warning Notice','Dismissal Warning'];
function addMonthsISO(d,n){const [y,m,dd]=d.split('-').map(Number),t=new Date(Date.UTC(y,m-1+n,1)),last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();t.setUTCDate(Math.min(dd,last));return t.toISOString().slice(0,10)}
function lateLadder(empId,asOf){
  asOf=asOf||todayISO();const y=asOf.slice(0,4);
  const rs=(state.records||[]).filter(r=>r.employeeId===empId&&String(r.date||'').slice(0,4)===y&&r.date<=asOf);
  const lates=rs.filter(r=>r.type==='Late').sort((a,b)=>a.date.localeCompare(b.date)),acts=rs.filter(r=>LADDER_ACTIONS.includes(r.type)).sort((a,b)=>a.date.localeCompare(b.date));
  const lateIn=(a,b)=>lates.some(l=>l.date>a&&l.date<=b);
  let C=null,memos=[],W=null,D=null,expired=0,lastAct='';
  const expireCheck=until=>{if(W||!memos.length)return;const lm=memos[memos.length-1].date,end=addMonthsISO(lm,3);if(end<=until&&!lateIn(lm,end)){expired+=memos.length;memos=[]}};
  acts.forEach(a=>{expireCheck(a.date);if(a.type==='Counseling Session')C=C||a;else if(a.type==='Memo to File')memos.push(a);else if(a.type==='Warning Notice')W=W||a;else D=D||a;lastAct=a.date});
  expireCheck(asOf);
  const since=lates.filter(l=>l.date>lastAct),mins=since.reduce((n,l)=>n+(Number(l.minutes)||0),0);
  let need=null,label='';
  if(!C&&!memos.length&&!W&&!D){if(lates.length>=3){need='Counseling Session';label='Counseling Session'}}
  else if(mins>=LADDER_MIN&&!D){
    if(!W&&memos.length<3){need='Memo to File';label=`Memo to File (${['الأول','الثاني','الثالث'][memos.length]})`}
    else if(!W){need='Warning Notice';label='Warning Notice'}
    else{need='Dismissal Warning';label='Dismissal Warning'}
  }
  const stage=D?'Dismissal Warning':W?'Warning Notice':memos.length?`Memo ${memos.length}/3`:C?'Counseling':'—';
  const memoEnds=!W&&memos.length?addMonthsISO(memos[memos.length-1].date,3):'';
  return {year:y,lates:lates.length,C:!!C,memos:memos.length,W:!!W,D:!!D,expired,stage,since:since.length,mins,need,label,memoEnds,afterD:!!D&&mins>=LADDER_MIN};
}
function lateCounselingAlerts(){
  return state.employees.map(e=>{const L=lateLadder(e.id),name=e.nameAr||e.name;
    if(L.need==='Counseling Session')return {id:e.id,name,n:L.lates,year:L.year,need:L.need,text:`${name}: تأخر ${L.lates} مرات (${L.year}) — يحتاج Counseling Session`};
    if(L.need)return {id:e.id,name,n:L.since,year:L.year,need:L.need,text:`${name}: تأخير ${fmtMins(L.mins)} بعد ${L.stage==='Counseling'?'الـ Counseling':L.stage} — يحتاج ${L.label}`};
    if(L.afterD)return {id:e.id,name,n:L.since,year:L.year,need:'',text:`${name}: تأخير ${fmtMins(L.mins)} بعد Dismissal Warning — راجع الإدارة`};
    return null}).filter(Boolean);
}
function renderLatestUpdatesCard(){
  const box=document.getElementById('latestUpdatesBox');if(!box)return;
  const latest=[...state.updates].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,3);
  box.innerHTML=latest.length?latest.map(u=>reminderItemHtml(u.text,fmtDate(String(u.createdAt).slice(0,10)))).join(''):reminderEmpty();
}
function renderTopAlerts(){
  const box=document.getElementById('topAlerts');if(!box)return;
  const list=typeof isAdmin==='function'&&!isAdmin()?[]:[...lateCounselingAlerts().map(a=>({id:a.id,t:a.text})),...(typeof excuseHoursAlerts==='function'?excuseHoursAlerts():[]).map(a=>({id:a.id,t:`${a.name}: استئذان ${fmtMins(a.m)} هذا الشهر — تعدّى 8 ساعات`}))];
  box.style.display=list.length?'':'none';
  box.innerHTML=list.length?`<div class="ta-head">⚠️ تنبيهات (${list.length})</div>${list.map(a=>`<button type="button" class="ta-item" onclick="openEmployeeProfile('${a.id}')">${esc(a.t)}</button>`).join('')}`:'';
}
function renderConditionalReminder(){
  renderTopAlerts();
  const box=document.getElementById('conditionalShiftReminder');if(!box)return;
  const items=todaySummaryItemsTyped();
  box.style.display=items.length?'flex':'none';
  const REMINDER_ICON={shift:'🛡️',personal:'📝',leave:'🧳',late:'⚠️'};
  box.innerHTML=items.map(i=>i.emp?`<span class="late-alert" role="button" tabindex="0" onclick="openEmployeeProfile('${i.emp}')">${REMINDER_ICON[i.type]} ${esc(i.text)}</span>`:`<span>${REMINDER_ICON[i.type]||'📋'} ${esc(i.text)}</span>`).join('');
}
function reminderItemHtml(name,meta){return `<div class="reminder-item"><div class="rt-name">${esc(name)}</div><div class="rt-meta">${esc(meta)}</div></div>`}
function reminderEmpty(){return '<div class="reminder-item rt-meta">لا يوجد</div>'}
function renderReminderCards(){
  const todayBox=document.getElementById('reminderTodayBox');
  const upcomingBox=document.getElementById('reminderUpcomingBox');
  const returningBox=document.getElementById('reminderReturningBox');
  const expiredBox=document.getElementById('reminderExpiredBox');
  if(!todayBox||!upcomingBox||!returningBox||!expiredBox)return;

  /* تذكيرات اليوم — نفس conditionalShiftReminder وpersonalNotesForToday الموجودتين */
  const todayItems=[];
  const shiftReminder=conditionalShiftReminder(todayISO());
  if(shiftReminder)todayItems.push(reminderItemHtml(shiftReminder.title,'تذكير الشفت اليوم'));
  personalNotesForToday().forEach(n=>todayItems.push(reminderItemHtml(n.text,'اليوم')));
  todayBox.innerHTML=todayItems.length?todayItems.join(''):reminderEmpty();

  /* إجازات قادمة وراجعون — نفس منطق upcomingLeaveReminders موزّع على بطاقتين بدل نص واحد مدمج */
  const target=addDaysISO(todayISO(),2);
  const upcoming=[],returning=[];
  state.leaves.forEach(leave=>{
    if(leave.start===target)upcoming.push(reminderItemHtml(aiEmployeeName(leave.employeeId),'يبدأ إجازته في '+fmtDate(leave.start)));
    const returnDuty=firstWorkDayAfterLeave(leave.end);
    const returnDate=returnDuty?.date||addDaysISO(leave.end,1);
    if(returnDate===target)returning.push(reminderItemHtml(aiEmployeeName(leave.employeeId),'يرجع تقريبًا في '+fmtDate(returnDate)));
  });
  upcomingBox.innerHTML=upcoming.length?upcoming.join(''):reminderEmpty();
  returningBox.innerHTML=returning.length?returning.join(''):reminderEmpty();

  /* بطاقات بحرية منتهية — نفس marineStatus المستخدمة أصلًا بـrenderMarineAlert */
  const expired=state.employees.filter(e=>marineStatus(e).kind==='expired');
  expiredBox.innerHTML=expired.length?expired.map(e=>reminderItemHtml(aiDisplayEmployee(e),'منتهية منذ '+fmtDate(marineExpiryFor(e)))).join(''):reminderEmpty();
}
// ==================== جدول الشفتات (عرض شهري بسيط) ====================
function changeScheduleMonth(step){
  let [year,month]=scheduleMonth.split('-').map(Number);month+=step;
  if(month<1){month=12;year--}if(month>12){month=1;year++}
  scheduleMonth=`${year}-${String(month).padStart(2,'0')}`;renderShiftSchedule();
}
function goScheduleToday(){scheduleMonth=todayISO().slice(0,7);renderShiftSchedule()}
function renderShiftSchedule(){
  const grid=document.getElementById('scheduleGrid'),weekdays=document.getElementById('scheduleWeekdays');
  if(!grid||!weekdays)return;
  const t=todayISO(),current=groupShiftForDate(t),currentEnd=shiftPeriodEnd(t,current.code),next=nextWorkingShift(t,current.code);
  const currentCard=document.getElementById('todayShiftCard'),nextCard=document.getElementById('nextShiftCard');
  currentCard.className=`shift-status-card ${current.cls}`;
  currentCard.innerHTML=`<div class="shift-card-label">دوام اليوم</div><strong>${current.code} · ${current.name}</strong><div class="meta">${current.arabic} حتى ${shortDate(currentEnd)}</div>`;
  nextCard.className=`shift-status-card ${next.cls}`;
  nextCard.innerHTML=`<div class="shift-card-label">الشفت القادم</div><strong>${next.code} · ${next.name}</strong><div class="meta">يبدأ ${shortDate(next.date)}</div>`;
  const [year,month]=scheduleMonth.split('-').map(Number),firstDay=new Date(year,month-1,1).getDay(),daysInMonth=new Date(year,month,0).getDate();
  document.getElementById('scheduleTitle').textContent=new Date(year,month-1,1).toLocaleDateString('ar-SA-u-ca-gregory',{month:'long',year:'numeric'});
  weekdays.innerHTML=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'].map(d=>`<div class="schedule-weekday">${d}</div>`).join('');
  let html='';
  for(let i=0;i<42;i++){
    const day=i-firstDay+1;
    if(day<1||day>daysInMonth){html+='<div class="schedule-day empty"></div>';continue}
    const date=calendarDateISO(year,month,day),info=groupShiftForDate(date);
    html+=`<div class="schedule-day ${date===t?'today':''}"><div class="schedule-day-number">${day.toLocaleString('ar-SA')}</div><div class="schedule-shift-code ${info.cls}">${info.code}</div><div class="schedule-shift-name">${info.arabic}</div></div>`;
  }
  grid.innerHTML=html;
}

/* ===== أعلى الموظفين: M time · Late · Excuse · Medical release ===== */
const INS_REC_TYPES=[['M time','M time','b-blue'],['Late','Late · تأخير','b-red'],['Excuse','Excuse · استئذان','b-yellow'],['Medical release','Medical release','b-green']];
let insRec=null; /* {mode:'year'|'custom', year, from, to} */
function insRecRange(){
  if(!insRec){const y=new Date().getFullYear();insRec={mode:'year',year:y,from:`${y}-01-01`,to:todayISO()}}
  return insRec.mode==='year'?{from:`${insRec.year}-01-01`,to:`${insRec.year}-12-31`}:{from:insRec.from||'0000-01-01',to:insRec.to||'9999-12-31'};
}
function insRecSet(k,v){insRecRange();if(k==='year'){insRec.mode='year';insRec.year=Number(v)}else if(k==='custom'){insRec.mode='custom'}else{insRec[k]=v;insRec.mode='custom'}renderInsightsRecords()}
function renderInsightsRecords(){
  const box=document.getElementById('insightsRecords'),bar=document.getElementById('insRecRange');if(!box||!bar)return;
  const {from,to}=insRecRange(),recs=(state.records||[]).filter(r=>r.date&&r.date>=from&&r.date<=to);
  const years=[...new Set([new Date().getFullYear(),...(state.records||[]).map(r=>Number(String(r.date||'').slice(0,4))).filter(Boolean)])].sort((a,b)=>b-a);
  bar.innerHTML=`<div class="ins-tabs">${years.map(y=>`<button class="secondary ${insRec.mode==='year'&&insRec.year===y?'on':''}" onclick="insRecSet('year',${y})">${y}</button>`).join('')}<button class="secondary ${insRec.mode==='custom'?'on':''}" onclick="insRecSet('custom')">تواريخ محددة</button></div>
    ${insRec.mode==='custom'?`<label>من <input type="date" value="${esc(insRec.from)}" onchange="insRecSet('from',this.value)"></label><label>إلى <input type="date" value="${esc(insRec.to)}" onchange="insRecSet('to',this.value)"></label>`:''}`;
  const k=document.getElementById('insRecKicker');if(k)k.textContent=insRec.mode==='year'?`سنة ${insRec.year} كاملة`:`من ${fmtDate(from)} إلى ${fmtDate(to)}`;
  const emp=id=>(state.employees||[]).find(e=>String(e.id)===String(id));
  box.innerHTML=INS_REC_TYPES.map(([type,label,cls])=>{
    const c=new Map();recs.filter(r=>r.type===type).forEach(r=>c.set(r.employeeId,(c.get(r.employeeId)||0)+1));
    const total=[...c.values()].reduce((a,b)=>a+b,0);
    const nm=e=>{const f=rosterEmployeeName(e)||e.name;return typeof lpShortName==='function'?lpShortName(f):f};
    const top=[...c.entries()].map(([id,n])=>({e:emp(id),id,n})).filter(x=>x.e).sort((a,b)=>b.n-a.n||String(nm(a.e)).localeCompare(String(nm(b.e)),'ar')).slice(0,5);
    const max=top[0]?.n||1;
    return `<div class="ins-rec-card"><div class="ins-rec-h"><span class="badge ${cls}">${esc(label)}</span><small>${total} مرة · ${c.size} موظف</small></div>
      ${top.length?top.map((x,i)=>`<button class="ins-rec-r" onclick="openEmployeeProfile('${esc(x.id)}')" title="${esc(rosterEmployeeName(x.e)||x.e.name)} · فتح الملف"><span class="i">${i+1}</span><span class="n"><b>${esc(nm(x.e))}</b><i style="width:${Math.round(x.n/max*100)}%"></i></span><span class="c">${x.n}</span></button>`).join(''):'<div class="empty">ما فيه سجلات في هذي الفترة</div>'}</div>`;
  }).join('');
}
