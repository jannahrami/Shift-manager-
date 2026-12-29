// ==================== الحضور: تنبيه ساعات الاستئذان + تقرير شهري + إدخال سريع ====================
const EXCUSE_MONTH_LIMIT=480; // 8 ساعات
function excuseHoursAlerts(){
  const mo=todayISO().slice(0,7),by=new Map();
  (state.records||[]).filter(r=>r.type==='Excuse'&&String(r.date||'').slice(0,7)===mo).forEach(r=>by.set(r.employeeId,(by.get(r.employeeId)||0)+(Number(r.minutes)||0)));
  return [...by].filter(([,m])=>m>EXCUSE_MONTH_LIMIT).map(([id,m])=>{const e=state.employees.find(x=>x.id===id);return e?{id,name:e.nameAr||e.name,m}:null}).filter(Boolean).sort((a,b)=>b.m-a.m);
}
/* نضيف التنبيه لشريط تذكير اليوم */
{const _t=window.todaySummaryItemsTyped;if(typeof _t==='function')window.todaySummaryItemsTyped=function(){const items=_t();excuseHoursAlerts().forEach(a=>items.push({type:'late',text:`${a.name}: استئذان ${fmtMins(a.m)} هذا الشهر — تعدّى 8 ساعات`,emp:a.id}));return items}}

/* تقرير الحضور الشهري */
function attendanceRange(){
  const f=document.getElementById('attFrom').value,t=document.getElementById('attTo').value;
  if(!f||!t){alert('اختر من وإلى');return null}if(t<f){alert('تاريخ النهاية قبل البداية');return null}return {from:f,to:t};
}
function attendanceData(from,to){
  const recs=(state.records||[]).filter(r=>r.date>=from&&r.date<=to);
  const rows=state.employees.map(e=>{
    const R=t=>recs.filter(r=>r.employeeId===e.id&&r.type===t),L=R('Late'),X=R('Excuse'),sum=a=>a.reduce((n,r)=>n+(Number(r.minutes)||0),0);
    const sick=state.leaves.filter(l=>l.type==='sick'&&l.employeeId===e.id&&l.start<=to&&l.end>=from).reduce((n,l)=>n+sickDaysIn(l,from,to),0);
    return {e,ln:L.length,lm:sum(L),xn:X.length,xm:sum(X),mt:R('M time').length,sick,cs:R('Counseling Session').length};
  }).filter(r=>r.ln||r.xn||r.mt||r.sick||r.cs).sort((a,b)=>(b.lm+b.xm)-(a.lm+a.xm)||String(a.e.name).localeCompare(String(b.e.name)));
  return {rows};
}
function renderAttendanceReport(){
  const rg=attendanceRange(),box=document.getElementById('attendanceReportBox');if(!rg)return;
  const {rows}=attendanceData(rg.from,rg.to),v=n=>n||'',S=k=>rows.reduce((n,r)=>n+r[k],0),T=m=>m?fmtMins(m):'';
  if(!rows.length){box.innerHTML='<div class="empty">ما فيه تأخير أو استئذان أو مرضية في هذي الفترة</div>';return}
  box.innerHTML=`<div class="att-wrap"><table class="att-table"><thead><tr><th>#</th><th>الموظف</th><th>الباج</th><th>Late<br><small>مرات</small></th><th>Late<br><small>المدة</small></th><th>Excuse<br><small>مرات</small></th><th>Excuse<br><small>المدة</small></th><th>M time</th><th>مرضية<br><small>أيام</small></th><th>Counseling</th></tr></thead><tbody>
    ${rows.map((r,i)=>`<tr><td>${i+1}</td><td class="att-name"><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}</a></td><td>${esc(r.e.empId||'')}</td><td>${v(r.ln)}</td><td>${T(r.lm)}</td><td>${v(r.xn)}</td><td class="${r.xm>EXCUSE_MONTH_LIMIT?'att-warn':''}">${T(r.xm)}</td><td>${v(r.mt)}</td><td>${v(r.sick)}</td><td>${v(r.cs)}</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="3">الإجمالي · ${rows.length} موظف</td><td>${S('ln')}</td><td>${T(S('lm'))}</td><td>${S('xn')}</td><td>${T(S('xm'))}</td><td>${S('mt')}</td><td>${S('sick')}</td><td>${S('cs')}</td></tr></tfoot></table></div>`;
}
function exportAttendanceReport(){
  const rg=attendanceRange();if(!rg)return;const {from,to}=rg;
  const {rows}=attendanceData(from,to);
  if(!rows.length){alert('ما فيه تأخير أو استئذان أو مرضية في هذي الفترة');return}
  const hm=m=>!m?'—':m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?` ${m%60}m`:''}`,E=(v,s)=>({v,s}),N=10,blank=s=>Array.from({length:N-1},()=>E('',s));
  const fd=d=>{const [y,m,dd]=d.split('-');return `${dd}/${m}/${y}`},title=`${fd(from)} – ${fd(to)}`;
  const out=[{height:30,cells:[E('Group A — Attendance Report','title'),...blank('title')]},
    {height:20,cells:[E(title,'sub'),...blank('sub')]},{cells:[]},
    {height:30,cells:['#','Employee Name','Badge','Late (times)','Late (time)','Excuse (times)','Excuse (time)','M time','Sick Leave (days)','Counseling'].map(v=>E(v,'head'))}];
  rows.forEach((r,i)=>{const z=i%2?'zebraC':'bodyC',v=n=>n||'';out.push({height:20,cells:[E(i+1,z),E(r.e.name,i%2?'zebra':'body'),E(String(r.e.empId||''),z),E(v(r.ln),z),E(r.lm?hm(r.lm):'',z),E(v(r.xn),z),E(r.xm?hm(r.xm):'',z),E(v(r.mt),z),E(v(r.sick),z),E(v(r.cs),z)]})});
  const S=k=>rows.reduce((n,r)=>n+r[k],0);
  out.push({height:22,cells:[E('Total','num'),E('','num'),E('','num'),E(S('ln'),'num'),E(hm(S('lm')),'num'),E(S('xn'),'num'),E(hm(S('xm')),'num'),E(S('mt'),'num'),E(S('sick'),'num'),E(S('cs'),'num')]});
  lpxDownload(lpxWorkbook([{name:'Attendance',ltr:true,cols:[5,30,10,11,11,12,12,9,13,11],rows:out,merges:['A1:J1','A2:J2',`A${out.length}:C${out.length}`],freeze:4}]),`Group_A_Attendance_${from}_to_${to}.xlsx`);
}
{const _s=window.selectReportType;window.selectReportType=function(type,btn){_s(type,btn);if(type==='attendance'){const f=document.getElementById('attFrom'),t=document.getElementById('attTo');if(!f.value)f.value=todayISO().slice(0,8)+'01';if(!t.value)t.value=todayISO();renderAttendanceReport()}}}

/* إدخال سريع من الرئيسية */
let qaEmpId=null;
function openQuickAttendance(){
  const dl=document.getElementById('qaEmpList');dl.innerHTML=state.employees.map(e=>`<option value="${esc((e.nameAr||e.name)+' · '+e.empId)}"></option>`).join('');
  qaEmpId=null;['qaEmpSearch','qaArrive','qaFrom','qaTo','qaMinutes','qaNote'].forEach(i=>document.getElementById(i).value='');
  document.getElementById('qaEmpPicked').textContent='';document.getElementById('qaDate').value=todayISO();document.getElementById('qaTo').dataset.auto='';
  qaRefresh();document.getElementById('quickAttModal').classList.add('show');setTimeout(()=>document.getElementById('qaEmpSearch').focus(),50);
}
function qaPickEmp(){
  const v=document.getElementById('qaEmpSearch').value.trim(),badge=(v.match(/(\d{4,})\s*$/)||[])[1];
  const e=state.employees.find(x=>badge&&String(x.empId)===badge)||state.employees.find(x=>(x.nameAr||x.name)===v||x.name===v);
  qaEmpId=e?.id||null;document.getElementById('qaEmpPicked').innerHTML=e?`✓ <b>${esc(e.nameAr||e.name)}</b> · #${esc(e.empId)}`:'';
}
function qaRefresh(){
  const t=document.getElementById('qaType').value,{g,h}=recordShiftFor(document.getElementById('qaDate').value);
  document.getElementById('qaShift').innerHTML=h?`دوام هذا اليوم: <b>${g.code} · ${g.arabic}</b> <span dir="ltr">${h[0]}–${h[1]}</span>`:`<span style="color:#b45309">⚠ هذا اليوم ${g.arabic||'OFF'} — اكتب المدة يدوي أو الأوقات</span>`;
  document.getElementById('qaLateRow').style.display=t==='Late'?'':'none';document.getElementById('qaExcRow').style.display=t==='Excuse'?'':'none';
  const to=document.getElementById('qaTo');if(t==='Excuse'&&(!to.value||to.dataset.auto==='1')){to.value=h?h[1]:'';to.dataset.auto=h?'1':''}
  qaCalc();
}
function qaCalc(){
  const t=document.getElementById('qaType').value,{h}=recordShiftFor(document.getElementById('qaDate').value),out=document.getElementById('qaCalcOut');let m=null;
  if(t==='Late'){const a=toMin(document.getElementById('qaArrive').value);if(a!=null&&h){const d=(a-toMin(h[0])+1440)%1440;m=d>720?0:d}}
  else{const f=toMin(document.getElementById('qaFrom').value),e=toMin(document.getElementById('qaTo').value);if(f!=null&&e!=null)m=(e-f+1440)%1440}
  if(m!=null){document.getElementById('qaMinutes').value=m||'';out.textContent=m?`المدة المحسوبة: ${fmtMins(m)}`:(t==='Late'?'وصل قبل أو مع بداية الشفت — ما فيه تأخير':'')}else out.textContent='';
}
function saveQuickAttendance(){
  if(!qaEmpId){alert('اختر الموظف من القائمة');return}
  const t=document.getElementById('qaType').value,date=document.getElementById('qaDate').value||todayISO(),v=i=>document.getElementById(i).value||'';
  const minutes=Math.round(Number(v('qaMinutes'))||0);if(!(minutes>0)){alert(t==='Late'?'حط وقت الوصول أو المدة':'حط وقت الطلوع أو المدة');return}
  if(state.records.some(r=>r.employeeId===qaEmpId&&r.type===t&&r.date===date)&&!confirm(`فيه ${t} مسجّلة لهذا الموظف بتاريخ ${date} من قبل.\nتبي تضيفها مرة ثانية؟`))return;
  const times=t==='Late'&&v('qaArrive')?{arrivedAt:v('qaArrive')}:t==='Excuse'&&v('qaFrom')&&v('qaTo')?{fromTime:v('qaFrom'),toTime:v('qaTo')}:{};
  state.records.push({id:crypto.randomUUID?crypto.randomUUID():'rec-'+Date.now(),employeeId:qaEmpId,type:t,date,note:v('qaNote').trim(),minutes,...times,createdAt:new Date().toISOString()});
  const e=state.employees.find(x=>x.id===qaEmpId);closeModal('quickAttModal');save();
  if(typeof setCloudStatus==='function')setCloudStatus('online',`تم تسجيل ${t} لـ ${e?.nameAr||e?.name} (${fmtMins(minutes)})`);
  if(typeof renderConditionalReminder==='function')renderConditionalReminder();
}
