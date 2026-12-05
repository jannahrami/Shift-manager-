// ==================== حسابات القراءة فقط (الأدمن) ====================
// كل موظف له حساب باسمه، يشوف البرنامج كامل للعرض فقط. الإنشاء/الإيقاف/كلمة المرور/الحذف عن طريق Edge Function sm-viewers.
// الحماية الفعلية في قاعدة البيانات: القراءة مسموحة للأدمن + الحسابات المفعّلة بس (sm_is_viewer).
function smViewersStatus(t,bad){const el=document.getElementById('smViewersStatus');if(el){el.textContent=t||'';el.style.color=bad?'#c0303f':''}}
function smViewersInit(){const sec=document.getElementById('smViewersSection');if(!sec)return;if(!isAdmin()){sec.classList.add('hidden');return}sec.classList.remove('hidden');smViewersLoad()}
async function smViewersCall(body){return lpApi('/functions/v1/sm-viewers',{method:'POST',body:JSON.stringify(body)})}
async function smViewersLoad(){
  const box=document.getElementById('smViewersList');if(!box)return;
  box.innerHTML='<div class="empty">جاري التحميل...</div>';
  try{
    const rows=await lpApi('/rest/v1/sm_viewers?select=user_id,username,display_name,active,created_at&order=display_name')||[];
    box.innerHTML=rows.length?rows.map(r=>`<div class="row viewer-row ${r.active?'':'off'}">
      <div class="row-main"><div class="avatar">${esc(initials(r.display_name))}</div><div><div class="name">${esc(r.display_name)}</div><div class="meta" dir="ltr" style="text-align:right">${esc(r.username)}</div></div></div>
      <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap"><span class="badge ${r.active?'b-green':'b-red'}">${r.active?'مفعّل':'موقوف'}</span>
        <button class="secondary" onclick="smViewerToggle('${r.user_id}',${!r.active})">${r.active?'إيقاف':'تفعيل'}</button>
        <button class="secondary" onclick="smViewerPassword('${r.user_id}','${esc(r.display_name).replace(/'/g,'&#039;')}')">كلمة المرور</button>
        <button class="secondary" onclick="smViewerDelete('${r.user_id}','${esc(r.display_name).replace(/'/g,'&#039;')}')">حذف</button></div>
    </div>`).join(''):'<div class="empty">ما فيه حسابات قراءة. أضف أول حساب من فوق.</div>';
    smViewersStatus(`${rows.length} حساب · ${rows.filter(r=>r.active).length} مفعّل`);
  }catch(e){box.innerHTML='';smViewersStatus('تعذر التحميل: '+e.message,true)}
}
async function smViewerCreate(){
  const name=document.getElementById('vwName'),user=document.getElementById('vwUser'),pass=document.getElementById('vwPass');
  const body={action:'create',display_name:name.value.trim(),username:user.value.trim().toLowerCase(),password:pass.value};
  if(!body.display_name)return smViewersStatus('اكتب اسم الموظف',true);
  if(!/^[a-z0-9._-]{3,30}$/.test(body.username))return smViewersStatus('اسم المستخدم: حروف إنجليزية وأرقام فقط (3 إلى 30)',true);
  if(body.password.length<8)return smViewersStatus('كلمة المرور 8 حروف أو أكثر',true);
  smViewersStatus('جاري الإنشاء...');
  try{await smViewersCall(body);name.value='';user.value='';pass.value='';await smViewersLoad();smViewersStatus(`تم إنشاء حساب ${body.display_name} ✓ — اسم المستخدم: ${body.username}`)}
  catch(e){smViewersStatus('تعذر الإنشاء: '+e.message,true)}
}
async function smViewerToggle(id,active){
  try{await smViewersCall({action:'update',user_id:id,active});smViewersLoad()}catch(e){smViewersStatus('تعذر التعديل: '+e.message,true)}
}
async function smViewerPassword(id,name){
  const pw=prompt(`كلمة مرور جديدة لـ ${name} (8 حروف أو أكثر):`);if(pw==null)return;
  if(pw.length<8)return smViewersStatus('كلمة المرور 8 حروف أو أكثر',true);
  try{await smViewersCall({action:'update',user_id:id,password:pw});smViewersStatus(`تم تغيير كلمة مرور ${name} ✓`)}catch(e){smViewersStatus('تعذر التغيير: '+e.message,true)}
}
async function smViewerDelete(id,name){
  if(!confirm(`حذف حساب ${name} نهائياً؟`))return;
  try{await smViewersCall({action:'delete',user_id:id});await smViewersLoad();smViewersStatus(`تم حذف حساب ${name}`)}catch(e){smViewersStatus('تعذر الحذف: '+e.message,true)}
}
