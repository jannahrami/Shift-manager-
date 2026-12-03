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
  const imp=document.getElementById('contactImportBtn');if(imp)imp.style.display=isAdmin()?'':'none';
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

// ==================== استيراد أرقام من Excel (أو CSV) ====================
// يقرأ الملف داخل المتصفح (بدون مكتبات وبدون رفع). الأعمدة تتعرّف من أسمائها، وتقدر تغيّرها في المعاينة.
// الرقم المكرر (موجود من قبل أو مكرر في الملف) يتجاهل. بدون عمود مجموعة → "أخرى".
const CT_FIELDS=[['name','الاسم *',/^(name|الاسم|اسم|gate|post|gate\s*\/\s*post|البوابة|الجهة|المكان)$/i],['numbers','الرقم *',/(phone|tel|telephone|number|mobile|ext|الرقم|رقم|هاتف|الهاتف|جوال|تحويلة)/i],['location','الموقع / الوصف',/(location|desc|الموقع|الوصف|المنطقة)/i],['note','ملاحظة',/(note|remark|ملاحظ)/i],['group','المجموعة',/(group|category|المجموعة|التصنيف|القسم)/i]];
let ctImport=null;
async function ctUnzip(buf){
  const dv=new DataView(buf),u8=new Uint8Array(buf);let eocd=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-66000);i--)if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}
  if(eocd<0)throw new Error('الملف مو Excel (xlsx)');
  const n=dv.getUint16(eocd+10,true);let p=dv.getUint32(eocd+16,true);const files={};const dec=new TextDecoder();
  for(let k=0;k<n;k++){
    const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    const name=dec.decode(u8.subarray(p+46,p+46+nl));p+=46+nl+el+cl;
    files[name]=async()=>{const ln=dv.getUint16(off+26,true),le=dv.getUint16(off+28,true),data=u8.subarray(off+30+ln+le,off+30+ln+le+csize);
      if(method===0)return dec.decode(data);
      if(method!==8)throw new Error('ضغط غير مدعوم في الملف');
      const ds=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(ds).text()};
  }
  return files;
}
function ctColIndex(ref){const m=String(ref).match(/^[A-Z]+/);let n=0;for(const ch of m?m[0]:'A')n=n*26+ch.charCodeAt(0)-64;return n-1}
async function ctReadXlsx(buf){
  const f=await ctUnzip(buf),P=new DOMParser(),xml=async name=>f[name]?P.parseFromString(await f[name](),'application/xml'):null;
  const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
  const first=wb?.getElementsByTagName('sheet')[0];if(!first)throw new Error('ما لقيت ورقة في الملف');
  const rid=first.getAttribute('r:id')||first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  let target=[...(rels?.getElementsByTagName('Relationship')||[])].find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target')||'worksheets/sheet1.xml';
  target=target.replace(/^\/?xl\//,'').replace(/^\//,'');
  const ss=await xml('xl/sharedStrings.xml'),strings=ss?[...ss.getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join('')):[];
  const sh=await xml('xl/'+target);if(!sh)throw new Error('ما قدرت أقرأ الورقة');
  return [...sh.getElementsByTagName('row')].map(r=>{const out=[];[...r.getElementsByTagName('c')].forEach(c=>{const t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent??'';
    out[ctColIndex(c.getAttribute('r'))]=t==='s'?strings[Number(v)]??'':t==='inlineStr'?[...c.getElementsByTagName('t')].map(x=>x.textContent).join(''):v});return [...out].map(x=>x==null?'':String(x).trim())});
}
function ctReadCsv(text){
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];
    if(q){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')q=false;else cell+=ch}
    else if(ch==='"')q=true;else if(ch===','||ch===';'||ch==='\t'){row.push(cell.trim());cell=''}else if(ch==='\n'){row.push(cell.trim());rows.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}
  row.push(cell.trim());rows.push(row);return rows;
}
function openContactImport(){if(!isAdmin())return;const i=document.getElementById('ctImportFile');i.value='';i.click()}
async function ctImportFile(input){
  const file=input.files?.[0];if(!file)return;
  try{
    let rows;
    if(/\.csv$/i.test(file.name))rows=ctReadCsv(await file.text());
    else if(/\.xlsx$/i.test(file.name))rows=await ctReadXlsx(await file.arrayBuffer());
    else{alert('الملف لازم يكون xlsx أو csv. إذا عندك xls قديم: افتحه في Excel واحفظه باسم xlsx');return}
    rows=rows.filter(r=>r.some(c=>c!==''));if(rows.length<2){alert('الملف فاضي أو فيه صف واحد بس');return}
    const hi=rows.findIndex(r=>r.filter(c=>c!=='').length>=2),headers=rows[hi>=0?hi:0],data=rows.slice((hi>=0?hi:0)+1);
    const map={};CT_FIELDS.forEach(([k,,re])=>{const i=headers.findIndex((h,ix)=>re.test(h)&&!Object.values(map).includes(ix));map[k]=i});
    ctImport={headers,data,map,file:file.name};renderContactImport();document.getElementById('contactImportModal').classList.add('show');
  }catch(e){alert('تعذر قراءة الملف: '+(e.message||e))}
}
function ctDigits(s){return String(s||'').replace(/\D/g,'')}
function ctPlan(){
  const {data,map}=ctImport,get=(r,k)=>map[k]>=0?String(r[map[k]]??'').trim():'';
  const seen=new Set();(state.contacts||[]).forEach(c=>contactParts(c.numbers).forEach(n=>{const d=ctDigits(n);seen.add(d||n.toLowerCase())}));
  const add=[],dup=[],skip=[];
  data.forEach(r=>{const item={group:get(r,'group')||'أخرى',name:get(r,'name'),location:get(r,'location'),numbers:get(r,'numbers').replace(/\s*[,،]\s*/g,' / '),note:get(r,'note')};
    if(!item.name||!item.numbers){skip.push(item);return}
    const keys=contactParts(item.numbers).map(n=>ctDigits(n)||n.toLowerCase());
    if(keys.some(k=>seen.has(k))){dup.push(item);return}
    keys.forEach(k=>seen.add(k));add.push(item)});
  return {add,dup,skip};
}
function renderContactImport(){
  const {headers,map,file}=ctImport,plan=ctPlan();
  const opts=sel=>`<option value="-1">— لا شيء —</option>`+headers.map((h,i)=>`<option value="${i}" ${i===sel?'selected':''}>${esc(h||('عمود '+(i+1)))}</option>`).join('');
  document.getElementById('ctImportMap').innerHTML=`<div class="small-note">الملف: ${esc(file)} · الأعمدة تعرّفت من أسمائها، غيّرها إذا فيه شي غلط.</div>`+CT_FIELDS.map(([k,l])=>`<label class="ct-map"><span>${l}</span><select onchange="ctImport.map['${k}']=Number(this.value);renderContactImport()">${opts(map[k])}</select></label>`).join('');
  const short=plan.add.filter(c=>contactParts(c.numbers).some(n=>/^5\d{8}$/.test(ctDigits(n)))).length;
  document.getElementById('ctImportSummary').innerHTML=`<b>${plan.add.length}</b> رقم جديد بينضاف · <b>${plan.dup.length}</b> مكرر بيتجاهل · <b>${plan.skip.length}</b> صف ناقص (بدون اسم أو رقم) بيتجاهل`+(short?`<div style="color:#b45309;margin-top:4px">⚠ ${short} رقم جوال يبدأ بـ 5 بدون صفر (Excel يشيل الصفر لما الخلية رقم). تقدر تعدّلها بعد الاستيراد.</div>`:'');
  document.getElementById('ctImportPreview').innerHTML=plan.add.length?`<table class="ct-prev"><thead><tr><th>المجموعة</th><th>الاسم</th><th>الموقع</th><th>الرقم</th></tr></thead><tbody>${plan.add.slice(0,12).map(c=>`<tr><td>${esc(c.group)}</td><td>${esc(c.name)}</td><td>${esc(c.location)}</td><td dir="ltr">${esc(c.numbers)}</td></tr>`).join('')}</tbody></table>${plan.add.length>12?`<div class="small-note">… و ${plan.add.length-12} غيرها</div>`:''}`:'<div class="small-note">ما فيه أرقام جديدة للإضافة.</div>';
  document.getElementById('ctImportOk').disabled=!plan.add.length;
}
function confirmContactImport(){
  if(!isAdmin()||!ctImport)return;const {add}=ctPlan();if(!add.length)return;
  if(!Array.isArray(state.contacts))state.contacts=[];
  add.forEach(c=>state.contacts.push({id:crypto.randomUUID?crypto.randomUUID():'c'+Date.now()+Math.random(),...c}));
  ctImport=null;closeModal('contactImportModal');save();renderContacts();setCloudStatus('online',`تم استيراد ${add.length} رقم`);
}
