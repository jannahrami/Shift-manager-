// ==================== استئذان X-Time (للأدمن) ====================
// إنشاء طلب لموظف → رابط خاص (8 ساعات) → الموظف يعبّي ويوقّع (xtime.html) → يرجع هنا → الأدمن يوقّع الاعتماد.
// بعد توقيع الموظف ينسجّل عليه تلقائياً سجل "X-Time" (يظهر في Employees highlight).
let xtRows=[],xtLogo='',xtBusy=false;
{const s=document.createElement("style");s.textContent=XT_CSS;document.head.appendChild(s)}
{
  const _show=window.showView;
  window.showView=function(id){const r=_show.apply(this,arguments);if(id==='xtimeView')xtInit();return r};
  const _role=window.applyRoleUI;
  window.applyRoleUI=function(){const r=_role.apply(this,arguments);const b=document.getElementById('xtNavBtn');if(b)b.style.display=isAdmin()?'':'none';if(isAdmin())setTimeout(()=>xtLoad(true),4000);return r};
}
const XT_STATUS={sent:['بانتظار توقيع الموظف','xt-s-sent'],signed:['وقّع — بانتظار اعتمادك','xt-s-signed'],approved:['معتمد','xt-s-ok'],cancelled:['ملغي','xt-s-off'],expired:['انتهى الرابط','xt-s-off']};
const xtStatusOf=r=>r.status==='sent'&&new Date(r.expires_at)<new Date()?'expired':r.status;
const xtLink=t=>new URL('xtime.html',location.href).href.split('?')[0]+'#'+t;
const xtReasonAr={personal:'ظروف شخصية/عائلية',appointment:'موعد',other:'أخرى'};
function xtInit(){
  const sel=document.getElementById('xtEmp');
  if(sel){const cur=sel.value;sel.innerHTML='<option value="">اختر الموظف</option>'+[...state.employees].sort((a,b)=>String(rosterEmployeeName(a)).localeCompare(String(rosterEmployeeName(b)),'ar')).map(e=>`<option value="${esc(e.id)}">${esc(rosterEmployeeName(e))}${e.empId?' — '+esc(e.empId):''}</option>`).join('');sel.value=cur}
  const d=document.getElementById('xtDate');if(d&&!d.value)d.value=todayISO();
  xtLoad();
}
async function xtLoad(silent){
  if(!isAdmin()||xtBusy)return;xtBusy=true;
  try{
    const res=await supabaseFetch('/rest/v1/sm_xtime?select=token,employee_id,employee_name,badge,form_date,created_at,expires_at,status,fields,signed_at,approved_at,recorded&order=created_at.desc&limit=1000');
    if(!res.ok)throw new Error(res.status);xtRows=await res.json();
    await xtRecordSigned();
    if(!silent||document.getElementById('xtimeView')?.classList.contains('active'))xtRender();
  }catch(e){if(!silent){const b=document.getElementById('xtList');if(b)b.innerHTML='<div class="empty">تعذر التحميل — حاول مرة ثانية</div>'}}
  finally{xtBusy=false}
}
/* الموظف وقّع → سجل X-Time عليه (مرة وحدة) */
async function xtRecordSigned(){
  const todo=xtRows.filter(r=>(r.status==='signed'||r.status==='approved')&&!r.recorded);if(!todo.length)return;
  state.records=state.records||[];
  todo.forEach(r=>{const f=r.fields||{},h=f.total||f.hours||'';
    if(!state.records.some(x=>x.xtimeToken===r.token))state.records.push({id:crypto.randomUUID?crypto.randomUUID():'rec-'+Date.now()+Math.random(),employeeId:r.employee_id,type:'X-Time',date:r.form_date,note:`استئذان X-Time${h?` ${h} ساعة`:''}${f.reason?` — ${xtReasonAr[f.reason]||f.reason}`:''}${f.remarks?` (${f.remarks})`:''}`,createdAt:new Date().toISOString(),source:'xtime',xtimeToken:r.token})});
  save();
  for(const r of todo){try{const res=await supabaseFetch(`/rest/v1/sm_xtime?token=eq.${r.token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({recorded:true})});if(res.ok)r.recorded=true}catch(e){}}
}
let xtMode='cur';
function xtSetMode(m){xtMode=m;xtRender()}
function xtRender(){
  const box=document.getElementById('xtList');if(!box)return;
  // السنة الحالية + أي طلب للحين مفتوح (بانتظار توقيع/اعتماد) من سنة قبل؛ الباقي أرشيف
  const y=todayISO().slice(0,4),open=r=>{const s=xtStatusOf(r);return s==='sent'||s==='signed'},yr=r=>String(r.form_date||r.created_at||'').slice(0,4);
  const cur=xtRows.filter(r=>yr(r)===y||open(r)),arc=xtRows.filter(r=>!cur.includes(r));
  const rows=xtMode==='arc'?arc:cur;
  const tabs=`<div class="xt-tabs"><button type="button" class="${xtMode==='cur'?'on':''}" onclick="xtSetMode('cur')">${y} <small>${cur.length}</small></button><button type="button" class="${xtMode==='arc'?'on':''}" onclick="xtSetMode('arc')">الأرشيف <small>${arc.length}</small></button></div>`;
  if(!rows.length){box.innerHTML=tabs+`<div class="empty">${xtMode==='arc'?'ما فيه طلبات في الأرشيف':`ما فيه طلبات استئذان في ${y}`}</div>`;return}
  box.innerHTML=tabs+rows.map(r=>{const s=xtStatusOf(r),[lab,cls]=XT_STATUS[s]||[s,''],f=r.fields||{},h=f.total||f.hours;
    return `<div class="xt-item"><div class="xt-item-main"><b>${esc(r.employee_name)}</b><small>${esc(r.badge||'')} · ${fmtDate(r.form_date)}${h?` · ${esc(h)} ساعة`:''}${f.reason?` · ${esc(xtReasonAr[f.reason]||'')}`:''}</small></div>
      <span class="xt-badge ${cls}">${lab}</span>
      <div class="xt-acts">${s==='sent'?`<button class="secondary" onclick="xtShare('${r.token}')">الرابط</button><button class="ghost danger" onclick="xtCancel('${r.token}')">إلغاء</button>`:''}
      ${s==='signed'||s==='approved'?`<button class="secondary" onclick="xtOpen('${r.token}')">${s==='signed'?'فتح واعتماد':'فتح / طباعة'}</button>`:''}</div></div>`}).join('');
}
async function xtCreate(){
  const id=document.getElementById('xtEmp').value,date=document.getElementById('xtDate').value||todayISO(),e=state.employees.find(x=>x.id===id);
  if(!e){alert('اختر الموظف');return}
  const btn=document.getElementById('xtCreateBtn');btn.disabled=true;
  try{const res=await supabaseFetch('/rest/v1/sm_xtime',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({employee_id:e.id,employee_name:e.name||rosterEmployeeName(e),badge:String(e.empId||''),form_date:date,expires_at:new Date(Date.now()+8*3600e3).toISOString()})});
    if(!res.ok)throw new Error(await res.text());const [row]=await res.json();xtRows.unshift(row);xtRender();xtShare(row.token)}
  catch(err){alert('تعذر إنشاء الطلب: '+err.message)}
  finally{btn.disabled=false}
}
function xtWaNumber(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('05'))d='966'+d.slice(1);else if(d.startsWith('5')&&d.length===9)d='966'+d;return d}
function xtShare(token){
  const r=xtRows.find(x=>x.token===token),e=state.employees.find(x=>x.id===r?.employee_id),link=xtLink(token),msg=`نموذج استئذان X-Time — عبّه ووقّع من جوالك (الرابط صالح لمدة 8 ساعات):\n${link}`,wa=xtWaNumber(e?.phone);
  xtModal(`<h3>رابط الاستئذان — ${esc(r?.employee_name||'')}</h3><p class="small-note">صالح لين ${new Date(r.expires_at).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})} · للموظف هذا بس · يتقفل بعد التوقيع</p>
    <input class="xt-linkbox" readonly value="${esc(link)}" onclick="this.select()">
    <div class="xt-modal-acts"><a class="primary xt-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">واتساب${wa?'':' (اختر الرقم)'}</a><button class="secondary" onclick="navigator.clipboard?.writeText('${link}').then(()=>this.textContent='تم النسخ ✓')">نسخ الرابط</button><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div>`);
}
async function xtCancel(token){
  if(!confirm('إلغاء الطلب؟ الرابط يتوقف.'))return;
  const res=await supabaseFetch(`/rest/v1/sm_xtime?token=eq.${token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({status:'cancelled'})});
  if(res.ok){const r=xtRows.find(x=>x.token===token);if(r)r.status='cancelled';xtRender()}else alert('تعذر الإلغاء');
}
async function xtFull(token){
  const res=await supabaseFetch(`/rest/v1/sm_xtime?token=eq.${token}&select=*`);if(!res.ok)throw new Error(res.status);const [r]=await res.json();
  if(!xtLogo){const l=await supabaseFetch('/rest/v1/sm_reference?id=eq.xtime_logo&select=data');if(l.ok)xtLogo=(await l.json())[0]?.data?.img||''}
  return {...r,name:r.employee_name,date:r.form_date,logo:xtLogo};
}
let xtPad=null,xtOpenRow=null;
async function xtOpen(token){
  let d;try{d=await xtFull(token)}catch(e){alert('تعذر فتح النموذج');return}
  xtOpenRow=d;
  xtModal(`<div class="xt-modal-paper">${xtPaper(d)}</div>
    ${d.status==='signed'?`<div class="xt-approve"><b>توقيعك للاعتماد</b><canvas class="xt-pad" id="xtPad"></canvas><div class="xt-modal-acts"><button class="primary" onclick="xtApprove()">اعتماد وتوقيع</button><button class="ghost" onclick="xtPad&&xtPad.clear()">مسح</button><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div></div>`
    :`<div class="xt-modal-acts"><button class="primary" onclick="xtPrint()">طباعة / PDF</button><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div>`}`,true);
  if(d.status==='signed')xtPad=xtSignPad(document.getElementById('xtPad'));
}
async function xtApprove(){
  if(!xtPad||xtPad.isEmpty()){alert('وقّع أول');return}
  const sig=xtPad.toPNG(),token=xtOpenRow.token;
  const res=await supabaseFetch(`/rest/v1/sm_xtime?token=eq.${token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({admin_sig:sig,approved_at:new Date().toISOString(),status:'approved'})});
  if(!res.ok){alert('تعذر الحفظ');return}
  const r=xtRows.find(x=>x.token===token);if(r)r.status='approved';xtRender();xtOpen(token);
}
function xtPrint(){
  const d=xtOpenRow;if(!d)return;const w=window.open('','_blank');if(!w){alert('اسمح بالنوافذ المنبثقة للطباعة');return}
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>X-Time ${xtEsc(d.badge||'')} ${xtEsc(d.form_date)}</title><style>body{margin:24px;background:#fff}${XT_CSS}@page{size:A4;margin:14mm}</style></head><body>${xtPaper(d)}<script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();
}
function xtModal(html,wide){
  let m=document.getElementById('xtModal');if(!m){m=document.createElement('div');m.id='xtModal';m.className='xt-modal';m.onclick=ev=>{if(ev.target===m)xtCloseModal()};document.body.appendChild(m)}
  m.innerHTML=`<div class="xt-modal-box ${wide?'wide':''}">${html}</div>`;m.classList.add('show');
}
function xtCloseModal(){document.getElementById('xtModal')?.classList.remove('show');xtPad=null}
