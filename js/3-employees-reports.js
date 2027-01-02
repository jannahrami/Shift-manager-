// ==================== رسائل واتساب وحالة الإجازة والتنبيهات ====================
function selectGlobalEmployee(id){
  document.getElementById('globalSearchInput').value='';document.getElementById('globalSearchResults').classList.remove('show');openEmployeeProfile(id);
}

function rosterLocationForDate(employee,date){
  const preferred=date.slice(0,7),months=Object.keys(state.monthlySchedules||{}).sort((a,b)=>a===preferred?-1:b===preferred?1:b.localeCompare(a));
  for(const month of months){
    const period=state.monthlySchedulePeriods?.[month]||monthBounds(month);
    if(!period||date<period.start||date>period.end)continue;
    const schedule=state.monthlySchedules[month]||{};
    const match=Object.entries(schedule).find(([,ids])=>Array.isArray(ids)&&ids.includes(employee.id));
    if(match)return match[0].split('|').slice(1).join('|');
  }
  const daily=state.shifts.find(s=>s.employeeId===employee.id);
  return daily?.post||employee.location||'لم يتم تحديده بعد';
}
function leaveReturnMessage(employee,leave){
  const daysToEnd=diffDays(leave.end,todayISO()),returnDuty=firstWorkDayAfterLeave(leave.end);
  const endText=daysToEnd===0?'تنتهي إجازتك اليوم':daysToEnd===1?'تنتهي إجازتك غدًا':daysToEnd===2?'تنتهي إجازتك بعد يومين':daysToEnd===3?'تنتهي إجازتك بعد 3 أيام':`تنتهي إجازتك بتاريخ ${fmtDate(leave.end)}`;
  const returnDate=returnDuty?.date||addDaysISO(leave.end,1),shift=returnDuty?'ال'+returnDuty.arabic:'لم يتم تحديده بعد',location=rosterLocationForDate(employee,returnDate);
  return `عزيزي ${rosterEmployeeName(employee)}، ${endText}، وموعد عودتك للعمل بتاريخ ${fmtDate(returnDate)}، على الشفت ${shift}، في الموقع ${location}.`;
}
function leaveStartMessage(employee,leave){
  return `عزيزي ${rosterEmployeeName(employee)}، نذكّرك بأن إجازتك تبدأ بتاريخ ${fmtDate(leave.start)}. نتمنى لك إجازة سعيدة.`;
}
function sendLeaveWhatsApp(employeeId,leaveId,type){
  const employee=state.employees.find(e=>e.id===employeeId),leave=state.leaves.find(l=>l.id===leaveId);if(!employee||!leave)return;
  const phone=normalizeSaudiPhone(employee.phone);
  if(!phone){alert(`لا يوجد رقم جوال صحيح للموظف ${rosterEmployeeName(employee)}. أضف الرقم من تعديل بيانات الموظف.`);return}
  const message=type==='start'?leaveStartMessage(employee,leave):leaveReturnMessage(employee,leave);
  const url=`https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const opened=window.open(url,'_blank');if(!opened)window.location.href=url;
}

function aiOpenWhatsApp(employee,message){
  const phone=normalizeSaudiPhone(employee?.phone),text=String(message||'').trim().slice(0,1500);
  if(!phone)return {ok:false,error:`لا يوجد رقم جوال صحيح للموظف ${aiDisplayEmployee(employee)}. أضف الرقم من بيانات الموظف أولًا.`};
  if(!text)return {ok:false,error:'نص رسالة واتساب فارغ.'};
  const url=`https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  const opened=window.open(url,'_blank');if(!opened)window.location.href=url;
  return {ok:true,phone:localPhone(phone),message:text};
}

function renderCurrentLeaveTable(){
  const box=document.getElementById('currentLeaveTable');
  const count=document.getElementById('currentLeaveCount');
  if(!box||!count)return;
  const t=todayISO();
  const active=state.leaves
    .filter(l=>(l.start<=t&&l.end>=t)||(diffDays(l.start,t)>0&&diffDays(l.start,t)<=SOON_DAYS))
    .sort((a,b)=>a.start.localeCompare(b.start));
  count.textContent=`${active.length} ${active.length===1?'موظف':'موظفين'}`;
  if(!active.length){
    box.innerHTML='<div class="empty">لا توجد إجازات حالية أو تبدأ خلال 3 أيام</div>';
    return;
  }
  const rows=active.map(l=>{
    const e=state.employees.find(x=>x.id===l.employeeId);
    if(!e)return '';
    const untilStart=diffDays(l.start,t),remaining=Math.max(0,diffDays(l.end,t));
    const returnDuty=firstWorkDayAfterLeave(l.end);
    let status,remainingText,rowClass;
    if(untilStart>0){
      status={cls:'b-yellow',text:'إجازته قريبة'};rowClass='status-yellow';
      remainingText=untilStart===1?'تبدأ غدًا':`تبدأ بعد ${untilStart} أيام`;
    }else if(remaining<=SOON_DAYS){
      status={cls:'b-green',text:'راجع قريب'};rowClass='status-green';
      remainingText=remaining===0?'اليوم آخر يوم':remaining===1?'يوم واحد':`${remaining} يوم`;
    }else{
      status={cls:'b-blue',text:'في إجازة'};rowClass='status-blue';
      remainingText=`${remaining} يوم`;
    }
    /* واتساب: تذكير بداية الإجازة (قريبة أو تبدأ اليوم) أو تذكير الرجوع (راجع قريب) — كان في قسم «تنبيهات الإجازات» */
    const waType=untilStart>=0?'start':rowClass==='status-green'?'return':'',hasPhone=!!normalizeSaudiPhone(e.phone);
    const waBtn=waType?`<button class="secondary ${hasPhone?'whatsapp-btn':''}" ${hasPhone?'':'disabled'} onclick="sendLeaveWhatsApp('${e.id}','${l.id}','${waType}')">${hasPhone?'واتساب':'لا يوجد رقم'}</button>`:'';
    return `<tr class="${rowClass}">
      <td><div class="employee-cell"><div class="avatar">${esc(initials(e.name))}</div><div><div class="name">${esc(e.name)}</div><div class="meta">#${esc(e.empId)}</div><span class="badge ${status.cls} employee-status-inline">${status.text}</span></div></div></td>
      <td>${fmtDate(l.start)}</td>
      <td>${fmtDate(l.end)}</td>
      <td><span class="days-remaining">${remainingText}</span>${returnDuty?`<div class="return-shift ${returnDuty.cls}"><span>العودة: ${returnDuty.arabic}</span><small>${fmtDate(returnDuty.date)}</small></div>`:''}</td>
      <td><span class="badge ${status.cls}">${status.text}</span></td>
      <td>${waBtn}</td>
    </tr>`;
  }).join('');
  box.innerHTML=`<div class="leave-table-wrap"><table class="leave-table">
    <thead><tr><th>الموظف</th><th>بداية الإجازة</th><th>نهاية الإجازة</th><th>المتبقي</th><th>الحالة</th><th>تذكير</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

function personalNoteStatus(date){
  const days=diffDays(date,todayISO());
  if(days<0)return {text:'فات موعدها',cls:'b-neutral',when:fmtDate(date)};
  if(days===0)return {text:'اليوم',cls:'b-red',when:'اليوم'};
  if(days===1)return {text:'غدًا',cls:'b-yellow',when:'غدًا'};
  if(days<=SOON_DAYS)return {text:`بعد ${days} أيام`,cls:'b-yellow',when:`بعد ${days} أيام`};
  return {text:'قادمة',cls:'b-blue',when:fmtDate(date)};
}

function renderPersonalNotes(){
  const box=document.getElementById('personalNotesList');
  if(!box)return;
  const notes=[...state.personalNotes].sort((a,b)=>a.date.localeCompare(b.date));
  if(!notes.length){
    box.innerHTML='<div class="empty">لا توجد ملاحظات أو تنبيهات محفوظة</div>';
    return;
  }
  box.innerHTML=notes.map(n=>{
    const status=personalNoteStatus(n.date);
    return `<div class="note-row">
      <div class="note-copy">
        <div class="note-text">${esc(n.text)}</div>
        <div class="note-date"><span>◷</span><span>${fmtDate(n.date)}</span><span class="badge ${status.cls}">${status.text}</span></div>
      </div>
      <button class="secondary danger" onclick="deletePersonalNote('${n.id}')">حذف</button>
    </div>`;
  }).join('');
}

// ==================== الموظفون: العرض، الملف الشخصي، السجلات والإنجازات ====================
function renderEmployees(){
  const box=document.getElementById('employeesList');
  const q=(document.getElementById('searchInput')?.value||'').trim().toLowerCase();
  const list=state.employees.filter(e=>!q || e.name.toLowerCase().includes(q) || (e.nameAr||'').toLowerCase().includes(q) || (e.empId||'').toLowerCase().includes(q) || (e.gc||'').toLowerCase().includes(q) || (e.position||'').toLowerCase().includes(q));
  if(!list.length){box.innerHTML='<div class="empty">لا يوجد موظفون</div>';return}
  const roleOptions=[['','حدد المهمة'],['chief','Shift Chief'],['assistant','Assistant'],['community','Community Group Leader'],['clerk','Shift Clerk'],['scc','SCC'],['visitor','Ind. Visitor'],['commVisitor','Comm. Visitor'],['leader','ليدر'],['officer','فرد'],['patrol','دورية'],['flex','فرد + دورية']];
  const marineBadgeCls={missing:'b-blue',expired:'b-red',soon:'b-yellow',valid:'b-green'};
  const rows=list.map((e,i)=>{
    const st=employeeStatus(e);
    const marine=marineStatus(e);
    const roleSelect=`<select class="employee-role-select" aria-label="مهمة الموظف" onclick="event.stopPropagation()" onchange="event.stopPropagation();updateEmployeeDutyRole('${e.id}',this.value)" style="width:auto;min-width:105px;padding:6px 8px">${roleOptions.map(([v,l])=>`<option value="${v}" ${e.dutyRole===v?'selected':''}>${l}</option>`).join('')}</select>`;
    return `<tr class="employee-click" onclick="openEmployeeProfile('${e.id}')" style="cursor:pointer">
      <td>${i+1}</td>
      <td><div style="display:flex;align-items:center;gap:8px"><span class="avatar">${esc(initials(e.name))}</span><div><div class="name">${esc(e.nameAr||e.name)}</div>${e.nameAr?`<div class="meta">${esc(e.name)}</div>`:''}</div></div></td>
      <td>${esc(e.empId||'—')}</td>
      <td onclick="event.stopPropagation()">${roleSelect}</td>
      <td>${esc(e.location||'—')}</td>
      <td><span class="badge ${st.cls}">${st.text}</span></td>
      <td><strong>${formatDays(e.leaveBalance)}</strong></td>
      <td><span class="badge ${marineBadgeCls[marine.kind]||'b-blue'}">${esc(marine.label)}</span></td>
      <td onclick="event.stopPropagation()"><button class="secondary" onclick="openEmployeeModal('${e.id}')">تعديل</button> <button class="secondary danger" onclick="deleteEmployee('${e.id}')">حذف</button></td>
    </tr>`;
  }).join('');
  box.innerHTML=`<div class="leave-table-wrap"><table class="leave-table"><thead><tr><th>م</th><th>الاسم</th><th>الرقم الوظيفي</th><th>المهمة</th><th>الموقع</th><th>حالة اليوم</th><th>رصيد الإجازة</th><th>البطاقة البحرية</th><th>إجراءات</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}


function recordBadgeClass(type){
  if(type==='Late') return 'b-red';
  if(type==='Excuse') return 'b-yellow';
  if(type==='M time') return 'b-blue';
  return 'b-green';
}

let profileYear=null;
function setProfileYear(y){profileYear=y;renderEmployeeProfile()}
function openEmployeeProfile(id){
  selectedEmployeeId=id;profileYear=null;if(typeof setRecordEditMode==="function")setRecordEditMode(null);
  editingAchievementId=null;
  const dateInput=document.getElementById('recordDate');
  if(dateInput && !dateInput.value) dateInput.value=todayISO();
  const achievementDate=document.getElementById('achievementDate');
  if(achievementDate && !achievementDate.value) achievementDate.value=todayISO();
  pfCur='rec';pfForm('rec',false);pfForm('ach',false);
  renderEmployeeProfile();if(typeof recordMinutesToggle==='function')recordMinutesToggle();
  showView('employeeProfileView');
}

/* ملف الموظف: كرت فوق + تبويبات */
let pfCur='rec';
function pfTab(k){pfCur=k;document.querySelectorAll('#employeeProfileView .pf-tab').forEach(b=>b.classList.toggle('on',b.dataset.pf===k));document.querySelectorAll('#employeeProfileView .pf-panel').forEach(p=>p.hidden=p.dataset.pf!==k)}
function pfForm(k,open,type){const f=document.getElementById(k==='ach'?'pfAchForm':'pfRecForm');if(!f)return;f.hidden=!open;
  if(open&&type&&k==='rec'){const sel=document.getElementById('recordType');if(sel){sel.value=type;if(typeof recordMinutesToggle==='function')recordMinutesToggle()}}
  if(open)f.scrollIntoView({behavior:'smooth',block:'nearest'})}
const PF_DISC=['Counseling Session','Memo to File','Warning Notice','Dismissal Warning'];
function pfDot(t){if(t==='Late')return 'var(--rd)';if(t==='Excuse')return 'var(--am)';if(t==='M time'||t==='Medical release')return 'var(--acc)';if(PF_DISC.includes(t))return 'var(--t1)';if(t==='X-Time'||t==='Z-Time')return '#6f8fb3';return 'var(--t3)'}
function pfChain(L){const done=[L.C,L.memos>=1,L.memos>=2,L.memos>=3,L.W,L.D],names=['Counseling','Memo 1','Memo 2','Memo 3','Warning','Dismissal'];
  const needAt=L.need?done.indexOf(false):-1;
  return `<div class="pf-chain">${done.map((d,i)=>`<span class="pf-st ${d?'ok':''}"><span class="pf-n ${d?'ok':i===needAt?'need':''}">${i+1}</span><em>${names[i]}</em></span>`).join('')}</div>
  ${L.stage==='—'?`<div class="pf-prog"><span>تأخير للـ Counseling</span><span class="pf-pb"><i style="width:${Math.min(100,L.lates/3*100)}%"></i></span><span class="pf-mono">${L.lates}/3</span></div>`
   :`<div class="pf-prog"><span>بعد آخر إجراء</span><span class="pf-pb"><i style="width:${Math.min(100,L.mins/LADDER_MIN*100)}%"></i></span><span class="pf-mono">${L.mins}/${LADDER_MIN} د</span></div>`}
  ${L.need?`<div class="pf-li"><span>المطلوب</span><b class="pf-bad">${esc(L.label)}</b></div>`:''}
  ${L.memoEnds?`<div class="pf-li"><span>الـ Memo ينتهي لو ما تأخر</span><b class="pf-mono">${fmtDate(L.memoEnds)}</b></div>`:''}
  ${L.expired?`<div class="pf-li"><span>Memo منتهي (في السجل بس)</span><b class="pf-mono">${L.expired}</b></div>`:''}`}
function pfRecRow(r){return `<div class="pf-rec">
      <span class="pf-dt">${fmtDate(r.date)}</span>
      <div class="pf-ty"><span class="pf-dot" style="background:${pfDot(r.type)}"></span><b>${esc(r.type)}</b>${r.minutes?`<span class="pf-min">${fmtMins(r.minutes)}${r.arrivedAt?` · وصل <span dir="ltr">${esc(r.arrivedAt)}</span>`:r.fromTime?` · <span dir="ltr">${esc(r.fromTime)}–${esc(r.toTime)}</span>`:''}</span>`:''}${r.note?`<small>${esc(r.note)}</small>`:''}</div>
      <div class="pf-ops"><button class="secondary" onclick="editEmployeeRecord('${r.id}')">تعديل</button><button class="secondary danger" onclick="deleteEmployeeRecord('${r.id}')">حذف</button></div>
    </div>`}
function renderEmployeeProfile(){
  const head=document.getElementById('employeeProfileHeader');
  const list=document.getElementById('employeeRecordsList');
  const leaveList=document.getElementById('employeeLeavesList');
  const achievementList=document.getElementById('employeeAchievementsList');
  const disc=document.getElementById('pfDisc'),sideL=document.getElementById('pfSideLadder'),sideV=document.getElementById('pfSideLeaves');
  if(!head||!list)return;
  const e=state.employees.find(x=>x.id===selectedEmployeeId);
  if(!e){
    head.innerHTML='<div class="empty">اختر موظفًا من قائمة الموظفين</div>';
    list.innerHTML='';if(leaveList)leaveList.innerHTML='';if(achievementList)achievementList.innerHTML='';if(disc)disc.innerHTML='';if(sideL)sideL.innerHTML='';if(sideV)sideV.innerHTML='';
    return;
  }
  const st=employeeStatus(e),t=todayISO(),cy=t.slice(0,4),L=lateLadder(e.id);
  const yrRecs=(state.records||[]).filter(r=>r.employeeId===e.id&&String(r.date||'').slice(0,4)===cy);
  const lates=yrRecs.filter(r=>r.type==='Late'),exc=yrRecs.filter(r=>r.type==='Excuse'),lateMin=lates.reduce((n,r)=>n+(Number(r.minutes)||0),0);
  const sick=sickItems(e.id,cy+'-01-01',cy+'-12-31'),sickDays=sick.reduce((n,x)=>n+x.days,0);
  const phone=normalizeSaudiPhone(e.phone),acc=employeeAccessGroups(e);
  const discVal=L.D?'Dismissal':L.W?'Warning':L.memos?`Memo ${L.memos}<small>/3</small>`:L.C?'Counseling':'لا يوجد';
  const discSub=L.need?`<span class="pf-bad">يحتاج ${esc(L.label)}</span>`:L.stage==='—'?`${L.lates}/3 تأخير للـ Counseling`:`${L.mins}/${LADDER_MIN} د بعد آخر إجراء`;
  const nextLeave=state.leaves.filter(l=>l.employeeId===e.id&&l.end>=t).sort((a,b)=>a.start.localeCompare(b.start))[0];
  head.innerHTML=`
    <div class="pf-who">
      <span class="pf-av">${esc(initials(e.nameAr||e.name))}</span>
      <div class="pf-id">
        <h1>${esc(e.nameAr||e.name)}</h1>
        <div class="pf-en">${e.nameAr?esc(e.name)+' · ':''}<span class="pf-mono">#${esc(e.empId)}</span></div>
        <div class="pf-tags"><span class="badge ${st.cls}">${st.text}</span><span class="badge role-badge">${employeeDutyRoleLabel(e.dutyRole)}</span><span class="badge b-neutral">${esc(e.position||e.shift||'-')}${e.location?' · '+esc(e.location):''}</span></div>
      </div>
      <div class="pf-acts">
        <button class="secondary pf-back" onclick="showView('employeesView')">رجوع</button>
        ${phone?`<a class="secondary pf-wa" target="_blank" rel="noopener" href="https://wa.me/${phone}">واتساب</a>`:''}
        <button class="secondary" onclick="openEmployeeHistory('${e.id}')">History</button>${isAdmin()?`<button class="secondary" onclick="hxOpen('${e.id}')">History Excel</button>`:''}
        <button class="secondary" onclick="openEmployeeAnnualReport('${e.id}')">التقرير السنوي</button>
        <button class="secondary" onclick="csOpen('${e.id}')">Counseling</button>
        <button class="primary" onclick="openEmployeeModal('${e.id}')">تعديل البيانات</button>
      </div>
    </div>
    <div class="pf-kpis">
      <div class="pf-k"><span class="pf-l">رصيد الإجازة</span><span class="pf-v">${formatDays(e.leaveBalance)}<small> يوم</small></span><span class="pf-d">${nextLeave?`${nextLeave.start<=t?'في إجازة حتى':'إجازة قادمة'} <span class="pf-mono">${fmtDate(nextLeave.start<=t?nextLeave.end:nextLeave.start)}</span>`:'لا توجد إجازة قادمة'} · <button class="pf-link" onclick="editLeaveBalance('${e.id}')">تعديل الرصيد</button></span></div>
      <div class="pf-k"><span class="pf-l">الانضباط ${L.year}</span><span class="pf-v">${discVal}</span><span class="pf-d">${discSub}</span></div>
      <div class="pf-k"><span class="pf-l">التأخير ${cy}</span><span class="pf-v">${lates.length}<small> ${lates.length===1?'مرة':'مرات'}</small></span><span class="pf-d">${lateMin?fmtMins(lateMin)+' في المجموع':'—'}${exc.length?` · استئذان ${exc.length}`:''}</span></div>
      <div class="pf-k"><span class="pf-l">M time ${cy}</span><span class="pf-v">${sickDays}<small> يوم</small></span><span class="pf-d">${sick.length?`${sick.length} ${sick.length===1?'مرة':'مرات'}`:'لا يوجد'}</span></div>
    </div>
    <div class="pf-facts">
      <span>الجوال <b class="pf-mono">${esc(localPhone(e.phone)||'غير مسجل')}</b></span>
      <span>Marine ID <b>${marineExpiryFor(e)?`${fmtDate(marineExpiryFor(e))} · ${esc(marineStatus(e).label)}`:'غير مسجل'}</b></span>
      <span>الصلاحيات <b>${acc.length?acc.map(g=>esc(g.title)).join(' · '):'لا يوجد'}</b></span>
      <span>Badge <b class="pf-mono">${esc(e.empId)}</b> · GC <b>${esc(e.gc||'-')}</b></span>
      <span>المهمة <b>${employeeDutyRoleLabel(e.dutyRole)}</b> <button class="pf-link" onclick="editEmployeeDutyRole('${e.id}')">تعديل</button></span>
    </div>`;

  const employeeLeaves=state.leaves.filter(l=>l.employeeId===e.id).sort((a,b)=>b.start.localeCompare(a.start));
  document.getElementById('profileLeaveCount').textContent=employeeLeaves.length;
  const leaveRow=l=>{let label='قادمة',statusClass='leave-upcoming';
    if(l.start<=t&&l.end>=t){label='في إجازة';statusClass='leave-active'}else if(l.end<t){label='منتهية';statusClass='leave-ended'}
    return `<div class="row ${statusClass}"><div><div class="name">${lvIcon(l)} ${fmtDate(l.start)} ← ${fmtDate(l.end)}</div><div class="meta">${diffDays(l.end,l.start)+1} يوم · ${esc(l.note||'بدون ملاحظة')}</div></div><div style="display:flex;gap:6px">${l.type==='sick'?'<span class="badge leave-sick">M time</span>':l.type==='unplanned'?'<span class="badge leave-unplanned">Unplanned</span>':''}<span class="badge ${statusClass}">${label}</span></div></div>`};
  leaveList.innerHTML=employeeLeaves.length?employeeLeaves.map(leaveRow).join(''):'<div class="empty">لا توجد إجازات مسجلة لهذا الموظف</div>';
  if(sideL)sideL.innerHTML=`<div class="pf-ph"><h3>سلّم الانضباط</h3><span>${L.year}</span></div>${pfChain(L)}`;
  if(sideV){const up=employeeLeaves.filter(l=>l.end>=t).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,3);
    sideV.innerHTML=`<div class="pf-ph"><h3>الإجازات القادمة</h3></div>${up.length?up.map(l=>`<div class="pf-li"><span>${lvIcon(l)} ${l.type==='sick'?'M time':l.type==='unplanned'?'Unplanned':l.start<=t?'في إجازة الحين':'إجازة'}</span><b class="pf-mono"><bdi dir="ltr">${fmtDate(l.start)} – ${fmtDate(l.end)}</bdi></b></div><div class="pf-li"><span>يرجع</span><b class="pf-mono">${fmtDate(addDaysISO(l.end,1))}</b></div>`).join(''):'<div class="pf-li"><span>لا توجد إجازة قادمة</span></div>'}`}

  const allAch=state.achievements.filter(a=>a.employeeId===e.id),allRec=state.records.filter(r=>r.employeeId===e.id);
  const years=[...new Set([cy,...allAch,...allRec].map(x=>typeof x==='string'?x:String(x.date||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
  if(!profileYear||(profileYear!=='all'&&!years.includes(profileYear)))profileYear=cy;
  const inY=x=>profileYear==='all'||String(x.date||'').slice(0,4)===profileYear;
  const yBar=[...years,'all'].map(y=>`<button type="button" class="py-btn ${y===profileYear?'on':''}" onclick="setProfileYear('${y}')">${y==='all'?'الكل':y}</button>`).join('');
  ['achYearBar','recYearBar'].forEach(id=>{const b=document.getElementById(id);if(b)b.innerHTML=yBar});
  const achievements=allAch.filter(inY).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  document.getElementById('achievementCount').textContent=achievements.length;
  achievementList.innerHTML=achievements.length?achievements.map(a=>`
    <div class="pf-rec">
      <span class="pf-dt">${fmtDate(a.date)}</span>
      <div class="pf-ty"><span class="pf-dot" style="background:var(--gr)"></span><b>${esc(a.type)}</b>${a.note?`<small>${esc(a.note)}</small>`:''}</div>
      <div class="pf-ops"><button class="secondary" onclick="editEmployeeAchievement('${a.id}')">تعديل</button><button class="secondary danger" onclick="deleteEmployeeAchievement('${a.id}')">حذف</button></div>
    </div>`).join(''):`<div class="empty">لا توجد إنجازات مسجلة ${profileYear==='all'?'لهذا الموظف':'في '+profileYear}</div>`;

  const discRecs=allRec.filter(r=>PF_DISC.includes(r.type)&&String(r.date||'').slice(0,4)===String(L.year)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const dc=document.getElementById('pfDiscCount');if(dc)dc.textContent=discRecs.length;
  if(disc)disc.innerHTML=`<div class="pf-disc-box">${pfChain(L)}</div>${discRecs.length?discRecs.map(pfRecRow).join(''):`<div class="empty">لا توجد إجراءات انضباط في ${L.year}</div>`}`;

  const records=allRec.filter(inY).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  document.getElementById('recordCount').textContent=records.length;
  list.innerHTML=records.length?records.map(pfRecRow).join(''):`<div class="empty">لا توجد ملاحظات مسجلة ${profileYear==='all'?'لهذا الموظف':'في '+profileYear}</div>`;
  pfTab(pfCur);
}

/* مدة التأخير/الاستئذان بالدقائق */
const MIN_TYPES=['Late','Excuse'];
function recordMinutesToggle(){const t=document.getElementById('recordType')?.value,m=document.getElementById('recordMinutes');if(m)m.style.display=MIN_TYPES.includes(t)?'':'none';recordTimeRefresh()}
/* أوقات الشفتات: نعرف دوام اليوم ونحسب المدة من الوقت */
const SHIFT_HOURS={M:['06:00','14:00'],A:['14:00','22:00'],N:['22:00','06:00']};
const toMin=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?Number(m[1])*60+Number(m[2]):null};
function recordShiftFor(date){const g=groupShiftForDate(date||todayISO());return {g,h:SHIFT_HOURS[g.code]||null}}
function recordTimeRefresh(keep){
  const t=document.getElementById('recordType')?.value,box=document.getElementById('recordTimeBox');if(!box)return;
  if(!MIN_TYPES.includes(t)){box.style.display='none';return}
  box.style.display='';const {g,h}=recordShiftFor(document.getElementById('recordDate').value);
  document.getElementById('recordShiftInfo').innerHTML=h?`دوام هذا اليوم: <b>${g.code} · ${g.arabic}</b> <span dir="ltr">${h[0]}–${h[1]}</span>`:`<span style="color:#b45309">⚠ هذا اليوم ${g.arabic||'OFF'} — اكتب المدة يدوي أو الأوقات</span>`;
  document.getElementById('recordLateRow').style.display=t==='Late'?'':'none';
  document.getElementById('recordExcuseRow').style.display=t==='Excuse'?'':'none';
  const to=document.getElementById('recordTo');if(t==='Excuse'&&!keep&&(!to.value||to.dataset.auto==='1')){to.value=h?h[1]:'';to.dataset.auto=h?'1':''}
  recordTimeCalc();
}
function recordTimesClear(){['recordArrive','recordFrom','recordTo'].forEach(i=>{const x=document.getElementById(i);if(x)x.value=''});const c=document.getElementById('recordCalc');if(c)c.textContent='';recordTimeRefresh()}
function recordTimeCalc(){
  const t=document.getElementById('recordType').value,{h}=recordShiftFor(document.getElementById('recordDate').value),out=document.getElementById('recordCalc'),mins=document.getElementById('recordMinutes');
  let m=null;
  if(t==='Late'){const a=toMin(document.getElementById('recordArrive').value);if(a!=null&&h){let d=(a-toMin(h[0])+1440)%1440;m=d>720?0:d}}
  if(t==='Excuse'){const f=toMin(document.getElementById('recordFrom').value),e=toMin(document.getElementById('recordTo').value);if(f!=null&&e!=null)m=(e-f+1440)%1440}
  if(m!=null){mins.value=m||'';out.textContent=m?`المدة المحسوبة: ${fmtMins(m)}`:(t==='Late'?'وصل قبل أو مع بداية الشفت — ما فيه تأخير':'')}else out.textContent='';
}
function fmtMins(n){n=Math.round(Number(n)||0);const h=Math.floor(n/60),m=n%60;return h&&m?`${h} س ${m} د`:h?`${h} س`:`${m} د`}
/* تعديل ملاحظة: تنحمّل في نموذج الإضافة فوق، والحفظ يغيّر نفس الملاحظة */
let editingRecordId=null;
function setRecordEditMode(id){
  editingRecordId=id;
  const b=document.getElementById('recordSaveBtn'),c=document.getElementById('recordCancelBtn');
  if(b)b.textContent=id?'حفظ التعديل':'حفظ الملاحظة';if(c)c.style.display=id?'':'none';
}
function editEmployeeRecord(id){
  const r=state.records.find(x=>x.id===id);if(!r)return;if(document.getElementById('pfRecForm')){pfTab('rec');pfForm('rec',true)}
  const sel=document.getElementById('recordType');
  if(![...sel.options].some(o=>o.value===r.type))sel.add(new Option(r.type,r.type));
  sel.value=r.type;document.getElementById('recordDate').value=r.date||todayISO();document.getElementById('recordNote').value=r.note||'';
  document.getElementById('recordMinutes').value=r.minutes||'';document.getElementById('recordArrive').value=r.arrivedAt||'';document.getElementById('recordFrom').value=r.fromTime||'';document.getElementById('recordTo').value=r.toTime||'';
  {const t=document.getElementById('recordType').value,m=document.getElementById('recordMinutes');m.style.display=MIN_TYPES.includes(t)?'':'none';recordTimeRefresh(true);if(!r.arrivedAt&&!r.fromTime)m.value=r.minutes||''}
  setRecordEditMode(id);(document.getElementById('pfRecForm')||sel.closest('.section'))?.scrollIntoView({behavior:'smooth',block:'start'});
}
function cancelEditRecord(){
  setRecordEditMode(null);document.getElementById('recordNote').value='';document.getElementById('recordDate').value=todayISO();document.getElementById('recordMinutes').value='';recordTimesClear();
}
function saveEmployeeRecord(){
  if(!selectedEmployeeId){alert('اختر موظفًا أولًا');return}
  const type=document.getElementById('recordType').value;
  const date=document.getElementById('recordDate').value || todayISO();
  const note=document.getElementById('recordNote').value.trim();
  const minRaw=document.getElementById('recordMinutes').value.trim(),minutes=MIN_TYPES.includes(type)&&minRaw?Math.round(Number(minRaw)):0;
  if(minRaw&&MIN_TYPES.includes(type)&&!(minutes>0)){alert('اكتب المدة بالدقائق رقم صحيح');return}
  const tv=i=>document.getElementById(i).value||'',times=type==='Late'&&tv('recordArrive')?{arrivedAt:tv('recordArrive')}:type==='Excuse'&&tv('recordFrom')&&tv('recordTo')?{fromTime:tv('recordFrom'),toTime:tv('recordTo')}:{};
  if(editingRecordId){
    const r=state.records.find(x=>x.id===editingRecordId);
    if(r){r.type=type;r.date=date;r.note=note;if(minutes)r.minutes=minutes;else delete r.minutes;delete r.arrivedAt;delete r.fromTime;delete r.toTime;Object.assign(r,times);r.updatedAt=new Date().toISOString()}
    cancelEditRecord();save();renderEmployeeProfile();return;
  }
  /* تنبيه التكرار: نفس الموظف ونفس النوع ونفس اليوم */
  if(state.records.some(r=>r.employeeId===selectedEmployeeId&&r.type===type&&r.date===date)&&!confirm(`فيه ${type} مسجّلة لهذا الموظف بتاريخ ${date} من قبل.\nتبي تضيفها مرة ثانية؟`))return;
  state.records.push({
    id:(crypto.randomUUID?crypto.randomUUID():('rec-'+Date.now())),
    employeeId:selectedEmployeeId,
    type,date,note,...(minutes?{minutes}:{}),...times,
    createdAt:new Date().toISOString()
  });
  document.getElementById('recordNote').value='';document.getElementById('recordMinutes').value='';
  document.getElementById('recordDate').value=todayISO();recordTimesClear();
  save();
  renderEmployeeProfile();
}

function deleteEmployeeRecord(id){
  if(!confirm('حذف هذه الملاحظة؟'))return;
  state.records=state.records.filter(r=>r.id!==id);
  save();
  renderEmployeeProfile();
}

function resetAchievementForm(){
  editingAchievementId=null;
  const type=document.getElementById('achievementType'),date=document.getElementById('achievementDate'),note=document.getElementById('achievementNote');
  if(type)type.value='بلاغ عن مشكلة';if(date)date.value=todayISO();if(note)note.value='';
  const saveBtn=document.getElementById('achievementSaveBtn'),cancelBtn=document.getElementById('achievementCancelBtn');
  if(saveBtn)saveBtn.textContent='حفظ الإنجاز';if(cancelBtn)cancelBtn.style.display='none';
}

function saveEmployeeAchievement(){
  if(!selectedEmployeeId){alert('اختر موظفًا أولًا');return}
  const type=document.getElementById('achievementType').value;
  const date=document.getElementById('achievementDate').value||todayISO();
  const note=document.getElementById('achievementNote').value.trim();
  if(!note){alert('اكتب تفاصيل الإنجاز');return}
  /* تنبيه التكرار: نفس الموظف ونفس النوع ونفس اليوم (ما عدا الإنجاز اللي ينعدّل) */
  if(state.achievements.some(a=>a.id!==editingAchievementId&&a.employeeId===selectedEmployeeId&&a.type===type&&a.date===date)&&!confirm(`فيه إنجاز "${type}" مسجّل لهذا الموظف بتاريخ ${date} من قبل.\nتبي تضيفه مرة ثانية؟`))return;
  if(editingAchievementId){
    const achievement=state.achievements.find(a=>a.id===editingAchievementId);
    if(achievement)Object.assign(achievement,{type,date,note,updatedAt:new Date().toISOString()});
  }else{
    state.achievements.push({id:(crypto.randomUUID?crypto.randomUUID():('ach-'+Date.now())),employeeId:selectedEmployeeId,type,date,note,createdAt:new Date().toISOString()});
  }
  resetAchievementForm();save();renderEmployeeProfile();
}

function editEmployeeAchievement(id){
  const achievement=state.achievements.find(a=>a.id===id);if(!achievement)return;if(document.getElementById('pfAchForm')){pfTab('ach');pfForm('ach',true)}
  editingAchievementId=id;
  document.getElementById('achievementType').value=achievement.type;
  document.getElementById('achievementDate').value=achievement.date||todayISO();
  document.getElementById('achievementNote').value=achievement.note||'';
  document.getElementById('achievementSaveBtn').textContent='حفظ التعديل';
  document.getElementById('achievementCancelBtn').style.display='inline-flex';
  document.getElementById('achievementNote').focus();
}

function cancelAchievementEdit(){resetAchievementForm()}

function deleteEmployeeAchievement(id){
  if(!confirm('حذف هذا الإنجاز؟'))return;
  state.achievements=state.achievements.filter(a=>a.id!==id);
  if(editingAchievementId===id)resetAchievementForm();
  save();renderEmployeeProfile();
}


// ==================== التقارير (شهرية، سنوية، إنجازات، تصدير Excel/PDF) ====================
function currentMonthValue(){return todayISO().slice(0,7)}
function showCurrentLeaveMonth(){
  clearLeaveRange(false);document.getElementById('leaveMonthFilter').value=currentMonthValue();renderLeaves();
}
function clearLeaveMonth(){
  document.getElementById('leaveMonthFilter').value='';clearLeaveRange(false);renderLeaves();
}
function applyLeaveRange(){
  const start=document.getElementById('leaveRangeStart').value,end=document.getElementById('leaveRangeEnd').value;
  if(!start||!end){alert('حدد تاريخ البداية والنهاية');return}
  if(end<start){alert('تاريخ النهاية يجب أن يكون بعد تاريخ البداية');return}
  document.getElementById('leaveMonthFilter').value='';renderLeaves();
}
function clearLeaveRange(render=true){
  const start=document.getElementById('leaveRangeStart'),end=document.getElementById('leaveRangeEnd');if(start)start.value='';if(end)end.value='';if(render)renderLeaves();
}
function csvCell(value){
  let text=String(value??'');
  if(/^[=+@-]/.test(text))text="'"+text;
  return `"${text.replace(/"/g,'""')}"`;
}
function downloadCsv(filename,header,rows){
  const lines=[header.map(csvCell).join(','),...rows.map(row=>row.map(csvCell).join(','))];
  const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function monthBounds(month){
  if(!month)return null;const [year,monthNo]=month.split('-').map(Number);
  return {start:month+'-01',end:month+'-'+String(new Date(year,monthNo,0).getDate()).padStart(2,'0')};
}
function selectReportType(type,button){
  document.querySelectorAll('.report-choice').forEach(b=>b.classList.toggle('active',b.dataset.report===type));
  document.querySelectorAll('.report-panel').forEach(p=>p.classList.remove('active'));
  const panel=document.getElementById(type+'ReportPanel');if(panel)panel.classList.add('active');
  if(type==='balances')renderBalancesReport();
  if(type==='monthly')renderMonthlyReport();
  if(type==='annual'&&document.getElementById('annualReportEmployee').value)renderAnnualEmployeeReport();
  if(type==='fullEmployee'&&document.getElementById('fullEmployeeReportEmployee').value)renderFullEmployeeReport();
  if(type==='achievements')renderAchievementsReport();
}
function balanceReportEmployees(){
  return [...state.employees].sort((a,b)=>a.name.localeCompare(b.name));
}
function renderBalancesReport(){
  const employees=balanceReportEmployees(),box=document.getElementById('balancesReportBox');if(!box)return;
  const total=employees.reduce((sum,e)=>sum+(Number(e.leaveBalance)||0),0);
  const low=employees.filter(e=>(Number(e.leaveBalance)||0)<10).length;
  box.innerHTML=`<div class="report-document" dir="rtl"><div class="small-note">الرصيد الحالي بعد الخصومات والإضافات السنوية</div>
    <div class="report-summary"><div><strong>${employees.length}</strong><span>عدد الموظفين</span></div><div><strong>${formatDays(total)}</strong><span>إجمالي أيام الرصيد</span></div><div><strong>${low}</strong><span>رصيد أقل من 10 أيام</span></div></div>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>اسم الموظف</th><th>رقم الباج</th><th>المنصب</th><th>الرصيد المتبقي</th><th>الحالة</th></tr></thead><tbody>${employees.map((e,i)=>{const balance=Number(e.leaveBalance)||0;const cls=balance<0?'b-red':balance<10?'b-yellow':'b-green';const label=balance<0?'متجاوز الرصيد':balance<10?'رصيد منخفض':'متاح';return `<tr><td>${i+1}</td><td>${esc(e.name)}</td><td>${esc(e.empId)}</td><td>${esc(e.position||e.shift||'-')}</td><td><strong>${formatDays(balance)} يوم</strong></td><td><span class="badge ${cls}">${label}</span></td></tr>`}).join('')}</tbody></table></div></div>`;
}
function exportBalancesReportExcel(){
  const employees=balanceReportEmployees();if(!employees.length){alert('لا يوجد موظفون');return}
  downloadCsv(`All_Employees_Leave_Balances_${todayISO()}.csv`,['م','اسم الموظف','رقم الباج','المنصب','رصيد الإجازة المتبقي'],employees.map((e,i)=>[i+1,e.name,e.empId,e.position||e.shift||'',formatDays(e.leaveBalance)]));
}
function reportRowsForMonth(month){
  const bounds=monthBounds(month);if(!bounds)return [];
  return state.leaves.filter(l=>l.start<=bounds.end&&l.end>=bounds.start)
    .map(l=>({leave:l,employee:state.employees.find(e=>e.id===l.employeeId)})).filter(x=>x.employee)
    .sort((a,b)=>a.leave.start.localeCompare(b.leave.start)||a.employee.name.localeCompare(b.employee.name));
}
function reportTable(title,subtitle,rows){
  const totalDays=rows.reduce((sum,x)=>sum+(x.days??diffDays(x.leave.end,x.leave.start)+1),0);
  const people=new Set(rows.map(x=>x.employee.id)).size;
  return `<div class="report-document" dir="rtl"><div class="section-head"><div><h2>${esc(title)}</h2><div class="small-note">${esc(subtitle)}</div></div></div>
    <div class="report-summary"><div><strong>${people}</strong><span>عدد الموظفين</span></div><div><strong>${rows.length}</strong><span>عدد الإجازات</span></div><div><strong>${totalDays}</strong><span>إجمالي الأيام</span></div></div>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>اسم الموظف</th><th>رقم الباج</th><th>من</th><th>إلى</th><th>الأيام</th><th>الملاحظة</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.employee.name)}</td><td>${esc(x.employee.empId)}</td><td>${fmtDate(x.leave.start)}</td><td>${fmtDate(x.leave.end)}</td><td>${x.days??diffDays(x.leave.end,x.leave.start)+1}</td><td>${esc(x.leave.note||'-')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function renderMonthlyReport(){
  const month=document.getElementById('monthlyReportMonth').value;
  if(!month){alert('اختر شهر التقرير');return}
  const rows=reportRowsForMonth(month),box=document.getElementById('monthlyReportBox');
  box.innerHTML=rows.length?reportTable('تقرير الإجازات الشهري',monthLabel(month),rows):'<div class="empty">لا توجد إجازات في هذا الشهر</div>';
}
function exportMonthlyReportExcel(){
  const month=document.getElementById('monthlyReportMonth').value;if(!month){alert('اختر شهر التقرير');return}
  const rows=reportRowsForMonth(month);if(!rows.length){alert('لا توجد إجازات في هذا الشهر');return}
  downloadCsv(`Monthly_Leave_Report_${month}.csv`,['م','اسم الموظف','رقم الباج','من','إلى','عدد الأيام','الملاحظة'],rows.map((x,i)=>[i+1,x.employee.name,x.employee.empId,x.leave.start,x.leave.end,diffDays(x.leave.end,x.leave.start)+1,x.leave.note||'']));
}
function annualReportRows(employeeId,year){
  const yearStart=`${year}-01-01`,yearEnd=`${year}-12-31`,employee=state.employees.find(e=>e.id===employeeId);
  if(!employee)return [];
  return state.leaves.filter(l=>l.employeeId===employeeId&&l.start<=yearEnd&&l.end>=yearStart).sort((a,b)=>a.start.localeCompare(b.start)).map(leave=>{
    const clippedStart=leave.start<yearStart?yearStart:leave.start,clippedEnd=leave.end>yearEnd?yearEnd:leave.end;
    return {leave,employee,days:diffDays(clippedEnd,clippedStart)+1};
  });
}
function renderAnnualEmployeeReport(){
  const employeeId=document.getElementById('annualReportEmployee').value,year=Number(document.getElementById('annualReportYear').value);
  if(!employeeId||!year){alert('اختر الموظف والسنة');return}
  const employee=state.employees.find(e=>e.id===employeeId),rows=annualReportRows(employeeId,year),box=document.getElementById('annualReportBox');
  const header=`${employee.name} · Badge #${employee.empId} · الرصيد الحالي ${formatDays(employee.leaveBalance)} يوم`;
  box.innerHTML=rows.length?reportTable(`تقرير إجازات الموظف لعام ${year}`,header,rows):`<div class="empty">لا توجد إجازات مسجلة للموظف خلال ${year}<br>الرصيد الحالي: ${formatDays(employee.leaveBalance)} يوم</div>`;
}
function exportAnnualEmployeeReport(){
  const employeeId=document.getElementById('annualReportEmployee').value,year=Number(document.getElementById('annualReportYear').value);
  if(!employeeId||!year){alert('اختر الموظف والسنة');return}
  const employee=state.employees.find(e=>e.id===employeeId),rows=annualReportRows(employeeId,year);if(!rows.length){alert('لا توجد إجازات في السنة المحددة');return}
  downloadCsv(`Employee_Leave_Report_${employee.empId}_${year}.csv`,['م','اسم الموظف','رقم الباج','من','إلى','أيام ضمن السنة','الملاحظة','الرصيد الحالي'],rows.map((x,i)=>[i+1,employee.name,employee.empId,x.leave.start,x.leave.end,x.days,x.leave.note||'',employee.leaveBalance]));
}
function renderFullEmployeeReport(){
  const employeeId=document.getElementById('fullEmployeeReportEmployee')?.value;
  const start=document.getElementById('fullEmployeeReportStart')?.value,end=document.getElementById('fullEmployeeReportEnd')?.value;
  const employee=state.employees.find(e=>e.id===employeeId),box=document.getElementById('fullEmployeeReportBox');
  if(!box)return;if(!employee){box.innerHTML='<div class="empty">اختر الموظف أولًا</div>';return}
  if(!start||!end){alert('حدد تاريخ البداية والنهاية');return}
  if(end<start){alert('تاريخ النهاية يجب أن يكون بعد تاريخ البداية');return}
  const records=state.records.filter(r=>r.employeeId===employeeId&&r.date>=start&&r.date<=end).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const leaves=state.leaves.filter(l=>l.employeeId===employeeId&&l.start<=end&&l.end>=start).sort((a,b)=>(b.start||'').localeCompare(a.start||''));
  const achievements=state.achievements.filter(a=>a.employeeId===employeeId&&a.date>=start&&a.date<=end).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const emptyRow=(cols,text)=>`<tr><td colspan="${cols}" style="text-align:center;color:#64748b">${esc(text)}</td></tr>`;
  box.innerHTML=`<div class="report-document" dir="rtl">
    <div class="section-head"><div><h2>التقرير الكامل للموظف</h2><div class="small-note">الفترة من ${fmtDate(start)} إلى ${fmtDate(end)} · تاريخ الاستخراج: ${fmtDate(todayISO())}</div></div></div>
    <div class="report-summary"><div><strong>${esc(employee.nameAr||employee.name||'-')}</strong><span>اسم الموظف</span></div><div><strong>${esc(employee.empId||'-')}</strong><span>الرقم الوظيفي</span></div><div><strong>${records.length}</strong><span>الملاحظات</span></div><div><strong>${leaves.length}</strong><span>الإجازات</span></div><div><strong>${achievements.length}</strong><span>الإنجازات</span></div></div>
    <div class="small-note" style="margin:10px 0 18px">Marine ID Access: ${marineExpiryFor(employee)?`${fmtDate(marineExpiryFor(employee))} — ${esc(marineStatus(employee).label)}`:'غير مسجل'}<br>Access: ${employeeAccessGroups(employee).length?employeeAccessGroups(employee).map(g=>esc(g.title)).join(' · '):'لا توجد صلاحية مسجلة'}</div>
    <h3 style="margin-top:20px">الملاحظات المسجلة</h3>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>التاريخ</th><th>النوع</th><th>التفاصيل</th></tr></thead><tbody>${records.length?records.map((r,i)=>`<tr><td>${i+1}</td><td>${fmtDate(r.date)}</td><td>${esc(r.type==='Late'?'تأخير':r.type==='Note'?'ملاحظة':r.type||'-')}</td><td>${esc(r.note||'-')}</td></tr>`).join(''):emptyRow(4,'لا توجد ملاحظات مسجلة')}</tbody></table></div>
    <h3 style="margin-top:20px">الإجازات</h3>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>من</th><th>إلى</th><th>عدد الأيام</th><th>الملاحظة</th></tr></thead><tbody>${leaves.length?leaves.map((l,i)=>`<tr><td>${i+1}</td><td>${fmtDate(l.start)}</td><td>${fmtDate(l.end)}</td><td>${diffDays(l.end,l.start)+1}</td><td>${esc(l.note||'-')}</td></tr>`).join(''):emptyRow(5,'لا توجد إجازات مسجلة')}</tbody></table></div>
    <h3 style="margin-top:20px">الإنجازات</h3>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>التاريخ</th><th>نوع الإنجاز</th><th>التفاصيل</th></tr></thead><tbody>${achievements.length?achievements.map((a,i)=>`<tr><td>${i+1}</td><td>${fmtDate(a.date)}</td><td>${esc(a.type||'-')}</td><td>${esc(a.note||'-')}</td></tr>`).join(''):emptyRow(4,'لا توجد إنجازات مسجلة')}</tbody></table></div>
  </div>`;
}
function achievementReportRows(employeeId=''){
  return state.achievements.map(achievement=>({achievement,employee:state.employees.find(e=>e.id===achievement.employeeId)}))
    .filter(x=>x.employee&&(!employeeId||x.employee.id===employeeId))
    .sort((a,b)=>(b.achievement.date||'').localeCompare(a.achievement.date||'')||a.employee.name.localeCompare(b.employee.name));
}
function achievementReportDocument(rows,title='تقرير إنجازات الموظفين'){
  const people=new Set(rows.map(x=>x.employee.id)).size;
  return `<div class="report-document" dir="rtl"><div class="section-head"><div><h2>${esc(title)}</h2><div class="small-note">سجل الإنجازات مرتب من الأحدث إلى الأقدم</div></div></div>
    <div class="report-summary"><div><strong>${people}</strong><span>عدد الموظفين</span></div><div><strong>${rows.length}</strong><span>إجمالي الإنجازات</span></div><div><strong>${new Set(rows.map(x=>x.achievement.type)).size}</strong><span>أنواع الإنجازات</span></div></div>
    <div class="leave-table-wrap"><table class="leave-table report-table"><thead><tr><th>#</th><th>اسم الموظف</th><th>رقم الباج</th><th>التاريخ</th><th>نوع الإنجاز</th><th>التفاصيل</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.employee.name)}</td><td>${esc(x.employee.empId)}</td><td>${fmtDate(x.achievement.date)}</td><td><span class="badge achievement-type">${esc(x.achievement.type)}</span></td><td>${esc(x.achievement.note)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function renderAchievementsReport(){
  const box=document.getElementById('achievementsReportBox');if(!box)return;
  const rows=achievementReportRows();
  box.innerHTML=rows.length?achievementReportDocument(rows):'<div class="empty">لا توجد إنجازات مسجلة لأي موظف</div>';
}
function exportAchievementsReportExcel(){
  const rows=achievementReportRows();if(!rows.length){alert('لا توجد إنجازات مسجلة');return}
  downloadCsv(`All_Employee_Achievements_${todayISO()}.csv`,['م','اسم الموظف','رقم الباج','التاريخ','نوع الإنجاز','التفاصيل'],rows.map((x,i)=>[i+1,x.employee.name,x.employee.empId,x.achievement.date,x.achievement.type,x.achievement.note]));
}
function printEmployeeAchievements(){
  if(!selectedEmployeeId){alert('اختر موظفًا أولًا');return}
  const employee=state.employees.find(e=>e.id===selectedEmployeeId),rows=achievementReportRows(selectedEmployeeId);
  if(!employee||!rows.length){alert('لا توجد إنجازات مسجلة لهذا الموظف');return}
  const temp=document.createElement('div');temp.id='employeeAchievementPrint';temp.style.display='none';temp.innerHTML=achievementReportDocument(rows,`إنجازات الموظف: ${employee.name}`);document.body.appendChild(temp);
  printReport(temp.id,`إنجازات الموظف ${employee.name}`);setTimeout(()=>temp.remove(),1000);
}
function openAllAchievementsReport(){
  showView('reportsView');selectReportType('achievements');renderAchievementsReport();
}
function printReport(boxId,title){
  const box=document.getElementById(boxId);if(!box||!box.querySelector('table')){alert('اعرض التقرير أولًا');return}
  const win=window.open('','_blank');if(!win){alert('اسمح بالنوافذ المنبثقة للطباعة');return}
  win.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#172033}h2{margin-bottom:4px}.small-note{color:#64748b}.report-summary{display:flex;gap:10px;margin:18px 0}.report-summary div{flex:1;border:1px solid #d8dee8;border-radius:10px;padding:12px;text-align:center}.report-summary strong{display:block;font-size:22px}.report-summary span{font-size:11px;color:#64748b}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #d8dee8;padding:9px;text-align:right;font-size:12px}th{background:#eef2f7}@page{size:A4 landscape;margin:12mm}</style></head><body>${box.innerHTML}</body></html>`);
  win.document.close();win.focus();setTimeout(()=>win.print(),250);
}
