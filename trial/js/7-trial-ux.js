// ======================================================================
// نسخة تجربة: تحسينات سهولة الاستخدام (طبقة فوق الكود الأصلي بدون تغيير منطقه)
// 1-2 قائمة من 5 أزرار + تبويبات فرعية + "يحتاج انتباهك" في الرئيسية
// 3   رابط لكل صفحة (#home, #employee/ID ...) وزر الرجوع يشتغل
// 4   رسائل صغيرة بدل alert، وزر "تراجع" بعد الحذف
// 5   زر + في كل الصفحات يفتح قائمة إضافة سريعة
// 6   ملف الموظف بتبويبات
// 7   التقارير: بطاقات بعمودين في الجوال + النسخ الاحتياطية كبطاقة
// ======================================================================
{
const TRIAL_GROUPS={
  home:{label:'الرئيسية',tabs:[['homeView','اليوم'],['insightsView','المؤشرات'],['updateView','التحديثات']]},
  employees:{label:'الموظفون',tabs:[['employeesView','القائمة'],['employeeProfileView','ملف الموظف',true]]},
  leave:{label:'الإجازات',tabs:[['leaveView','القائمة'],['calendarView','التقويم'],['leavePlanView','خطة السنة']]},
  shift:{label:'الشفت',tabs:[['shiftView','الجدول'],['gateCoverageView','التغطية']]},
  reports:{label:'التقارير',tabs:[['reportsView','التقارير']]}
};
const VIEW_HASH={homeView:'home',insightsView:'insights',updateView:'updates',employeesView:'employees',leaveView:'leaves',calendarView:'calendar',leavePlanView:'leave-plan',shiftView:'shift',gateCoverageView:'coverage',reportsView:'reports'};
const HASH_VIEW=Object.fromEntries(Object.entries(VIEW_HASH).map(([v,h])=>[h,v]));
function groupOf(view){return Object.keys(TRIAL_GROUPS).find(g=>TRIAL_GROUPS[g].tabs.some(t=>t[0]===view))||'home'}
const lastTab={};

/* ---------- 4. الرسائل الصغيرة ---------- */
function trialToast(text,opts={}){
  let box=document.getElementById('trialToasts');
  if(!box){box=document.createElement('div');box.id='trialToasts';box.className='trial-toasts';document.body.appendChild(box)}
  const t=document.createElement('div');t.className='trial-toast'+(opts.kind?' '+opts.kind:'');
  const msg=document.createElement('span');msg.textContent=text;t.appendChild(msg);
  if(opts.undo){const b=document.createElement('button');b.type='button';b.textContent='تراجع';b.onclick=()=>{opts.undo();t.remove()};t.appendChild(b)}
  box.appendChild(t);
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),300)},opts.undo?7000:3800);
}
window.trialToast=trialToast;
window.alert=function(m){trialToast(String(m??''),{kind:/تعذر|خطأ|لا يمكن|أدخل|اختر|غير/.test(String(m))?'err':''})};

/* حذف بدون نافذة تأكيد، مع زر تراجع */
function withUndo(name,label,keepConfirm){
  const orig=window[name];if(typeof orig!=='function')return;
  window[name]=function(...args){
    const snap=JSON.stringify(state);
    const realConfirm=window.confirm;
    if(!keepConfirm)window.confirm=()=>true;
    try{orig.apply(this,args)}finally{window.confirm=realConfirm}
    if(JSON.stringify(state)!==snap)trialToast('✓ '+label,{undo:()=>{state=JSON.parse(snap);save();trialToast('رجع مثل ما كان')}});
  };
}
withUndo('deleteLeave','انحذفت الإجازة');
withUndo('deleteEmployeeRecord','انحذفت الملاحظة');
withUndo('deleteEmployeeAchievement','انحذف الإنجاز');
withUndo('deletePersonalNote','انحذفت الملاحظة');
withUndo('deleteUpdateEntry','انحذف التحديث');
withUndo('deleteTempCoverage','انحذفت التغطية');
withUndo('deleteShift','انحذف التوزيع');
withUndo('deleteEmployee','انحذف الموظف',true); // حذف موظف كامل: يبقى التأكيد + تراجع

/* القراءة فقط: تنبيه واضح بدل "تم الحفظ" */
let blockedAt=0;
window.addEventListener('trial-blocked',()=>{const n=Date.now();if(n-blockedAt>2500){blockedAt=n;trialToast('🧪 نسخة تجربة: التعديل ظاهر قدامك بس ما انحفظ في قاعدة البيانات',{kind:'info'})}});
window.syncCloud=async function(){setCloudStatus('','نسخة تجربة: لا يتم الحفظ')};

/* ---------- 1-2. القائمة والتبويبات ---------- */
function renderSubtabs(view){
  const box=document.getElementById('trialSubtabs');if(!box)return;
  const g=TRIAL_GROUPS[groupOf(view)];
  const tabs=g.tabs.filter(t=>!t[2]||t[0]===view);
  if(tabs.length<2){box.innerHTML='';box.hidden=true;return}
  box.hidden=false;
  box.innerHTML=tabs.map(([v,l])=>`<button type="button" class="${v===view?'on':''}" onclick="showView('${v}')">${l}</button>`).join('');
}
const origShowView=window.showView;
let fromHash=false;
window.showView=function(id,btn){
  origShowView(id,btn);
  const g=groupOf(id);lastTab[g]=id;
  document.querySelectorAll('.bottom-nav .nav-group').forEach(b=>b.classList.toggle('active',b.dataset.group===g));
  renderSubtabs(id);
  document.querySelector('.fab')?.classList.remove('hidden');
  if(!fromHash){
    const h=id==='employeeProfileView'&&selectedEmployeeId?'employee/'+selectedEmployeeId:VIEW_HASH[id];
    if(h&&location.hash!=='#'+h)location.hash=h;
  }
};
window.trialGoGroup=function(g){
  const first=TRIAL_GROUPS[g].tabs[0][0];
  const cur=document.querySelector('.view.active')?.id;
  // ضغطة على نفس الزر ترجع لأول تبويب، وإلا يفتح آخر تبويب كنت فيه
  showView(groupOf(cur)===g?first:(lastTab[g]&&lastTab[g]!=='employeeProfileView'?lastTab[g]:first));
};

/* "يحتاج انتباهك" أول شي في الرئيسية */
(function(){
  const attn=document.getElementById('insSecAttn'),home=document.getElementById('homeView');
  if(attn&&home){attn.classList.add('trial-attn');home.insertBefore(attn,home.firstChild)}
  document.addEventListener('click',e=>{
    const h=e.target.closest('#homeView .ins-toggle');if(!h||e.target.closest('button'))return;
    const sec=h.closest('.ins-sec');if(sec&&typeof insToggleSec==='function')insToggleSec(sec.id);else sec?.classList.toggle('collapsed');
  });
})();

/* ---------- 3. الروابط وزر الرجوع ---------- */
function applyHash(){
  const h=decodeURIComponent(location.hash.replace(/^#/,''));if(!h)return;
  const cur=document.querySelector('.view.active')?.id;
  fromHash=true;
  try{
    if(h.startsWith('employee/')){
      const id=h.slice(9);
      if(state.employees.some(e=>e.id===id)&&!(cur==='employeeProfileView'&&selectedEmployeeId===id))openEmployeeProfile(id);
    }else if(h.startsWith('reports/')){
      if(cur!=='reportsView')showView('reportsView');
      selectReportType(h.slice(8));
    }else if(HASH_VIEW[h]&&HASH_VIEW[h]!==cur)showView(HASH_VIEW[h]);
  }finally{fromHash=false}
}
window.addEventListener('hashchange',applyHash);
const origUnlock=window.unlockApp;
window.unlockApp=function(){origUnlock();setTimeout(()=>{if(location.hash)applyHash();else renderSubtabs(document.querySelector('.view.active')?.id||'homeView')},0)};

/* ---------- 5. زر + للإضافة السريعة ---------- */
window.quickAdd=function(){
  let sh=document.getElementById('trialQuick');
  if(!sh){
    sh=document.createElement('div');sh.id='trialQuick';sh.className='trial-quick';
    sh.innerHTML=`<div class="trial-quick-panel" role="dialog" aria-label="إضافة سريعة"><div class="trial-grab"></div><strong>إضافة سريعة</strong><div class="trial-quick-grid">
      <button type="button" data-a="leave"><b>🗓</b>إجازة</button>
      <button type="button" data-a="note"><b>🔔</b>ملاحظة / تذكير</button>
      <button type="button" data-a="emp"><b>👤</b>موظف جديد</button>
      <button type="button" data-a="update"><b>📌</b>تحديث عمل</button></div></div>`;
    sh.addEventListener('click',e=>{
      const b=e.target.closest('button[data-a]');
      if(e.target===sh||b)sh.classList.remove('open');
      if(!b)return;
      ({leave:()=>openLeaveModal(),note:()=>openPersonalNoteModal(),emp:()=>openEmployeeModal(),update:()=>openUpdateModal()})[b.dataset.a]();
    });
    document.body.appendChild(sh);
  }
  sh.classList.add('open');
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('trialQuick')?.classList.remove('open')});

/* ---------- 6. ملف الموظف بتبويبات ---------- */
(function(){
  const view=document.getElementById('employeeProfileView');if(!view)return;
  const secs=[...view.children].filter(x=>x.classList.contains('section'));
  if(secs.length<5)return;
  const [head,addNote,ach,leaves,records]=secs;
  const map={leaves:[leaves],notes:[addNote,records],ach:[ach]};
  const bar=document.createElement('div');bar.className='trial-subtabs trial-profile-tabs';
  bar.innerHTML=`<button type="button" data-t="leaves" class="on">الإجازات</button><button type="button" data-t="notes">الملاحظات</button><button type="button" data-t="ach">الإنجازات</button>`;
  head.after(bar);
  function pick(t){
    bar.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
    Object.entries(map).forEach(([k,els])=>els.forEach(el=>el.hidden=k!==t));
  }
  bar.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(b)pick(b.dataset.t)});
  pick('leaves');
  const origOpen=window.openEmployeeProfile;
  window.openEmployeeProfile=function(id){origOpen(id);pick('leaves')};
})();

/* ---------- 7. التقارير ---------- */
(function(){
  const picker=document.querySelector('#reportsView .report-picker'),backup=document.getElementById('smBackupSection');
  if(picker&&backup){
    backup.classList.add('report-panel');backup.id='backupsReportPanel';backup.style.marginTop='';
    const b=document.createElement('button');b.className='report-choice';b.dataset.report='backups';b.type='button';
    b.innerHTML='<span>💾</span><strong>النسخ الاحتياطية</strong><small>آخر 7 أيام</small>';
    b.onclick=()=>selectReportType('backups',b);picker.appendChild(b);
  }
  const origSel=window.selectReportType;
  window.selectReportType=function(type,button){
    origSel(type,button);
    if(type==='backups')smBackupsInit?.();
    if(button){
      history.replaceState(null,'','#reports/'+type);
      if(innerWidth<900)document.getElementById(type+'ReportPanel')?.scrollIntoView({behavior:'smooth',block:'start'});
    }
  };
})();

/* أول تشغيل */
renderSubtabs('homeView');
document.querySelector('.fab')?.classList.remove('hidden');
}
