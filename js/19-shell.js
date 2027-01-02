/* ===== Redesign v2: sidebar shell + home components. Uses the existing buttons and functions, so permissions and logic stay the same. ===== */
(function(){
const ic=d=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICO={
  home:'<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  box:'<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  check:'<path d="M9 11l2 2 4-4"/><rect x="4" y="4" width="16" height="16" rx="2"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  chart:'<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  pin:'<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  out:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
  chev:'<path d="M15 18l-6-6 6-6"/>'
};
/* each item: label, icon, view | group | act | href, src = existing nav button whose visibility it mirrors */
const NAV=[
  ['التشغيل',[
    {l:'الرئيسية',i:'home',view:'insightsView'},
    {l:'التوزيع',i:'shield',group:'dist',src:'#navDist'},
    {l:'استئذان X-Time',i:'clock',view:'xtimeView',src:'#xtNavBtn'},
    {l:'مستلزمات البوابات',i:'box',view:'gateSuppliesView'},
    {l:'Inspection',i:'check',view:'inspectionView',src:'#insNavBtn'}]],
  ['الموظفين',[
    {l:'الموظفون',i:'users',view:'employeesView',count:()=>state.employees.length},
    {l:'تنظيم الإجازات',i:'cal',group:'leaves',src:'#navLeaves'},
    {l:'أرقام تهمك',i:'phone',view:'contactsView'}]],
  ['التقارير',[
    {l:'التقارير',i:'chart',view:'reportsView'},
    {l:'أرشيف Counseling',i:'file',act:'counsel',admin:true},
    {l:'PRC Grid Finder',i:'pin',href:'https://jannahrami.github.io/newgrid/'}]],
  ['الإدارة',[
    {l:'التحديثات',i:'gear',view:'updateView'},
    {l:'النسخ الاحتياطية',i:'save',view:'backupsView',src:'#backupsNavBtn'},
    {l:'حسابات القراءة',i:'eye',view:'viewersView',src:'#viewersNavBtn'},
    {l:'مرجع',i:'book',view:'referenceView',src:'#refNavBtn'},
    {l:'المساعد الذكي',i:'mic',act:'ai',admin:true}]]
];
const ITEMS=NAV.flatMap(g=>g[1]);
function srcBtn(it){return it.src?document.querySelector(it.src):it.view?document.querySelector(`.bottom-nav .navbtn[data-view="${it.view}"]`):null}
function hiddenItem(it){
  if(it.admin&&!(typeof isAdmin==='function'&&isAdmin()))return true;
  const b=it.src&&document.querySelector(it.src);return !!(b&&(b.style.display==='none'||b.classList.contains('admin-only')));
}
window.v2Nav=function(k){
  const it=ITEMS[k];if(!it)return;document.body.classList.remove('v2-open');
  if(it.act==='counsel'){showView('reportsView',srcBtn({view:'reportsView'}));if(typeof selectReportType==='function')selectReportType('counselArchive');return}
  if(it.act==='ai'){if(typeof openAIAssistant==='function')openAIAssistant();return}
  if(it.group){showView(navGroupLast(it.group),srcBtn(it));return}
  if(it.view)showView(it.view,srcBtn(it));
};
function navHTML(){
  let k=-1;
  return NAV.map(([title,items])=>{
    const rows=items.map(it=>{k++;
      const badge=`<span class="v2-c" data-k="${k}"></span>`;
      return it.href?`<a class="v2-nav" data-k="${k}" href="${it.href}" target="_blank" rel="noopener noreferrer">${ic(ICO[it.i])}<span>${it.l}</span></a>`
        :`<button type="button" class="v2-nav" data-k="${k}" onclick="v2Nav(${k})">${ic(ICO[it.i])}<span>${it.l}</span>${badge}</button>`}).join('');
    return `<div class="v2-grp"><h6>${title}</h6>${rows}</div>`}).join('');
}
function refreshNav(){
  document.querySelectorAll('#v2Side .v2-nav').forEach(el=>{const it=ITEMS[+el.dataset.k];el.hidden=hiddenItem(it)});
  document.querySelectorAll('#v2Side .v2-grp').forEach(g=>{g.hidden=![...g.querySelectorAll('.v2-nav')].some(n=>!n.hidden)});
  document.querySelectorAll('#v2Side .v2-c').forEach(c=>{
    const it=ITEMS[+c.dataset.k],b=srcBtn(it),dot=b&&b.querySelector('.lp-nav-dot,[class*="dot"]');
    if(it.count){try{c.textContent=it.count()||'';c.className='v2-c'}catch(e){}}
    else if(dot&&dot.textContent.trim()){c.textContent=dot.textContent.trim();c.className='v2-c w'}
    else{c.textContent='';c.className='v2-c'}
  });
  const who=document.getElementById('v2Who');
  if(who){const adm=typeof isAdmin==='function'&&isAdmin();who.innerHTML=`<b>${adm?'Admin':esc(viewerName||'حساب عرض')}</b><small>${adm?'إدارة كاملة':'عرض فقط'}</small>`}
}
function syncActive(id){
  const g=typeof navGroupOf==='function'?navGroupOf(id):'';
  document.querySelectorAll('#v2Side .v2-nav').forEach(el=>{const it=ITEMS[+el.dataset.k];el.classList.toggle('on',!!(it.view&&it.view===id)||!!(g&&it.group===g))});
  const t=document.querySelector('#v2Side .v2-nav.on span'),cr=document.getElementById('v2Crumb');
  const extra={employeeProfileView:'الموظفون / ملف الموظف'}[id];
  if(cr)cr.innerHTML=`Group A / <b>${extra||(t?t.textContent:'')}</b>`;
}
function buildShell(){
  const shell=document.getElementById('appShell');if(!shell||document.getElementById('v2Side'))return;
  document.body.classList.add('v2');
  const side=document.createElement('aside');side.id='v2Side';side.className='v2-side';
  side.innerHTML=`<div class="v2-brand"><span class="v2-mark">A</span><div><b>Shift Manager</b><small>Group A · أمن</small></div></div>
    <nav class="v2-navs" aria-label="القائمة">${navHTML()}</nav>
    <div class="v2-foot"><span class="v2-av">${ic(ICO.users)}</span><div id="v2Who"></div><button type="button" class="v2-out" title="تسجيل الخروج" onclick="logout()">${ic(ICO.out)}</button></div>`;
  const top=document.createElement('header');top.id='v2Top';top.className='v2-top';
  top.innerHTML=`<button type="button" class="v2-ib v2-menu" aria-label="القائمة" onclick="document.body.classList.toggle('v2-open')">${ic(ICO.menu)}</button><div class="v2-crumb" id="v2Crumb"></div><div class="v2-tools" id="v2Tools"></div>`;
  const scrim=document.createElement('div');scrim.className='v2-scrim';scrim.onclick=()=>document.body.classList.remove('v2-open');
  shell.prepend(scrim);shell.prepend(top);shell.prepend(side);
  /* move the existing working controls (same nodes, same handlers) into the new top bar */
  const tools=top.querySelector('#v2Tools'),search=document.querySelector('.topbar .global-search');
  if(search){search.removeAttribute('style');search.querySelector('.global-search-icon').innerHTML=ic(ICO.search);const inp=search.querySelector('input');if(inp)inp.placeholder='بحث بالاسم أو الرقم الوظيفي';tools.appendChild(search)}
  const ct=document.querySelector('.topbar .cloud-tools');if(ct)tools.appendChild(ct);
  const nb=document.getElementById('notifyBtn');if(nb)nb.innerHTML=ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/>');
  const bb=document.getElementById('backupBtn');if(bb)bb.innerHTML=ic('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>');
  const lo=ct&&ct.querySelector('[onclick="logout()"]');if(lo)lo.innerHTML=ic(ICO.out);
  refreshNav();syncActive((document.querySelector('.view.active')||{}).id||'insightsView');
}
/* ===== home: shift card with 28-day cycle, shift pressure, discipline ladder ===== */
const CODE_AR={A:'مساء',M:'صباح',N:'ليل'};
function dm(iso){return iso?`${iso.slice(8,10)}/${iso.slice(5,7)}`:''}
function v2RenderShiftCard(){
  const tr=document.getElementById('v2Track'),meta=document.getElementById('v2ShiftMeta');if(!tr||!meta||typeof groupShiftForDate!=='function')return;
  const t=todayISO(),cur=groupShiftForDate(t);
  const days=Array.from({length:28},(_,i)=>{const d=addDaysISO(t,i);return {d,c:groupShiftForDate(d).code}});
  tr.innerHTML=`<div class="v2-track">${days.map((x,i)=>`<i class="${['A','M','N'].includes(x.c)?x.c:''} ${i===0?'now':''}" title="${dm(x.d)} · ${CODE_AR[x.c]||'راحة'}"></i>`).join('')}<span class="v2-tnow">اليوم</span></div>
    <div class="v2-tdays"><b>${dm(t)}</b><span>${dm(days[13].d)}</span><span>${dm(days[27].d)}</span></div>
    <div class="v2-tleg"><span><em class="A"></em>مساء</span><span><em class="M"></em>صباح</span><span><em class="N"></em>ليل</span><span><em></em>راحة</span><span class="v2-cyc">الدورة 28 يوم</span></div>`;
  let left=0;for(let i=0;i<28&&days[i].c===cur.code;i++)left++;
  const inLeave=state.employees.filter(e=>employeeStatus(e).text==='إجازة').length;
  const firstM=days.find(x=>x.c==='M'&&(cur.code!=='M'||x.d>addDaysISO(t,left-1)));
  const leftLbl=cur.code==='OFF'||!CODE_AR[cur.code]?'أيام باقية في الراحة':`أيام باقية في ال${CODE_AR[cur.code]}`;
  meta.innerHTML=`<div><b>${left}</b><small>${leftLbl}</small></div><div><b>${inLeave}</b><small>في إجازة اليوم</small></div><div><b>${firstM?dm(firstM.d):'—'}</b><small>${cur.code==='M'?'الصباح القادم':'بداية الصباح'}</small></div>`;
}
function v2RenderPress(){
  const box=document.getElementById('v2Press');if(!box||typeof insShiftBlocks!=='function')return;
  const rows=insShiftBlocks(8).slice(0,4);
  box.innerHTML=rows.length?rows.map(b=>{const cap=INS_CAP[b.code],cls=b.max>=cap?'x':'f';
    return `<div class="v2-prow"><div>${CODE_AR[b.code]||b.code}<small class="num">${dm(b.start)} – ${dm(b.end)}</small></div><div class="v2-bar">${Array.from({length:cap},(_,i)=>`<i class="${i<b.max?cls:''}"></i>`).join('')}</div><b class="num">${b.max}/${cap}</b></div>`}).join('')
    :'<div class="empty">لا توجد شفتات</div>';
}
function v2RenderLadder(){
  const box=document.getElementById('v2Ladder'),yr=document.getElementById('v2LadderYear');if(!box||typeof lateLadder!=='function')return;
  const t=todayISO();if(yr)yr.textContent=`${t.slice(0,4)} · التأخير`;
  const step=L=>L.D?6:L.W?5:L.memos?1+L.memos:L.C?1:0;
  const rows=state.employees.map(e=>({e,L:lateLadder(e.id)})).filter(x=>x.L.lates||x.L.C||x.L.memos||x.L.W||x.L.D)
    .sort((a,b)=>(!!b.L.need-!!a.L.need)||(step(b.L)-step(a.L))||(b.L.lates-a.L.lates));
  if(!rows.length){box.innerHTML='<div class="empty">ما فيه تأخيرات مسجلة هذي السنة</div>';return}
  box.innerHTML=rows.slice(0,6).map(({e,L})=>{
    const done=step(L),needN=L.need?done+1:0,name=esc(e.nameAr||e.name);
    const chain=Array.from({length:6},(_,i)=>{const n=i+1,cls=n<=done?'ok':n===needN?'need':'';return `${i?`<span class="ln ${n<=done?'ok':''}"></span>`:''}<span class="n ${cls}">${n}</span>`}).join('');
    const head=L.need?`<span class="need">يحتاج ${esc(L.label)}</span>`:L.afterD?'<span class="need">راجع الإدارة</span>':`<span>${esc(L.stage==='—'?`${L.lates} تأخير`:L.stage)}</span>`;
    const foot=!L.C&&!L.memos&&!L.W&&!L.D?`<div class="v2-prog"><span>${L.lates} تأخيرات في ${L.year} · الـ Counseling عند 3</span></div>`
      :L.D&&!L.afterD?'':`<div class="v2-prog"><span>بعد آخر إجراء</span><span class="pb"><i class="${L.mins>=LADDER_MIN?'x':''}" style="width:${Math.min(100,L.mins/LADDER_MIN*100)}%"></i></span><span class="num">${L.mins}/${LADDER_MIN} د</span></div>`;
    return `<div class="v2-lrow" role="button" tabindex="0" onclick="openEmployeeProfile('${e.id}')"><div class="h"><b>${name}</b>${head}</div><div class="v2-chain">${chain}</div>${foot}</div>`}).join('');
}
window.v2RenderHome=function(){try{v2RenderShiftCard();v2RenderPress();v2RenderLadder()}catch(err){console.error('v2 home',err)}};
/* top alerts as rows: tag + text + open profile */
window.renderTopAlerts=function(){
  const box=document.getElementById('topAlerts');if(!box)return;
  const adm=!(typeof isAdmin==='function'&&!isAdmin());
  const list=!adm?[]:[...lateCounselingAlerts().map(a=>({id:a.id,tag:a.need?a.need.replace(' Session','').replace(' to File',''):'إدارة',t:a.text,cls:'',cs:a.need==='Counseling Session'?'late':''})),
    ...(typeof excuseHoursAlerts==='function'?excuseHoursAlerts():[]).map(a=>({id:a.id,tag:'استئذان',t:`${a.name}: ${fmtMins(a.m)} هذا الشهر، تعدّى حد 8 ساعات`,cls:'a',cs:'excuse'}))];
  // أيام الشهر اللي ما انحفظ فيها تحضير (لين أمس)
  const miss=adm?v2ThMissing():null;
  if(miss&&(miss.none.length||miss.noCom.length)){const d=x=>Number(x.slice(8,10));const mon=new Date(miss.none.concat(miss.noCom)[0]+'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory',{month:'long'});
    const t=[miss.none.length?`تحضير ما انحفظ: ${miss.none.map(d).join('، ')} ${mon}`:'',miss.noCom.length?`السكن ما انحفظ: ${miss.noCom.map(d).join('، ')} ${mon}`:''].filter(Boolean).join(' · ');
    list.unshift({th:(miss.none[0]||miss.noCom[0]),tag:'التحضير',t,cls:'a'})}
  box.style.display=list.length?'':'none';
  box.innerHTML=list.map(a=>a.th?`<div class="ta-item" role="button" tabindex="0" onclick="v2OpenTahdeer('${a.th}')"><span class="ta-tag ${a.cls}">${esc(a.tag)}</span><span class="ta-t">${esc(a.t)}</span><span class="ta-go">فتح التحضير ${ic(ICO.chev)}</span></div>`
    :`<div class="ta-item" role="button" tabindex="0" onclick="openEmployeeProfile('${a.id}')"><span class="ta-tag ${a.cls}">${esc(a.tag)}</span><span class="ta-t">${esc(a.t)}</span>${a.cs?`<button type="button" class="secondary ta-cs" onclick="event.stopPropagation();v2OpenCounsel('${a.id}','${a.cs}')">Counseling</button>`:''}<span class="ta-go">فتح الملف ${ic(ICO.chev)}</span></div>`).join('');
};
window.v2OpenCounsel=function(id,kind){if(typeof csOpen!=='function')return;csOpen(id);const k=document.getElementById('csKind');if(k&&kind&&k.value!==kind){k.value=kind;try{csKindChanged()}catch{}}};
window.v2OpenTahdeer=function(day){showView('tahdeerView');if(typeof thLoad==='function')thLoad(day)};
/* يجيب أيام التحضير المحفوظة هذا الشهر مرة كل دقيقة، ويعيد رسم التنبيهات لما يوصل */
window.v2ThMiss=null;let v2ThBusy=false;
function v2ThMissing(){
  const t=todayISO(),from=[t.slice(0,8)+'01','2026-12-30'].sort().pop(),to=addDaysISO(t,-1);if(to<from)return null;
  const c=window.v2ThMiss;if(c&&c.key===from+to&&Date.now()-c.at<60000)return c;
  if(!v2ThBusy&&typeof supabaseFetch==='function'){v2ThBusy=true;
    supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${from}&day=lte.${to}&select=day,com:data->community->>title`).then(r=>r.ok?r.json():Promise.reject(r.status)).then(rows=>{
      const m=new Map(rows.map(x=>[x.day,x.com!=null])),none=[],noCom=[];for(let d=from;d<=to;d=addDaysISO(d,1)){if(!m.has(d))none.push(d);else if(!m.get(d))noCom.push(d)}
      window.v2ThMiss={key:from+to,at:Date.now(),none,noCom};v2ThBusy=false;window.renderTopAlerts()}).catch(()=>{v2ThBusy=false})}
  return c&&c.key===from+to?c:null;
}
/* hooks */
const _show=window.showView;window.showView=function(id,btn){const r=_show.apply(this,arguments);syncActive(id==='homeView'?'insightsView':id);return r};
const _role=window.applyRoleUI;window.applyRoleUI=function(){const r=_role.apply(this,arguments);refreshNav();return r};
const _dash=window.renderDashboardShift;window.renderDashboardShift=function(){const r=_dash.apply(this,arguments);v2RenderHome();refreshNav();return r};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',buildShell);else buildShell();
setInterval(refreshNav,15000);
})();
