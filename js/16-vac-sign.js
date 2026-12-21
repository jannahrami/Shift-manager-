// ==================== توقيع الموافقة على الإجازة السنوية (للأدمن) ====================
// الأشهر من خطة الإجازة المعتمدة → رابط لكل موظف (يوم واحد) → يوقّع من جواله (vac-sign.html)
// → التواقيع تتصدّر في إكسل "Vacation Plan" بنفس شكل الورقة (شهرين جنب بعض).
let vsRows=[],vsBusy=false;
const VS_GROUP='Group-A';
const vsLink=t=>new URL('vac-sign.html',location.href).href.split('?')[0]+'#'+t;
const vsStatusOf=r=>!r?'none':r.status==='sent'&&new Date(r.expires_at)<new Date()?'expired':r.status;
const VS_ST={none:['ما انرسل','b-neutral'],sent:['بانتظار التوقيع','b-yellow'],expired:['انتهى الرابط','b-red'],signed:['وقّع ✓','b-green'],changed:['الشهر تغيّر — يحتاج توقيع','b-red']};
/* لو الشهر المعتمد تغيّر بعد إنشاء الرابط/التوقيع → يحتاج توقيع جديد */
const vsStat=x=>{const r=vsLatest(x.p.employee_id);return r&&r.month!==x.month?'changed':vsStatusOf(r)};
function vsEmp(p){return (state.employees||[]).find(e=>String(e.id)===String(p.employee_id))||(state.employees||[]).find(e=>String(e.empId||'')===String(p.badge||''))}
function vsPlans(){return (lpState.plans||[]).filter(p=>p.status==='approved').map(p=>{const e=vsEmp(p);return {p,e,name:(e?.name||p.name||'').toUpperCase(),badge:String(e?.empId||p.badge||''),month:p.assigned_month}}).sort((a,b)=>a.month-b.month||a.badge.localeCompare(b.badge))}
/* آخر رابط (غير ملغي) لكل موظف */
function vsLatest(id){return vsRows.filter(r=>r.employee_id===String(id)&&r.status!=='cancelled').sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0]}
/* Swap: اثنين تبادلوا الأشهر بينهم (الشهر الأصلي = شهر أول رابط انرسل) */
function vsSwaps(list){
  const orig=new Map();[...vsRows].sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at))).forEach(r=>{if(!orig.has(r.employee_id))orig.set(r.employee_id,r.month)});
  const moved=list.map(x=>({id:String(x.p.employee_id),from:orig.get(String(x.p.employee_id)),to:x.month})).filter(m=>m.from&&m.from!==m.to),out=new Set();
  moved.forEach(a=>{if(moved.some(b=>b.id!==a.id&&b.from===a.to&&b.to===a.from))out.add(a.id)});
  return out;
}
async function vsLoad(){
  const year=lpState.year||Number(lpEl('lpYear').value);
  const res=await supabaseFetch(`/rest/v1/sm_vac_sign?year=eq.${year}&select=token,year,employee_id,employee_name,badge,month,created_at,expires_at,status,signed_at&order=created_at.desc`);
  if(!res.ok)throw new Error(res.status);vsRows=await res.json();
}
async function vsOpen(){
  if(!isAdmin())return;if(!lpState.loaded){alert('حمّل خطة الإجازة أول');return}
  xtModal('<div class="empty">جاري التحميل…</div>',true);
  try{await vsLoad()}catch(e){xtModal('<div class="empty">تعذر التحميل — حاول مرة ثانية</div><div class="xt-modal-acts"><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div>',true);return}
  vsRender();
}
function vsRender(){
  const list=vsPlans(),sw=vsSwaps(list),cnt={none:0,sent:0,expired:0,signed:0,changed:0};
  list.forEach(x=>cnt[vsStat(x)]++);
  let html=`<h3>توقيع الموافقة على الإجازة — ${lpState.year}</h3>
    <p class="small-note">الأشهر من خطة الإجازة المعتمدة · الرابط صالح يوم واحد · يتقفل بعد التوقيع</p>
    <div class="vs-sum"><span class="badge b-green">وقّع ${cnt.signed}</span><span class="badge b-yellow">بانتظار ${cnt.sent}</span><span class="badge b-red">انتهى ${cnt.expired}</span><span class="badge b-neutral">ما انرسل ${cnt.none}</span>${cnt.changed?`<span class="badge b-red">تغيّر شهرهم ${cnt.changed}</span>`:''}</div>
    <div class="xt-modal-acts"><button class="primary" onclick="vsCreateAll()">روابط للي ما عندهم / تغيّر شهرهم</button><button class="secondary" onclick="vsExport()">تصدير Excel</button><button class="ghost" onclick="xtCloseModal()">إغلاق</button></div><div id="vsMsg" class="small-note"></div>`;
  for(let m=1;m<=12;m++){const ms=list.filter(x=>x.month===m);if(!ms.length)continue;
    html+=`<div class="vs-month">${LP_MONTHS_EN[m-1]} 1, ${lpState.year}</div>`+ms.map(x=>{const r=vsLatest(x.p.employee_id),s=vsStat(x),[lab,cls]=VS_ST[s],id=esc(String(x.p.employee_id));
      return `<div class="vs-row"><div><b>${esc(x.name)}${sw.has(String(x.p.employee_id))?' <span class="vs-swap">Swap</span>':''}</b><small>${esc(x.badge)}</small></div><span class="badge ${cls}">${lab}${s==='changed'?` <small>(كان ${LP_MONTHS_AR[r.month-1]})</small>`:''}</span><div class="vs-acts">${
        s==='sent'?`<button class="secondary" onclick="vsShare('${r.token}')">إرسال</button>`:
        s==='signed'?`<button class="ghost" onclick="vsCreate('${id}',true)">إعادة التوقيع</button>`:`<button class="secondary" onclick="vsCreate('${id}')">${s==='none'?'إنشاء وإرسال':'رابط جديد'}</button>`}</div></div>`}).join('')}
  if(!list.length)html+='<div class="empty">ما فيه أشهر معتمدة لهذه السنة</div>';
  xtModal(html,true);
}
async function vsInsert(items){
  const year=lpState.year;
  const body=items.map(x=>({year,employee_id:String(x.p.employee_id),employee_name:x.name,badge:x.badge,month:x.month,expires_at:new Date(Date.now()+24*3600e3).toISOString()}));
  const res=await supabaseFetch('/rest/v1/sm_vac_sign',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(body)});
  if(!res.ok)throw new Error(await res.text());const rows=await res.json();vsRows.unshift(...rows);return rows;
}
async function vsCreate(empId,resign){
  const x=vsPlans().find(v=>String(v.p.employee_id)===empId);if(!x)return;
  const old=vsLatest(empId);
  if(resign&&!confirm(`إلغاء توقيع ${x.name} وإرسال رابط جديد؟\nخانة توقيعه في الإكسل تبقى فاضية لين يوقّع من جديد.`))return;
  try{
    if(old&&(old.status==='sent'||old.status==='signed')){await supabaseFetch(`/rest/v1/sm_vac_sign?token=eq.${old.token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({status:'cancelled'})});old.status='cancelled'}
    const [row]=await vsInsert([x]);vsShare(row.token);
  }catch(e){alert('تعذر إنشاء الرابط: '+e.message)}
}
async function vsCreateAll(){
  const todo=vsPlans().filter(x=>['none','changed'].includes(vsStat(x)));
  if(!todo.length){alert('كل الموظفين عندهم روابط على شهرهم الحالي. للي انتهى رابطه اضغط «رابط جديد» جنب اسمه.');return}
  const ch=todo.filter(x=>vsStat(x)==='changed');
  if(!confirm(`إنشاء ${todo.length} رابط؟ (كل رابط صالح يوم واحد من الحين)${ch.length?`\n${ch.length} منهم تغيّر شهرهم — توقيعهم القديم ينلغى.`:''}`))return;
  try{for(const x of ch){const o=vsLatest(x.p.employee_id);await supabaseFetch(`/rest/v1/sm_vac_sign?token=eq.${o.token}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({status:'cancelled'})});o.status='cancelled'}
    await vsInsert(todo);vsRender();document.getElementById('vsMsg').textContent=`تم إنشاء ${todo.length} رابط ✓ اضغط «إرسال» جنب كل اسم.`}
  catch(e){alert('تعذر إنشاء الروابط: '+e.message)}
}
function vsShare(token){
  const r=vsRows.find(x=>x.token===token);if(!r)return;
  const e=(state.employees||[]).find(x=>String(x.id)===r.employee_id),link=vsLink(token),wa=xtWaNumber(e?.phone);
  const msg=`السلام عليكم، هذا رابط الموافقة على إجازتك السنوية (${LP_MONTHS_AR[r.month-1]} ${r.year}). افتحه ووقّع من جوالك — الرابط صالح لمدة يوم واحد:\n${link}`;
  xtModal(`<h3>رابط التوقيع — ${esc(r.employee_name)}</h3><p class="small-note">شهر الإجازة: ${LP_MONTHS_AR[r.month-1]} · صالح لين ${new Date(r.expires_at).toLocaleString('ar-SA',{weekday:'long',hour:'2-digit',minute:'2-digit'})}</p>
    <input class="xt-linkbox" readonly value="${esc(link)}" onclick="this.select()">
    <div class="xt-modal-acts"><a class="primary xt-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">واتساب${wa?'':' (اختر الرقم)'}</a><button class="secondary" onclick="navigator.clipboard?.writeText('${link}').then(()=>this.textContent='تم النسخ ✓')">نسخ الرابط</button><button class="ghost" onclick="vsRender()">رجوع للقائمة</button></div>`);
}
/* ===== تصدير إكسل بنفس شكل الورقة ===== */
const VS_XSTYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font><font><b/><u/><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" shrinkToFit="1"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
function vsPngSize(b64){const s=atob(b64.slice(0,64));const n=i=>((s.charCodeAt(i)<<24)|(s.charCodeAt(i+1)<<16)|(s.charCodeAt(i+2)<<8)|s.charCodeAt(i+3))>>>0;return {w:n(16),h:n(20)}}
async function vsExport(){
  const year=lpState.year;let sigs=[];
  try{if(!vsRows.length||vsRows[0].year!==year)await vsLoad();const res=await supabaseFetch(`/rest/v1/sm_vac_sign?year=eq.${year}&status=eq.signed&select=employee_id,month,sig,signed_at&order=signed_at.desc`);if(!res.ok)throw 0;sigs=await res.json()}catch(e){alert('تعذر تحميل التواقيع');return}
  await insLoadLogo();
  const list=vsPlans(),monthOf=new Map(list.map(x=>[String(x.p.employee_id),x.month])),sigOf=new Map(),sw=vsSwaps(list);
  /* التوقيع ينحسب بس إذا كان على نفس الشهر المعتمد الحالي */
  sigs.forEach(s=>{if(s.sig&&!sigOf.has(s.employee_id)&&monthOf.get(s.employee_id)===s.month)sigOf.set(s.employee_id,s.sig)});
  const C=(ref,v,s)=>`<c r="${ref}" s="${s}"${v===''?'':` t="inlineStr"><is><t xml:space="preserve">${lpxXml(v)}</t></is></c>`}${v===''?'/>':''}`;
  const R=(n,h,cells)=>`<row r="${n}" ht="${h}" customHeight="1">${cells.join('')}</row>`;
  const rows=[],merges=[],pics=[];let n=1;
  [`Rabigh Refining & Petrochemical Company`,'Security Department',`${year} Vacation Plan`,VS_GROUP].forEach(t=>{rows.push(R(n,18,[C('A'+n,t,1)]));merges.push(`A${n}:I${n}`);n++});
  n++;
  const SIDE=[['A','B','C','D',0],['F','G','H','I',5]];
  for(let k=1;k<=6;k++){
    const pair=[k,k+6].map(m=>list.filter(x=>x.month===m)),cnt=Math.max(4,...pair.map(p=>p.length));
    rows.push(R(n,18,SIDE.flatMap(([a,,,d],i)=>[C(a+n,`${LP_MONTHS_EN[k+6*i-1]} 1, ${year}`,2)])));SIDE.forEach(([a,,,d])=>merges.push(`${a}${n}:${d}${n}`));n++;
    rows.push(R(n,18,SIDE.flatMap(([a,b,c,d])=>['No.','Badge #','Name','Signature'].map((h,j)=>C([a,b,c,d][j]+n,h,3)))));n++;
    for(let i=0;i<cnt;i++){
      rows.push(R(n,30,SIDE.flatMap(([a,b,c,d,col],s)=>{const x=pair[s][i];
        if(x){const sig=sigOf.get(String(x.p.employee_id));if(sig)pics.push({col:col+3,row:n-1,sig})}
        return [C(a+n,String(i+1),3),C(b+n,x?x.badge:'',3),C(c+n,x?x.name+(sw.has(String(x.p.employee_id))?' (Swap)':''):'',4),C(d+n,'',3)]})));n++}
  }
  const E=9525,CW=[5,10,38,24,2,5,10,38,24],colPx=w=>Math.round(w*7+5);
  const imgs=[];if(insLogo)imgs.push({bin:Uint8Array.from(atob(insLogo.split(',')[1]),c=>c.charCodeAt(0)),col:7,row:0,dx:60,dy:4,w:170,h:Math.round(170*85/245)});
  pics.forEach(p=>{const b64=p.sig.split(',')[1],sz=vsPngSize(b64),maxW=colPx(CW[p.col])-10,maxH=36;let w=maxW,h=Math.round(w*sz.h/sz.w);if(h>maxH){h=maxH;w=Math.round(h*sz.w/sz.h)}
    imgs.push({bin:Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),col:p.col,row:p.row,dx:Math.round((colPx(CW[p.col])-w)/2),dy:Math.round((40-h)/2),w,h})});
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${CW.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData><mergeCells count="${merges.length}">${merges.map(x=>`<mergeCell ref="${x}"/>`).join('')}</mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup orientation="portrait" paperSize="9" fitToWidth="1" fitToHeight="1"/>${imgs.length?'<drawing r:id="rId1"/>':''}</worksheet>`;
  const files=[
    {name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${imgs.length?'<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>':''}</Types>`},
    {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="Vacation Plan ${year}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml',data:VS_XSTYLES},
    {name:'xl/worksheets/sheet1.xml',data:sheet}
  ];
  if(imgs.length){
    files.push({name:'xl/worksheets/_rels/sheet1.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`},
      {name:'xl/drawings/_rels/drawing1.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${imgs.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${i+1}.png"/>`).join('')}</Relationships>`},
      {name:'xl/drawings/drawing1.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${imgs.map((g,i)=>`<xdr:oneCellAnchor><xdr:from><xdr:col>${g.col}</xdr:col><xdr:colOff>${g.dx*E}</xdr:colOff><xdr:row>${g.row}</xdr:row><xdr:rowOff>${g.dy*E}</xdr:rowOff></xdr:from><xdr:ext cx="${g.w*E}" cy="${g.h*E}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i+2}" name="Pic${i+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${i+1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${g.w*E}" cy="${g.h*E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`).join('')}</xdr:wsDr>`},
      ...imgs.map((g,i)=>({name:`xl/media/image${i+1}.png`,data:g.bin})));
  }
  lpxDownload(lpxZip(files),`${year} Vacation Plan ${VS_GROUP}.xlsx`);
  const m=document.getElementById('vsMsg');if(m)m.textContent=`تم التصدير ✓ (${sigOf.size} توقيع من ${list.length})`;
}
