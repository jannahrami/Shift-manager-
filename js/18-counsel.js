// ==================== نموذج Counseling Session (للأدمن) ====================
// من ملف الموظف: تختار تأخير/استئذان والفترة → رابط خاص (8 ساعات) → الموظف يوقّع من جواله (counsel.html)
// → يرجع هنا → توقّع أنت → طباعة / PDF. بعد توقيع الموظف ينسجّل عليه "Counseling Session" تلقائياً.
{const s=document.createElement('style');s.textContent=CS_CSS+`.cs-list{display:grid;gap:8px;margin:8px 0 14px}.cs-new{border:1px dashed var(--line);border-radius:12px;padding:12px;display:grid;gap:8px}.cs-new .row2{display:flex;gap:8px;flex-wrap:wrap}.cs-new label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--muted);flex:1;min-width:130px}.cs-prev{font-size:13px;font-weight:700;color:#3730a3}.cs-modal-paper{max-height:62vh;overflow:auto;background:#f3f4f6;padding:10px;border-radius:10px}`;document.head.appendChild(s)}
const CS_KIND={late:'تأخير',excuse:'استئذان'};
const csLink=t=>new URL('counsel.html',location.href).href.split('?')[0]+'#'+t;
let csRows=[],csEmp=null,csOpenRow=null,csPad=null;
/* ساعة الوصول لو مو مسجلة = بداية الشفت + دقايق التأخير */
function csArrive(h,m){m=Number(m)||0;if(!h||!m)return '';const [a,b]=h[0].split(':').map(Number),t=(a*60+b+m)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function csItemsFor(empId,kind,from,to){
  const type=kind==='late'?'Late':'Excuse';
  return (state.records||[]).filter(r=>r.employeeId===empId&&r.type===type&&r.date>=from&&r.date<=to).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>{
    const g=groupShiftForDate(r.date),h=SHIFT_HOURS[g.code];return {date:r.date,shift:h?`${g.code} (${h[0]}–${h[1]})`:(g.code||''),time:kind==='late'?(r.arrivedAt||csArrive(h,r.minutes)):(r.fromTime&&r.toTime?`${r.fromTime} – ${r.toTime}`:''),mins:Number(r.minutes)||0};
  });
}
function csDefaultFrom(empId,kind){
  const t=todayISO();if(kind==='excuse')return t.slice(0,8)+'01';
  const y=t.slice(0,4),lastC=(state.records||[]).filter(r=>r.employeeId===empId&&r.type==='Counseling Session'&&String(r.date).slice(0,4)===y).map(r=>r.date).sort().pop();
  return lastC?addDaysISO(lastC,1):y+'-01-01';
}
async function csOpen(empId){
  csFromArchive=false;const e=state.employees.find(x=>x.id===empId);if(!e)return;csEmp=e;
  xtModal(`<h3>📄 Counseling Session — ${esc(e.nameAr||e.name)}</h3><div class="cs-list" id="csList"><div class="small-note">جاري التحميل…</div></div>
    <div class="cs-new"><b>نموذج جديد</b>
      <div class="row2"><label>النوع<select id="csKind" onchange="csKindChanged()"><option value="late">تأخير (Late)</option><option value="excuse">استئذان (Excuse)</option></select></label>
      <label>من<input type="date" id="csFrom" onchange="csPreview()"></label><label>إلى<input type="date" id="csTo" onchange="csPreview()"></label></div>
      <div class="cs-prev" id="csPrev"></div>
      <div class="xt-modal-acts"><button class="secondary" onclick="csShowDraft()">معاينة النموذج</button><button class="primary" id="csCreateBtn" onclick="csCreate()">إنشاء رابط التوقيع</button><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div>
    </div>`);
  document.getElementById('csTo').value=todayISO();csKindChanged();csLoadList();
}
function csKindChanged(){document.getElementById('csFrom').value=csDefaultFrom(csEmp.id,document.getElementById('csKind').value);csPreview()}
function csDraft(){
  const kind=document.getElementById('csKind').value,from=document.getElementById('csFrom').value,to=document.getElementById('csTo').value;
  const items=from&&to?csItemsFor(csEmp.id,kind,from,to):[],tot=items.reduce((n,x)=>n+x.mins,0);
  return {kind,from,to,items,total:csHM(tot)||''};
}
function csPreview(){const d=csDraft(),b=document.getElementById('csPrev');if(b)b.textContent=d.items.length?`${d.items.length} ${CS_KIND[d.kind]} في الفترة · المجموع ${d.total||'—'}`:`ما فيه ${CS_KIND[d.kind]} مسجّل في هذي الفترة`}
async function csLogo(){if(!xtLogo){try{const l=await supabaseFetch('/rest/v1/sm_reference?id=eq.xtime_logo&select=data');if(l.ok)xtLogo=(await l.json())[0]?.data?.img||''}catch(e){}}return xtLogo}
async function csShowDraft(){
  const d=csDraft();if(!d.items.length){alert('ما فيه سجلات في هذي الفترة');return}
  const e=csEmp,logo=await csLogo(),w=window.open('','_blank');if(!w){alert('اسمح بالنوافذ المنبثقة');return}
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Draft</title><style>body{margin:24px;background:#fff}${CS_CSS}</style></head><body>${csPaper({name:e.name,badge:e.empId,kind:d.kind,date:todayISO(),items:d.items,total:d.total,logo})}</body></html>`);w.document.close();
}
async function csLoadList(){
  const box=document.getElementById('csList');if(!box||!csEmp)return;
  try{const r=await supabaseFetch(`/rest/v1/sm_counsel?employee_id=eq.${encodeURIComponent(csEmp.id)}&select=token,kind,form_date,items,total,status,expires_at,created_at&order=created_at.desc`);if(!r.ok)throw 0;csRows=await r.json()}catch(e){box.innerHTML='<div class="small-note">تعذر تحميل النماذج السابقة</div>';return}
  box.innerHTML=csRows.length?csRows.map(r=>{const s=xtStatusOf(r),[lab,cls]=XT_STATUS[s]||[s,''];
    return `<div class="xt-item"><div class="xt-item-main"><b>${CS_KIND[r.kind]} · ${fmtDate(r.form_date)}</b><small>${(r.items||[]).length} مرات · ${esc(r.total||'—')}</small></div><span class="xt-badge ${cls}">${lab}</span>
    <div class="xt-acts">${s==='sent'?`<button class="secondary" onclick="csShare('${r.token}')">الرابط</button><button class="ghost danger" onclick="csCancel('${r.token}')">إلغاء</button>`:''}${s==='signed'||s==='approved'?`<button class="secondary" onclick="csView('${r.token}')">${s==='signed'?'فتح واعتماد':'فتح / PDF'}</button>`:''}</div></div>`}).join(''):'<div class="small-note">ما فيه نماذج سابقة لهذا الموظف</div>';
}
async function csCreate(){
  const d=csDraft(),e=csEmp;if(!d.items.length){alert('ما فيه سجلات في هذي الفترة');return}
  const btn=document.getElementById('csCreateBtn');btn.disabled=true;
  try{const res=await supabaseFetch('/rest/v1/sm_counsel',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({employee_id:e.id,employee_name:e.name||rosterEmployeeName(e),badge:String(e.empId||''),kind:d.kind,form_date:todayISO(),items:d.items,total:d.total,expires_at:new Date(Date.now()+8*3600e3).toISOString()})});
    if(!res.ok)throw new Error(await res.text());const [row]=await res.json();csRows.unshift(row);csShare(row.token)}
  catch(err){alert('تعذر إنشاء النموذج: '+err.message);btn.disabled=false}
}
function csShare(token){
  const r=csRows.find(x=>x.token===token),e=csEmp,link=csLink(token),msg=`نموذج Counseling Session (${r.kind==='late'?'Late':'Excuse'}) — اقرأه ووقّع من جوالك (الرابط صالح لمدة 8 ساعات):\n${link}`,wa=xtWaNumber(e?.phone);
  xtModal(`<h3>رابط التوقيع — ${esc(e?.nameAr||e?.name||'')}</h3><p class="small-note">صالح لين ${new Date(r.expires_at).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})} · للموظف هذا بس · يتقفل بعد التوقيع</p>
    <input class="xt-linkbox" readonly value="${esc(link)}" onclick="this.select()">
    <div class="xt-modal-acts"><a class="primary xt-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">واتساب${wa?'':' (اختر الرقم)'}</a><button class="secondary" onclick="navigator.clipboard?.writeText('${link}').then(()=>this.textContent='تم النسخ ✓')">نسخ الرابط</button><button class="ghost" onclick="csBack('${e.id}')">رجوع</button></div>`);
}
async function csCancel(token){
  if(!confirm('إلغاء النموذج؟ الرابط يتوقف.'))return;
  const res=await supabaseFetch(`/rest/v1/sm_counsel?token=eq.${token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({status:'cancelled'})});
  if(res.ok){csLoadList();if(csFromArchive)renderCsArchive()}else alert('تعذر الإلغاء');
}
async function csView(token){
  let d;try{const res=await supabaseFetch(`/rest/v1/sm_counsel?token=eq.${token}&select=*`);if(!res.ok)throw 0;const [r]=await res.json();d={...r,name:r.employee_name,date:r.form_date,logo:await csLogo()}}catch(e){alert('تعذر فتح النموذج');return}
  csOpenRow=d;await csRecordSigned();
  xtModal(`<div class="cs-modal-paper">${csPaper(d)}</div>
    ${d.status==='signed'?`<div class="xt-approve"><b>توقيعك (Rami M Jannah)</b><canvas class="xt-pad" id="csPad"></canvas><div class="xt-modal-acts"><button class="primary" onclick="csApprove()">توقيع واعتماد</button><button class="ghost" onclick="csPad&&csPad.clear()">مسح</button><button class="ghost" onclick="csBack('${esc(d.employee_id)}')">رجوع</button></div></div>`
    :`<div class="xt-modal-acts"><button class="primary" onclick="csPrint()">طباعة / PDF</button><button class="ghost" onclick="csBack('${esc(d.employee_id)}')">رجوع</button></div>`}`,true);
  if(d.status==='signed')csPad=xtSignPad(document.getElementById('csPad'));
}
async function csApprove(){
  if(!csPad||csPad.isEmpty()){alert('وقّع أول');return}
  const token=csOpenRow.token,res=await supabaseFetch(`/rest/v1/sm_counsel?token=eq.${token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({admin_sig:csPad.toPNG(),approved_at:new Date().toISOString(),status:'approved'})});
  if(!res.ok){alert('تعذر الحفظ');return}csView(token);
}
function csPrint(){
  const d=csOpenRow;if(!d)return;const w=window.open('','_blank');if(!w){alert('اسمح بالنوافذ المنبثقة للطباعة');return}
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Counseling ${csEsc(d.badge||'')} ${csEsc(d.form_date)}</title><style>body{margin:0;background:#fff}${CS_CSS}@page{size:A4;margin:16mm}</style></head><body>${csPaper(d)}<script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();
}
/* الموظف وقّع → سجل Counseling Session عليه (مرة وحدة) → يختفي تنبيه التأخير */
async function csRecordSigned(){
  if(!isAdmin())return;let rows;
  try{const res=await supabaseFetch('/rest/v1/sm_counsel?recorded=eq.false&status=in.(signed,approved)&select=token,employee_id,kind,items,total,signed_at,form_date');if(!res.ok)return;rows=await res.json()}catch(e){return}
  if(!rows.length)return;state.records=state.records||[];
  rows.forEach(r=>{if(state.records.some(x=>x.counselToken===r.token))return;
    state.records.push({id:crypto.randomUUID?crypto.randomUUID():'rec-'+Date.now()+Math.random(),employeeId:r.employee_id,type:'Counseling Session',date:String(r.signed_at||r.form_date).slice(0,10),note:`Counseling Session — ${r.kind==='late'?'Late':'Excuse'} (${(r.items||[]).length} مرات${r.total?` · ${r.total}`:''})`,createdAt:new Date().toISOString(),source:'counsel',counselToken:r.token})});
  save();
  for(const r of rows){try{await supabaseFetch(`/rest/v1/sm_counsel?token=eq.${r.token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({recorded:true})})}catch(e){}}
  if(typeof renderConditionalReminder==='function')renderConditionalReminder();if(selectedEmployeeId&&typeof renderEmployeeProfile==='function')renderEmployeeProfile();
}
{const _role=window.applyRoleUI;window.applyRoleUI=function(){const r=_role.apply(this,arguments);if(isAdmin())setTimeout(csRecordSigned,5000);return r}}

// ==================== أرشيف Counseling (التقارير) ====================
let csFromArchive=false,csArch=[];
function csBack(empId){if(csFromArchive){xtCloseModal();renderCsArchive()}else csOpen(empId)}
const CS_ST_EN={sent:'Awaiting employee signature',signed:'Signed — awaiting approval',approved:'Approved',cancelled:'Cancelled',expired:'Link expired'};
function csArchFilter(){
  const v=id=>document.getElementById(id)?.value||'',y=v('csaYear'),m=v('csaMonth'),k=v('csaKind'),st=v('csaStatus'),q=v('csaSearch').trim().toLowerCase();
  return csArch.filter(r=>{const d=String(r.form_date);if(y&&d.slice(0,4)!==y)return false;if(m&&d.slice(5,7)!==m)return false;if(k&&r.kind!==k)return false;if(st&&xtStatusOf(r)!==st)return false;
    if(q){const e=state.employees.find(x=>x.id===r.employee_id);const hay=[r.employee_name,r.badge,e?.nameAr,e?.name].join(' ').toLowerCase();if(!hay.includes(q))return false}return true});
}
async function renderCsArchive(reload){
  const box=document.getElementById('csArchiveBox');if(!box)return;
  if(reload||!csArch.length){box.innerHTML='<div class="small-note">جاري التحميل…</div>';
    try{const r=await supabaseFetch('/rest/v1/sm_counsel?select=token,employee_id,employee_name,badge,kind,form_date,items,total,status,expires_at,created_at,signed_at,approved_at&order=form_date.desc,created_at.desc&limit=1000');if(!r.ok)throw 0;csArch=await r.json()}
    catch(e){box.innerHTML='<div class="empty">تعذر التحميل — حاول مرة ثانية</div>';return}}
  const ys=document.getElementById('csaYear');if(ys&&ys.options.length<=1){const years=[...new Set([todayISO().slice(0,4),...csArch.map(r=>String(r.form_date).slice(0,4))])].sort().reverse();ys.innerHTML='<option value="">كل السنوات</option>'+years.map(y=>`<option>${y}</option>`).join('');ys.value=todayISO().slice(0,4)}
  const rows=csArchFilter(),cnt=st=>rows.filter(r=>xtStatusOf(r)===st).length;
  const stats=`<div class="csa-stats"><span class="xt-badge xt-s-ok">معتمد: ${cnt('approved')}</span><span class="xt-badge xt-s-signed">ينتظر توقيعك: ${cnt('signed')}</span><span class="xt-badge xt-s-sent">ينتظر توقيع الموظف: ${cnt('sent')}</span><span class="xt-badge xt-s-off">ملغي / منتهي: ${cnt('cancelled')+cnt('expired')}</span></div>`;
  if(!rows.length){box.innerHTML=stats+'<div class="empty">ما فيه نماذج بهذي الفلاتر</div>';return}
  box.innerHTML=stats+`<div class="att-wrap"><table class="att-table"><thead><tr><th>#</th><th>الموظف</th><th>الباج</th><th>النوع</th><th>التاريخ</th><th>عدد المرات</th><th>المجموع</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${rows.map((r,i)=>{const s=xtStatusOf(r),[lab,cls]=XT_STATUS[s]||[s,''],e=state.employees.find(x=>x.id===r.employee_id);
    return `<tr><td>${i+1}</td><td style="text-align:start">${esc(e?.nameAr||r.employee_name)}</td><td>${esc(r.badge)}</td><td>${CS_KIND[r.kind]}</td><td>${fmtDate(r.form_date)}</td><td>${(r.items||[]).length}</td><td>${esc(r.total||'—')}</td><td><span class="xt-badge ${cls}">${lab}</span></td>
    <td>${s==='sent'?`<button class="secondary csa-btn" onclick="csArchShare('${r.token}')">الرابط</button>`:''}${s==='signed'||s==='approved'?`<button class="secondary csa-btn" onclick="csArchView('${r.token}')">${s==='signed'?'فتح واعتماد':'فتح / PDF'}</button>`:''}</td></tr>`}).join('')}
  </tbody></table></div>`;
}
function csArchCtx(token){const r=csArch.find(x=>x.token===token);if(!r)return null;csEmp=state.employees.find(x=>x.id===r.employee_id)||{id:r.employee_id,name:r.employee_name};csRows=csArch;csFromArchive=true;return r}
function csArchShare(token){if(csArchCtx(token))csShare(token)}
function csArchView(token){if(csArchCtx(token))csView(token)}
function exportCsArchive(){
  const rows=csArchFilter();if(!rows.length){alert('ما فيه نماذج بهذي الفلاتر');return}
  const E=(v,s)=>({v,s}),N=9,blank=s=>Array.from({length:N-1},()=>E('',s)),fd=d=>{const [y,m,dd]=String(d).slice(0,10).split('-');return `${dd}/${m}/${y}`};
  const y=document.getElementById('csaYear')?.value,m=document.getElementById('csaMonth')?.value,per=y?(m?`${m}/${y}`:y):'All';
  const out=[{height:30,cells:[E('Group A — Counseling Sessions Archive','title'),...blank('title')]},{height:20,cells:[E('Period: '+per,'sub'),...blank('sub')]},{cells:[]},
    {height:30,cells:['#','Employee Name','Badge','Type','Date','No. of Times','Total','Status','Signed On'].map(v=>E(v,'head'))}];
  rows.forEach((r,i)=>{const z=i%2?'zebraC':'bodyC';out.push({height:20,cells:[E(i+1,z),E(r.employee_name,i%2?'zebra':'body'),E(String(r.badge||''),z),E(r.kind==='late'?'Late':'Excuse',z),E(fd(r.form_date),z),E((r.items||[]).length,z),E(r.total||'',z),E(CS_ST_EN[xtStatusOf(r)]||r.status,z),E(r.signed_at?fd(r.signed_at):'',z)]})});
  lpxDownload(lpxWorkbook([{name:'Counseling',ltr:true,cols:[5,30,10,10,12,12,12,26,12],rows:out,merges:['A1:I1','A2:I2'],freeze:4}]),`Group_A_Counseling_Archive_${per.replace('/','-')}.xlsx`);
}
{const _s=window.selectReportType;window.selectReportType=function(type,btn){_s(type,btn);if(type==='counselArchive')renderCsArchive(true)}}
