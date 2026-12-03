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
/* لون لكل مجموعة: [اللون، خلفية البطاقة، الحدود]. المجموعات الثانية تاخذ الألوان من القائمة بالترتيب */
const CT_GROUP_COLORS={'الطوارئ':['#c0392b','#fdf1f1','#f3c9c9'],'البوابات والنقاط':['#0b4f5c','#eef6f7','#b9d3d7'],'أخرى':['#5d6b80','#f3f4f6','#d6dbe3']};
const CT_PALETTE=[['#2563c9','#eef4fd','#c4d6f5'],['#7952b8','#f4f0fb','#d8ccef'],['#1c7a4a','#eef8f2','#bfe3cd'],['#b45309','#fdf5ea','#f0d6b3'],['#be185d','#fdf0f5','#f2c6d9'],['#0e7490','#ecf7fa','#b8e0ea'],['#6b5d1e','#f8f6ea','#e2dbb0'],['#4338ca','#f0f0fd','#cdcdf4']];
function ctGroupColor(g){if(CT_GROUP_COLORS[g])return CT_GROUP_COLORS[g];
  // ترتيب ظهور المجموعة في البيانات → لون مختلف لكل وحدة (ثابت ما دام الترتيب نفسه)
  const extra=[...new Set((state.contacts||[]).map(c=>c.group||'أخرى'))].filter(x=>!CT_GROUP_COLORS[x]);
  const i=extra.indexOf(g);return CT_PALETTE[(i<0?0:i)%CT_PALETTE.length]}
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
    const col=ctGroupColor(g);
    return `<div class="ct-group" style="--ctc:${col[0]};--ctbg:${col[1]};--ctln:${col[2]}"><h3>${esc(g)} <span class="chip">${items.length}</span></h3><div class="ct-grid">${items.map(c=>`<div class="ct-card">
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
// يقرأ الملف داخل المتصفح (بدون مكتبات وبدون رفع). كل ورقة = مجموعة باسمها (أو "أخرى" لملف CSV).
// كل أعمدة الأرقام تنحفظ مع نوعها (TEL 8800 / GSM 0500…). الجوال اللي انشال صفره (9 خانات تبدأ بـ 5) يرجع له الصفر.
// الخانات اللي فيها كلمة سر ما تنضاف. الأعمدة تتعرّف من أسمائها وتقدر تغيّرها في المعاينة.
const CT_EMPTY=/^(-+|—+|#+|#VALUE!|#N\/A|#REF!|n\/?a)$/i;
const CT_SECRET=/(pass\s*word|passcode|password|pwd|user\s*name|كلمة\s*(السر|المرور)|الرقم\s*السري)/i;
const CT_NUMCOL=/^(tel|telephone|phone|gsm|mobile|bravo|fax|ext|extension|hotline|console|ssv|الرقم|رقم|الهاتف|هاتف|جوال|الجوال|تحويلة|فاكس)(?![a-z])/i;
const CT_NAMECOL=/(dept|section|agency|security\s*post|post|gate|plant\s*name|الجهة|القسم|الإدارة|البوابة)/i, CT_PERSON=/^(name|الاسم|اسم)$/i;
const CT_LOCCOL=/(position|designated|area|location|desc|short\s*name|المنصب|الموقع|الوصف|المنطقة)/i, CT_NOTECOL=/(remark|note|ملاحظ)/i, CT_GROUPCOL=/(group|category|المجموعة|التصنيف)/i;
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
      return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()};
  }
  return files;
}
function ctColIndex(ref){const m=String(ref).match(/^[A-Z]+/);let n=0;for(const ch of m?m[0]:'A')n=n*26+ch.charCodeAt(0)-64;return n-1}
/* كل الأوراق: [{name, rows:[[...]]}] */
async function ctReadXlsx(buf){
  const f=await ctUnzip(buf),P=new DOMParser(),xml=async name=>f[name]?P.parseFromString(await f[name](),'application/xml'):null;
  const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
  const sheets=[...(wb?.getElementsByTagName('sheet')||[])];if(!sheets.length)throw new Error('ما لقيت ورقة في الملف');
  const ss=await xml('xl/sharedStrings.xml'),strings=ss?[...ss.getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join('')):[];
  const out=[];
  for(const sh of sheets){
    const rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    let target=[...(rels?.getElementsByTagName('Relationship')||[])].find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target');if(!target)continue;
    target=target.replace(/^\/?xl\//,'').replace(/^\//,'');const doc=await xml('xl/'+target);if(!doc)continue;
    const rows=[...doc.getElementsByTagName('row')].map(r=>{const o=[];[...r.getElementsByTagName('c')].forEach(c=>{const t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent??'';
      o[ctColIndex(c.getAttribute('r'))]=t==='s'?strings[Number(v)]??'':t==='inlineStr'?[...c.getElementsByTagName('t')].map(x=>x.textContent).join(''):t==='e'?'':v});return [...o].map(x=>x==null?'':String(x).replace(/\s+/g,' ').trim())});
    out.push({name:sh.getAttribute('name')||'ورقة',rows});
  }
  return out;
}
function ctReadCsv(text){
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];
    if(q){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')q=false;else cell+=ch}
    else if(ch==='"')q=true;else if(ch===','||ch===';'||ch==='\t'){row.push(cell.trim());cell=''}else if(ch==='\n'){row.push(cell.trim());rows.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}
  row.push(cell.trim());rows.push(row);return rows;
}
function openContactImport(){if(!isAdmin())return;const i=document.getElementById('ctImportFile');i.value='';i.click()}
/* يتعرف على أدوار الأعمدة في الورقة */
function ctGuess(headers){
  const used=new Set(),find=re=>{const i=headers.findIndex((h,ix)=>!used.has(ix)&&re.test(h));if(i>=0)used.add(i);return i};
  const nums=headers.map((h,i)=>CT_NUMCOL.test(h)?i:-1).filter(i=>i>=0);nums.forEach(i=>used.add(i));
  let name=find(CT_NAMECOL),person=find(CT_PERSON);if(name<0){name=person;person=-1}
  const loc=find(CT_LOCCOL);
  return {name,location:loc>=0?loc:person,person:loc>=0?person:-1,note:find(CT_NOTECOL),group:find(CT_GROUPCOL),nums};
}
async function ctImportFile(input){
  const file=input.files?.[0];if(!file)return;
  try{
    let sheets;
    if(/\.csv$/i.test(file.name))sheets=[{name:'أخرى',rows:ctReadCsv(await file.text())}];
    else if(/\.xlsx$/i.test(file.name))sheets=await ctReadXlsx(await file.arrayBuffer());
    else{alert('الملف لازم يكون xlsx أو csv. إذا عندك xls قديم: افتحه في Excel واحفظه باسم xlsx');return}
    const single=sheets.length===1; // ورقة وحدة بدون عمود مجموعة → "أخرى"
    sheets=sheets.map(s=>{const rows=s.rows.filter(r=>r.some(c=>c!==''&&!CT_EMPTY.test(c)));const hi=rows.findIndex(r=>r.filter(c=>c!=='').length>=2);
      const headers=rows[hi>=0?hi:0]||[];return {name:single?'أخرى':s.name,headers,data:rows.slice((hi>=0?hi:0)+1),map:ctGuess(headers),on:true}}).filter(s=>s.headers.length&&s.data.length);
    if(!sheets.length){alert('الملف فاضي');return}
    ctImport={file:file.name,sheets,dedupe:'number'};renderContactImport();document.getElementById('contactImportModal').classList.add('show');
  }catch(e){alert('تعذر قراءة الملف: '+(e.message||e))}
}
function ctDigits(s){return String(s||'').replace(/\D/g,'')}
function ctVal(v){v=String(v??'').trim();return !v||CT_EMPTY.test(v)?'':v}
/* خانة أرقام → [{t:'TEL 8800'}] أو نص طويل يروح للملاحظة. يرجّع الصفر للجوال اللي انشال صفره */
function ctNumberCell(label,raw,stats){
  const v=ctVal(raw);if(!v)return {nums:[],note:''};
  if(CT_SECRET.test(v)){stats.secret++;return {nums:[],note:''}}
  const parts=v.split(/\s*[\/\\,،]\s*|\s{2,}|\s+or\s+|\s+-\s+/i).map(x=>x.trim()).filter(Boolean),nums=[],notes=[];
  // 9320-9321-9322 أو 4250652-4254017: كل جزء 4 خانات أو أكثر = أرقام منفصلة (425-0895 يبقى رقم واحد)
  const split=[];parts.forEach(p=>{const seg=p.split('-');if(seg.length>1&&seg.every(x=>/^\d{4,}$/.test(x)))split.push(...seg);else split.push(p)});
  split.forEach(p=>{
    let t=p;if(/^5\d{8}$/.test(t)){t='0'+t;stats.zero++}
    const digits=ctDigits(t);
    if(digits.length>=2&&digits.length/t.replace(/\s/g,'').length>=.5)nums.push(`${label} ${t}`);else notes.push(`${label}: ${p}`);
  });
  return {nums,note:notes.join(' · ')};
}
function ctRows(){
  const stats={secret:0,zero:0},items=[];
  ctImport.sheets.forEach(s=>{if(!s.on)return;const m=s.map;
    s.data.forEach(r=>{
      const cell=i=>i>=0?ctVal(r[i]):'';
      const loc=[cell(m.location),cell(m.person)].filter(Boolean).join(' · '),nums=[],notes=[];
      m.nums.forEach(i=>{const res=ctNumberCell(s.headers[i]||'',r[i],stats);nums.push(...res.nums);if(res.note)notes.push(res.note)});
      const note=[cell(m.note),...notes].filter(Boolean).join(' · ');
      if(note&&CT_SECRET.test(note))stats.secret++;
      items.push({sheet:s.name,group:cell(m.group)||(s.name==='أخرى'?'أخرى':s.name)||'أخرى',name:cell(m.name),location:loc,numbers:nums.join(' / '),note:note&&!CT_SECRET.test(note)?note:''});
    })});
  return {items,stats};
}
function ctPlan(){
  const {items,stats}=ctRows(),byNum=ctImport.dedupe==='number';
  const key=n=>{const d=ctDigits(n);return d.length>=3?d:''};
  const seen=new Set(),seenNamed=new Set(),nm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  (state.contacts||[]).forEach(c=>contactParts(c.numbers).forEach(n=>{const k=key(n);if(k){seen.add(k);seenNamed.add(nm(c.name)+'|'+k)}}));
  const add=[],dup=[],skip=[];
  items.forEach(it=>{
    if(!it.name||!it.numbers){skip.push(it);return}
    const keys=contactParts(it.numbers).map(key).filter(Boolean);
    const isDup=keys.length&&(byNum?keys.some(k=>seen.has(k)):keys.every(k=>seenNamed.has(nm(it.name)+'|'+k)));
    if(isDup){dup.push(it);return}
    keys.forEach(k=>{seen.add(k);seenNamed.add(nm(it.name)+'|'+k)});add.push(it);
  });
  return {add,dup,skip,stats};
}
function renderContactImport(){
  const {sheets,file}=ctImport,plan=ctPlan();
  const opts=(s,sel)=>`<option value="-1">— لا شيء —</option>`+s.headers.map((h,i)=>`<option value="${i}" ${i===sel?'selected':''}>${esc(h||('عمود '+(i+1)))}</option>`).join('');
  const cnt=name=>plan.add.filter(x=>x.sheet===name).length;
  document.getElementById('ctImportMap').innerHTML=`<div class="small-note">الملف: ${esc(file)} · كل ورقة تنضاف كمجموعة باسمها. الأعمدة تعرّفت من أسمائها، غيّرها إذا فيه شي غلط.</div>`+
    sheets.map((s,si)=>`<div class="ct-sheet ${s.on?'':'off'}"><label class="ct-sheet-on"><input type="checkbox" ${s.on?'checked':''} onchange="ctImport.sheets[${si}].on=this.checked;renderContactImport()"> <b>${esc(s.name)}</b> <span class="chip">${s.data.length} صف · ${cnt(s.name)} جديد</span></label>
      <div class="ct-sheet-map">
        <label class="ct-map"><span>الاسم *</span><select onchange="ctImport.sheets[${si}].map.name=Number(this.value);renderContactImport()">${opts(s,s.map.name)}</select></label>
        <label class="ct-map"><span>الوصف / المنصب</span><select onchange="ctImport.sheets[${si}].map.location=Number(this.value);renderContactImport()">${opts(s,s.map.location)}</select></label>
        <label class="ct-map"><span>ملاحظة</span><select onchange="ctImport.sheets[${si}].map.note=Number(this.value);renderContactImport()">${opts(s,s.map.note)}</select></label>
        <div class="ct-map"><span>أعمدة الأرقام *</span><div class="ct-numcols">${s.headers.map((h,i)=>h?`<label><input type="checkbox" ${s.map.nums.includes(i)?'checked':''} onchange="ctToggleNum(${si},${i},this.checked)"> ${esc(h)}</label>`:'').join('')}</div></div>
      </div></div>`).join('')+
    `<label class="ct-map ct-dedupe"><span>المكرر</span><select onchange="ctImport.dedupe=this.value;renderContactImport()"><option value="number" ${ctImport.dedupe==='number'?'selected':''}>تجاهل الصف إذا رقمه موجود</option><option value="named" ${ctImport.dedupe==='named'?'selected':''}>تجاهل الصف إذا الاسم والرقم موجودين (التحويلات المشتركة ما تضيع)</option></select></label>`;
  document.getElementById('ctImportSummary').innerHTML=`<b>${plan.add.length}</b> رقم جديد بينضاف · <b>${plan.dup.length}</b> مكرر بيتجاهل · <b>${plan.skip.length}</b> صف ناقص (بدون اسم أو رقم) بيتجاهل`+
    (plan.stats.zero?`<div>✓ ${plan.stats.zero} رقم جوال رجع له الصفر في البداية</div>`:'')+(plan.stats.secret?`<div style="color:#b45309">🔒 ${plan.stats.secret} خانة فيها كلمة سر أو اسم مستخدم ما بتنضاف</div>`:'');
  document.getElementById('ctImportPreview').innerHTML=plan.add.length?`<table class="ct-prev"><thead><tr><th>المجموعة</th><th>الاسم</th><th>الوصف</th><th>الأرقام</th></tr></thead><tbody>${plan.add.slice(0,15).map(c=>`<tr><td>${esc(c.group)}</td><td>${esc(c.name)}</td><td>${esc(c.location)}</td><td dir="ltr">${esc(c.numbers)}</td></tr>`).join('')}</tbody></table>${plan.add.length>15?`<div class="small-note">… و ${plan.add.length-15} غيرها</div>`:''}`:'<div class="small-note">ما فيه أرقام جديدة للإضافة.</div>';
  document.getElementById('ctImportOk').disabled=!plan.add.length;
}
function ctToggleNum(si,i,on){const m=ctImport.sheets[si].map;m.nums=on?[...new Set([...m.nums,i])].sort((a,b)=>a-b):m.nums.filter(x=>x!==i);renderContactImport()}
function confirmContactImport(){
  if(!isAdmin()||!ctImport)return;const {add}=ctPlan();if(!add.length)return;
  if(!Array.isArray(state.contacts))state.contacts=[];
  add.forEach(({sheet,...c})=>state.contacts.push({id:crypto.randomUUID?crypto.randomUUID():'c'+Date.now()+Math.random(),...c}));
  ctImport=null;closeModal('contactImportModal');save();renderContacts();setCloudStatus('online',`تم استيراد ${add.length} رقم`);
}
