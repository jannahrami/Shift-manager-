// ==================== أرقام تهمك (أرقام الطوارئ والبوابات والمكاتب) ====================
// تنحفظ في state.contacts مع باقي البيانات. الأدمن يضيف ويعدّل ويحذف، وحساب Guest يشوف بس.
const CONTACT_GROUPS=['الطوارئ','البوابات والنقاط','أخرى'];
const CONTACTS_SEED=[
  ['الطوارئ','Aramco EMR · Main','Saudi Aramco Emergency Monitoring Room','013-874-3259'],
  ['الطوارئ','Aramco EMR · Backup','Saudi Aramco Emergency Monitoring Room','013-873-4068'],
  ['الطوارئ','Aramco EMR · Mobile','Saudi Aramco Emergency Monitoring Room','0552384154'],
  ['الطوارئ','Aramco EMR · Email','Saudi Aramco Emergency Monitoring Room','G-notify@aramco.com'],
  ['الطوارئ','Petro Rabigh ECC','Main ECC Number','012-425-0180','Primary: Ahmed Aljabri · Backup: Abdulaziz Alhazmi · Executive: Faisal Bahaidrah (SVP)'],
  ['البوابات والنقاط','Gate 1','Industrial Main Gate','1202 / 1292'],
  ['البوابات والنقاط','Gate 2','Truck Loading Gate','427-9909 / 427-9945'],
  ['البوابات والنقاط','Gate 4','Refinery Main Gate','2493 / 2189'],
  ['البوابات والنقاط','Gate 4C','Refinery Main Gate','425-0895'],
  ['البوابات والنقاط','Gate 5','PH II','7349'],
  ['البوابات والنقاط','Gate 6','Marine Main Gate','4603'],
  ['البوابات والنقاط','Gate 7','Warehouse Main Gate','425-0567'],
  ['البوابات والنقاط','Gate 10','Community Main Gate','3647 / 3645'],
  ['البوابات والنقاط','Gate 11','Community Internal Gate','3140'],
  ['البوابات والنقاط','Gate 12','Community Desalination Main Gate','3642'],
  ['البوابات والنقاط','Gate 14','Community Communication Post','3628'],
  ['البوابات والنقاط','Gate 16','Industrial Main Gate','425-0581'],
  ['البوابات والنقاط','Gate 16 A','Phase II Main Gate','425-0894'],
  ['البوابات والنقاط','Gate 17','RPTP Main Gate','7340'],
  ['البوابات والنقاط','02 office','SSCA(02)','2794'],
  ['البوابات والنقاط','03 office','Community Group Leader','3614'],
  ['البوابات والنقاط','04 office','Phase II','7348'],
  ['البوابات والنقاط','Community Information','Security Post','3625 / 6333'],
  ['البوابات والنقاط','Industrial Information','Security Post','0217 / 8484'],
  ['البوابات والنقاط','Female Inspection','Community Area','5011'],
  ['البوابات والنقاط','Female ID Office','Community Area','3364'],
  ['البوابات والنقاط','K9','K9','3442'],
  ['البوابات والنقاط','FSF checkpoint','Front STN #1','1291'],
  ['البوابات والنقاط','FSF checkpoint','Front STN #16A','425-0893'],
  ['البوابات والنقاط','Aramco Original SCC','West Region — Yanbu City','014-3974500 / 4100']
].map(([group,name,location,numbers,note],i)=>({id:'c'+(i+1),group,name,location,numbers,note:note||''}));
let editingContactId=null;
/* أول مرة يفتح الأدمن الصفحة: تنعبّى بالأرقام من اللوحة */
function ensureContacts(){if(!Array.isArray(state.contacts)&&isAdmin()){state.contacts=CONTACTS_SEED.map(c=>({...c}));save()}}
function contactParts(numbers){return String(numbers||'').split('/').map(x=>x.trim()).filter(Boolean)}
function contactLink(n){
  if(n.includes('@'))return `<a class="ct-num" href="mailto:${esc(n)}">${esc(n)}</a>`;
  const tel=n.replace(/[^\d+]/g,'');
  return `<span class="ct-num-wrap"><a class="ct-num" href="tel:${esc(tel)}" title="اتصال">${esc(n)}</a><button type="button" class="ct-copy" title="نسخ" onclick="copyContactNumber('${esc(n)}')">⧉</button></span>`;
}
function copyContactNumber(n){navigator.clipboard?.writeText(n).then(()=>setCloudStatus('online','تم نسخ '+n)).catch(()=>{})}
function contactNorm(v){return String(v??'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\s-]+/g,'')}
function renderContacts(){
  const box=document.getElementById('contactsList');if(!box)return;
  const add=document.getElementById('contactAddBtn');if(add)add.style.display=isAdmin()?'':'none';
  const q=contactNorm(document.getElementById('contactSearch')?.value||'');
  const list=(state.contacts||[]).filter(c=>!q||[c.name,c.location,c.numbers,c.note].some(v=>contactNorm(v).includes(q)));
  const groups=[...new Set([...CONTACT_GROUPS,...list.map(c=>c.group||'أخرى')])];
  const html=groups.map(g=>{const items=list.filter(c=>(c.group||'أخرى')===g);if(!items.length)return '';
    return `<div class="ct-group"><h3>${esc(g)} <span class="chip">${items.length}</span></h3><div class="ct-grid">${items.map(c=>`<div class="ct-card">
      <div class="ct-main"><b>${esc(c.name)}</b>${c.location?`<small>${esc(c.location)}</small>`:''}</div>
      <div class="ct-nums">${contactParts(c.numbers).map(contactLink).join('')}</div>
      ${c.note?`<div class="ct-note">${esc(c.note)}</div>`:''}
      ${isAdmin()?`<div class="ct-acts"><button type="button" class="secondary" onclick="openContactModal('${esc(c.id)}')">تعديل</button><button type="button" class="danger" onclick="deleteContact('${esc(c.id)}')">حذف</button></div>`:''}
    </div>`).join('')}</div></div>`}).join('');
  box.innerHTML=html||`<div class="empty">${q?'ما فيه رقم يطابق البحث':'لا توجد أرقام بعد'}</div>`;
}
function openContactModal(id=''){
  editingContactId=id||null;const c=id?(state.contacts||[]).find(x=>x.id===id):null;
  document.getElementById('contactModalTitle').textContent=c?'تعديل رقم':'إضافة رقم';
  document.getElementById('contactGroup').innerHTML=[...new Set([...CONTACT_GROUPS,...(state.contacts||[]).map(x=>x.group).filter(Boolean)])].map(g=>`<option ${g===(c?.group||'البوابات والنقاط')?'selected':''}>${esc(g)}</option>`).join('');
  document.getElementById('contactName').value=c?.name||'';
  document.getElementById('contactLocation').value=c?.location||'';
  document.getElementById('contactNumbers').value=c?.numbers||'';
  document.getElementById('contactNote').value=c?.note||'';
  document.getElementById('contactModal').classList.add('show');
}
function saveContact(){
  if(!isAdmin())return;
  const v=id=>document.getElementById(id).value.trim();
  const item={group:v('contactGroup')||'أخرى',name:v('contactName'),location:v('contactLocation'),numbers:v('contactNumbers'),note:v('contactNote')};
  if(!item.name||!item.numbers){alert('اكتب الاسم والرقم');return}
  if(!Array.isArray(state.contacts))state.contacts=[];
  if(editingContactId){const c=state.contacts.find(x=>x.id===editingContactId);if(c)Object.assign(c,item)}
  else state.contacts.push({id:crypto.randomUUID?crypto.randomUUID():'c'+Date.now(),...item});
  closeModal('contactModal');save();renderContacts();
}
function deleteContact(id){
  if(!isAdmin())return;const c=(state.contacts||[]).find(x=>x.id===id);if(!c)return;
  if(!confirm(`حذف ${c.name}؟`))return;
  state.contacts=state.contacts.filter(x=>x.id!==id);save();renderContacts();
}
