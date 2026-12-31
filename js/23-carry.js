// ==================== فحص ترحيل الأرصدة (تقرير، للأدمن) ====================
// قبل الترحيل: معاينة من الرصيد الحالي. بعده: من اللقطة اللي تنحفظ وقت الترحيل (leaveBalanceHistory.closing/reserved).
function carryData(){
  const cy=new Date().getFullYear(),h=(state.leaveBalanceHistory||[]).find(x=>Number(x.year)===cy&&x.closing);
  const done=Number(state.leaveBalanceAccrualYear)>=cy&&!!h,year=done?cy:cy+1;
  const resNow={};(state.leaves||[]).forEach(l=>{if(Number(l.pendingChargeYear)===year)resNow[l.employeeId]=(resNow[l.employeeId]||0)+(Number(l.pendingChargeDays)||(diffDays(l.end,l.start)+1))});
  const rows=(state.employees||[]).map(e=>{
    const closing=done?Number(h.closing[e.id]??NaN):Math.max(0,Number(e.leaveBalance)||0);
    const reserved=done?Number(h.reserved?.[e.id]||0):(resNow[e.id]||0);
    const after=Number.isFinite(closing)?closing+30-reserved:NaN,now=Number(e.leaveBalance)||0;
    const flags=[];
    if(!Number.isFinite(closing))flags.push({k:'bad',t:'ما له لقطة (انضاف بعد الترحيل)'});
    else if(after<0)flags.push({k:'bad',t:'الرصيد بالسالب'});
    if(done&&Number.isFinite(after)&&Math.abs(now-after)>0.001)flags.push({k:'info',t:`تغيّر بعد الترحيل ${now<after?'−':'+'}${formatDays(Math.abs(now-after))} (إجازات انسجلت أو تعديل)`});
    if(Number.isFinite(closing)&&closing>9)flags.push({k:'warn',t:`فوق 9 آخر ${year-1}`});
    return {e,closing,reserved,after,now,flags};
  }).sort((a,b)=>(b.flags.some(f=>f.k==='bad')-a.flags.some(f=>f.k==='bad'))||String(a.e.nameAr||a.e.name).localeCompare(String(b.e.nameAr||b.e.name),'ar'));
  return {done,year,rows,appliedAt:h?.appliedAt};
}
function renderCarryReport(){
  const box=document.getElementById('carryReportBox');if(!box)return;
  if(!isAdmin()){box.innerHTML='<div class="empty">للأدمن فقط</div>';return}
  const D=carryData(),bad=D.rows.filter(r=>r.flags.some(f=>f.k==='bad')).length,res=D.rows.reduce((n,r)=>n+r.reserved,0),f=v=>Number.isFinite(v)?formatDays(v):'—';
  box.innerHTML=`<div class="cr-head ${D.done?'ok':'pre'}">${D.done?`تم ترحيل أرصدة ${D.year}${D.appliedAt?` · ${new Date(D.appliedAt).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn')}`:''}`:`معاينة: الترحيل لـ ${D.year} يصير تلقائياً أول ما تفتح البرنامج في ${D.year}`}</div>
  <div class="sc-sum cr-sum">
    <div class="sc-sum-i"><span>الموظفين</span><b>${D.rows.length}</b><small>كل واحد +30</small></div>
    <div class="sc-sum-i"><span>محجوز على ${D.year}</span><b>${formatDays(res)}</b><small>${D.rows.filter(r=>r.reserved).length} موظف · إجازات تعدّي السنة</small></div>
    <div class="sc-sum-i ${bad?'r':'g'}"><span>تحتاج مراجعة</span><b>${bad}</b><small>${bad?'رصيد سالب أو بدون لقطة':'كل الأرصدة سليمة'}</small></div>
    <div class="sc-sum-i"><span>فوق 9 آخر ${D.year-1}</span><b>${D.rows.filter(r=>r.closing>9).length}</b><small>تذكير بالنظام الداخلي</small></div>
  </div>
  <div class="att-wrap"><table class="att-table cr-table"><thead><tr><th>الموظف</th><th>رصيد آخر ${D.year-1}</th><th>+30</th><th>محجوز على ${D.year}</th><th>رصيد ${D.year} بعد الترحيل</th>${D.done?'<th>الرصيد الحين</th>':''}<th>ملاحظة</th></tr></thead><tbody>
  ${D.rows.map(r=>`<tr class="${r.flags.some(x=>x.k==='bad')?'cr-bad':''}"><td class="att-name"><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(r.e.nameAr||r.e.name)}</a><small class="sc-badge">#${esc(r.e.empId||'')}</small></td>
    <td class="${r.closing>9?'cr-warn':''}">${f(r.closing)}</td><td class="sc-dim">+30</td><td>${r.reserved?'−'+formatDays(r.reserved):'–'}</td><td><b class="${r.after<0?'neg':''}">${f(r.after)}</b></td>${D.done?`<td>${f(r.now)}</td>`:''}
    <td class="cr-notes">${r.flags.map(x=>`<span class="cr-f ${x.k}">${x.t}</span>`).join('')||'<span class="sc-dim">–</span>'}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function exportCarryExcel(){
  const D=carryData(),n=v=>Number.isFinite(v)?Math.round(v*10)/10:'';
  const body=D.rows.map((r,i)=>{const z=i%2===1,b=z?'zebra':'body',bc=z?'zebraC':'bodyC',bad=r.flags.some(f=>f.k==='bad');
    return {height:22,cells:[{v:i+1,s:bc},{v:r.e.nameAr||r.e.name,s:b},{v:String(r.e.empId||''),s:bc},{v:n(r.closing),s:bc},{v:30,s:bc},{v:r.reserved?-r.reserved:0,s:bc},{v:n(r.after),s:bad?'prevWarn':bc},...(D.done?[{v:n(r.now),s:bc}]:[]),{v:r.flags.map(f=>f.t).join(' · '),s:b}]}});
  const head=['#','الاسم','الباج',`رصيد آخر ${D.year-1}`,'+30',`محجوز على ${D.year}`,`رصيد ${D.year} بعد الترحيل`,...(D.done?['الرصيد الحين']:[]),'ملاحظة'],w=head.length,L=lpxCol(w-1);
  const sheet={name:`ترحيل ${D.year}`,cols:[5,30,12,16,8,16,20,...(D.done?[14]:[]),40],freeze:3,merges:[`A1:${L}1`,`A2:${L}2`],portrait:false,
    rows:[{height:32,cells:[{v:`فحص ترحيل الأرصدة ${D.year} · Group A`,s:'title'},...Array(w-1).fill({v:'',s:'title'})]},
      {height:22,cells:[{v:D.done?'تم الترحيل':'معاينة قبل الترحيل',s:'sub'},...Array(w-1).fill({v:'',s:'sub'})]},
      {height:26,cells:head.map(v=>({v,s:'head'}))},...body]};
  lpxDownload(lpxWorkbook([sheet]),`Group_A_Carryover_${D.year}.xlsx`);
}
document.addEventListener('DOMContentLoaded',()=>{const _s=window.selectReportType;if(_s)window.selectReportType=function(type,btn){_s(type,btn);if(type==='carry')renderCarryReport()}});
