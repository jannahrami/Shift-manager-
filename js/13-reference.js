// ==================== مرجع: حالات العمليات الأمنية وإجراءاتها ====================
// المحتوى في جدول sm_reference (قراءة للأدمن فقط) — مو في الكود لأن الوثيقة ملك الشركة والموقع عام. ثابت للقراءة.
let refData=null,refLoading=false;
{
  const _show=window.showView;
  window.showView=function(id){const r=_show.apply(this,arguments);if(id==='referenceView')refInit();return r};
  const _role=window.applyRoleUI;
  window.applyRoleUI=function(){const r=_role.apply(this,arguments);const b=document.getElementById('refNavBtn');if(b)b.style.display=isAdmin()?'':'none';if(!isAdmin())refData=null;return r};
}
async function refInit(){
  const box=document.getElementById('refList');if(!box)return;
  if(!isAdmin()){box.innerHTML='<div class="empty">هذا القسم للأدمن فقط</div>';return}
  if(refData){refRender();return}if(refLoading)return;refLoading=true;box.innerHTML='<div class="empty">جاري التحميل…</div>';
  try{const res=await supabaseFetch('/rest/v1/sm_reference?id=eq.sos_cases&select=data');if(!res.ok)throw new Error(res.status);const rows=await res.json();refData=rows[0]?.data||null;
    if(!refData){box.innerHTML='<div class="empty">ما فيه بيانات</div>';return}refRender()}
  catch(e){box.innerHTML='<div class="empty">تعذر التحميل — تأكد من الاتصال وحاول مرة ثانية</div>'}
  finally{refLoading=false}
}
function refRender(){
  const box=document.getElementById('refList'),q=(document.getElementById('refSearch')?.value||'').trim().toLowerCase();if(!box||!refData)return;
  const hit=o=>!q||Object.values(o).join(' ').toLowerCase().includes(q);
  const cases=(refData.cases||[]).filter(hit),gen=(refData.general||[]).filter(hit);
  const src=document.getElementById('refSource');if(src)src.textContent=refData.source||'';
  box.innerHTML=(cases.length?cases.map(c=>`<article class="ref-card"><div class="ref-top"><span class="ref-n">${c.n}</span><div><h3>${esc(c.ar)}</h3><small dir="ltr">${esc(c.en)}</small></div></div>
    <div class="ref-act sos"><b>إجراء العمليات الأمنية (SOS)</b><p>${esc(c.sos)}</p></div>
    <div class="ref-act isu"><b>إجراء التحقيقات (ISU)</b><p>${c.isu?esc(c.isu):'—'}</p></div></article>`).join(''):'')+
    (gen.length?`<h3 class="ref-gh">إرشادات عامة</h3>`+gen.map(g=>`<article class="ref-card"><div class="ref-top"><span class="ref-n">${g.n}</span><div><h3>${esc(g.ar)}</h3><small dir="ltr">${esc(g.en)}</small></div></div><p class="ref-text">${esc(g.text)}</p></article>`).join(''):'')||
    '<div class="empty">ما فيه نتائج</div>';
}
