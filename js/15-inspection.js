// ==================== Inspection: Vehicle + Gate (أسبوعي) ====================
// state.inspections.vehicle = [{id,date,shift,inspectedBy,rows:{code:{pr,pid,items,obs}},savedAt}]
// state.inspections.gate    = [{id,date,group,inspectedBy,rows:{no:{lid,items,obs}},savedAt}]
// الملاحظات نقاط: items=[{t,st}] و st = fixed (تم الإصلاح) / open (مازالت قائمة) / new (جديدة).
// التشيك الجديد ياخذ من آخر تشيك كل نقطة مو "تم الإصلاح" وتصير "مازالت قائمة". obs = نص النقاط المفتوحة (للتوافق).
// الإكسل: "تم الإصلاح" ما تطلع، "جديدة" بالأخضر، وإذا ما فيه نقاط مفتوحة: Good Condition.
// التاريخ الافتراضي: الجمعة اللي Group A فيها صباح (آخر وحدة ما لها تشيك، وإلا اللي بعدها).
const INS_PATROLS=[
  ['Sec. Shift Chief.','01','leadership|Shift Chief (01)'],
  ['Sec. Shift Leader.','02','leadership|Assistant Shift Chief (02)'],
  ['Community Group Leader','03','leadership|Community Supervisor (03)'],
  ['North Community Patrol','05','patrol|Patrol# (05)'],
  ['Plustech / Royal Port Patrol','06','patrol|Patrol# (06)'],
  ['South Community Patrol','07','patrol|Patrol# (07)'],
  ['Community Beach area','08','patrol|Patrol# (08)'],
  ['Marine Area','09','patrol|Patrol# (09)'],
  ['Inside Ref. Area / Phase II','010','patrol|Patrol# (010)'],
  ['Inside Refinery Area (East)','011','patrol|Patrol# (011)'],
  ['Inside Refinery Area (West)','012','patrol|Patrol# (012)'],
  ['Industrial Admin area','013','patrol|Patrol# (013)']
];
/* PR# الافتراضي لكل دورية (من نموذج 12-12-2026) — قابل للتغيير، وآخر تفتيش محفوظ يغلب عليه */
const INS_PR_DEFAULT={'01':'PRC-0338','02':'PRC-0335','03':'PRC-0334','05':'PRC-0337','06':'PRC-0270','07':'PRC-0332','08':'PRC-0313','09':'PRC-0314','010':'PRC-0312','011':'PRC-0333','012':'PRC-0315','013':'PRC-0336'};
const INS_OBS=['Dash Cam charger N/M','Dash Cam N/M','Replacment'];
const INS_ST=[['open','مازالت قائمة'],['new','جديدة'],['fixed','تم الإصلاح']];
let insTab='vehicle',insCur=null,igCur=null,insLogo='';
{
  const _show=window.showView;
  window.showView=function(id){const r=_show.apply(this,arguments);if(id==='inspectionView')insInit();return r};
  const _role=window.applyRoleUI;
  window.applyRoleUI=function(){const r=_role.apply(this,arguments);const b=document.getElementById('insNavBtn');if(b)b.style.display=isAdmin()?'':'none';return r};
}
const insList=()=>{state.inspections=state.inspections||{};state.inspections.vehicle=state.inspections.vehicle||[];return state.inspections.vehicle};
const igList=()=>{state.inspections=state.inspections||{};state.inspections.gate=state.inspections.gate||[];return state.inspections.gate};
const insGood=o=>!o||/^good condition$/i.test(String(o).trim());
/* يقسم النص القديم لنقاط عند " - " (مو داخل الأقواس) */
function insSplit(obs){
  const s=String(obs||'').trim();if(insGood(s))return [];
  const out=[];let depth=0,cur='';
  for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='(')depth++;if(ch===')')depth=Math.max(0,depth-1);
    if(!depth&&s.startsWith(' - ',i)){out.push(cur);cur='';i+=2;continue}cur+=ch}
  out.push(cur);return out.map(t=>t.trim()).filter(Boolean);
}
const insItems=r=>Array.isArray(r?.items)?r.items:insSplit(r?.obs).map(t=>({t,st:'open'}));
const insOpenItems=r=>insItems(r).filter(x=>x.st!=='fixed'&&String(x.t||'').trim());
const insObsText=r=>insOpenItems(r).map(x=>x.t.trim()).join(' - ')||'Good Condition';
const insCarry=r=>insOpenItems(r).map(x=>({t:x.t.trim(),st:'open'}));
const insLast=list=>[...list].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
/* الجمعة اللي Group A فيها صباح */
function insDefaultDate(list){
  const isDay=d=>new Date(d+'T12:00:00').getDay()===5&&groupShiftForDate(d).code==='M';
  const today=todayISO(),last=insLast(list)?.date||'';let d=today;
  for(let i=0;i<35;i++){if(isDay(d))break;d=addDaysISO(d,-1)}
  if(!isDay(d)||(last&&last>=d)){d=addDaysISO(today,1);for(let i=0;i<35&&!isDay(d);i++)d=addDaysISO(d,1)}
  return isDay(d)?d:today;
}
function insRosterPick(key,date,preferLeader){
  const periods=state.monthlySchedulePeriods||{},month=Object.keys(periods).find(m=>periods[m].start<=date&&periods[m].end>=date);
  const ids=(month&&state.monthlySchedules?.[month]?.[key])||[];
  const onLeave=id=>(state.leaves||[]).some(l=>l.employeeId===id&&l.start<=date&&l.end>=date);
  const emp=id=>state.employees.find(x=>x.id===id),avail=ids.filter(x=>!onLeave(x));
  const id=(preferLeader&&avail.find(x=>emp(x)?.dutyRole==='leader'))||avail[0]||ids[0],e=emp(id);return e?String(e.empId||''):'';
}
/* Patrol Man ID: أول موظف مو في إجازة. Gate Leader ID: الليدر المو في إجازة، وإلا أول موظف */
const insRosterId=(key,date)=>insRosterPick(key,date,false);
const igRosterId=(key,date)=>insRosterPick(key,date,true);
function insNew(){
  const last=insLast(insList()),date=insDefaultDate(insList()),rows={};
  INS_PATROLS.forEach(([,code,key])=>{rows[code]={pr:last?.rows?.[code]?.pr||INS_PR_DEFAULT[code]||'',pid:insRosterId(key,date),items:insCarry(last?.rows?.[code])}});
  return {id:'',date,shift:last?.shift||'A',inspectedBy:last?.inspectedBy||'',rows};
}
function igNew(){
  const last=insLast(igList()),date=insDefaultDate(igList()),rows={};
  IG_GATES.forEach(([no,,key])=>{rows[no]={lid:igRosterId(key,date),items:insCarry(last?.rows?.[no])}});
  return {id:'',date,group:last?.group||'A',inspectedBy:last?.inspectedBy||insCur?.inspectedBy||'',rows};
}
const insNorm=x=>{const c=JSON.parse(JSON.stringify(x));Object.values(c.rows||{}).forEach(r=>{r.items=insItems(r).map(i=>({t:i.t,st:i.st||'open'}))});return c};
function insInit(){if(!insCur)insCur=insNew();if(!igCur)igCur=igNew();insRender()}
function insSetTab(t){insTab=t;insRender()}
const insCurOf=k=>k==='g'?igCur:insCur;
/* ===== نقاط الملاحظات ===== */
function insItemsHtml(k,key,r){
  const items=r.items||[],dl=k==='v'?' list="insObsList"':'';
  return `<div class="ins-items" dir="ltr">${items.length?items.map((x,i)=>`<div class="ins-item st-${x.st}"><input value="${esc(x.t||'')}"${dl} placeholder="الملاحظة" oninput="insItemSet('${k}','${key}',${i},'t',this.value)" aria-label="Observation">
    <select onchange="insItemSet('${k}','${key}',${i},'st',this.value,this)" aria-label="الحالة">${INS_ST.map(([v,l])=>`<option value="${v}" ${x.st===v?'selected':''}>${l}</option>`).join('')}</select>
    <button type="button" class="ghost ins-x" title="حذف النقطة" onclick="insItemDel('${k}','${key}',${i})">✕</button></div>`).join(''):'<div class="ins-good">Good Condition</div>'}
    <button type="button" dir="rtl" class="ghost ins-add" onclick="insItemAdd('${k}','${key}')">+ نقطة جديدة</button></div>`;
}
function insItemSet(k,key,i,f,v,el){const it=insCurOf(k).rows[key].items[i];if(!it)return;it[f]=v;if(f==='st'&&el)el.closest('.ins-item').className='ins-item st-'+v}
function insItemAdd(k,key){const r=insCurOf(k).rows[key];r.items=r.items||[];r.items.push({t:'',st:'new'});insRender();const ins=document.querySelectorAll(`[data-key="${key}"] .ins-item input`);ins[ins.length-1]?.focus()}
function insItemDel(k,key,i){const r=insCurOf(k).rows[key];r.items.splice(i,1);insRender()}
function insMeta(k,c){const v=k==='v',o=v?'insCur':'igCur',f=v?'shift':'group';
  return `<div class="ins-meta"><label>Date<input type="date" value="${esc(c.date)}" onchange="${o}.date=this.value;insRefreshIds('${k}')"></label>
    <label>${v?'Shift':'Group'}<select onchange="${o}.${f}=this.value">${['A','B','C','D'].map(s=>`<option ${c[f]===s?'selected':''}>${s}</option>`).join('')}</select></label>
    <label class="ins-by">Inspected by<input value="${esc(c.inspectedBy)}" list="insByList" placeholder="الاسم" oninput="${o}.inspectedBy=this.value"></label>
    <datalist id="insByList">${state.employees.map(e=>`<option value="${esc(e.name||'')}">`).join('')}</datalist><datalist id="insObsList">${INS_OBS.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>
    <div class="ins-hint">التاريخ الافتراضي: الجمعة اللي Group A فيها صباح. النقاط اللي عليها "تم الإصلاح" ما تطلع في الإكسل ولا في التشيك الجاي، و"جديدة" تطلع بالأخضر.</div>`}
function insActs(k,c){const v=k==='v';return `<div class="ins-acts"><button class="primary" onclick="insSaveK('${k}')">${c.id?'حفظ التعديل':'حفظ'}</button><button class="secondary" onclick="${v?'insExport':'igExport'}()">تصدير Excel</button>${c.id?`<button class="ghost" onclick="${v?'insCur=insNew()':'igCur=igNew()'};insRender()">+ تفتيش جديد</button>`:''}</div>
    <h3 class="ins-hh">التفتيشات السابقة</h3><div class="ins-hist">${insHistory(k)}</div>`}
function insRender(){
  const box=document.getElementById('insBody');if(!box)return;
  document.querySelectorAll('#insTabs button').forEach(b=>b.classList.toggle('active',b.dataset.t===insTab));
  if(insTab==='gate'){const c=igCur;
    box.innerHTML=insMeta('g',c)+`<div class="ig-list" dir="ltr">${IG_GATES.map(([no,name])=>{const r=c.rows[no]=c.rows[no]||{items:[]};return `<div class="ig-row ${insOpenItems(r).length?'has-open':''}" data-key="${no}"><div class="ig-top"><span class="ins-no">${no}</span><span class="ins-name">${esc(name)}</span>
      <input class="ins-in ig-lid" value="${esc(r.lid||'')}" inputmode="numeric" placeholder="Gate Leader ID" oninput="igCur.rows['${no}'].lid=this.value.trim()" aria-label="Gate Leader ID"></div>${insItemsHtml('g',no,r)}</div>`}).join('')}</div>`+insActs('g',c);return}
  const c=insCur;
  box.innerHTML=insMeta('v',c)+`<div class="ig-list" dir="ltr">${INS_PATROLS.map(([name,code],i)=>{const r=c.rows[code]=c.rows[code]||{items:[]};return `<div class="ig-row ${insOpenItems(r).length?'has-open':''}" data-key="${code}"><div class="ig-top iv-top"><span class="ins-no">${i+1}</span><span class="ins-name">${esc(name)} <small class="ins-code">(${code})</small></span>
      <input class="ins-in" value="${esc(r.pr||'')}" placeholder="PR # (PRC-)" oninput="insCur.rows['${code}'].pr=this.value.trim()" aria-label="PR #">
      <input class="ins-in" value="${esc(r.pid||'')}" inputmode="numeric" placeholder="Patrol Man ID" oninput="insCur.rows['${code}'].pid=this.value.trim()" aria-label="Patrol Man ID"></div>${insItemsHtml('v',code,r)}</div>`}).join('')}</div>`+insActs('v',c);
}
function insHistory(k){
  const v=k==='v',l=[...(v?insList():igList())].sort((a,b)=>String(b.date).localeCompare(String(a.date))),cur=v?insCur:igCur;
  if(!l.length)return '<div class="empty">ما فيه تفتيشات محفوظة</div>';
  return l.map(x=>{const n=Object.values(x.rows||{}).reduce((s,r)=>s+insOpenItems(r).length,0);return `<div class="ins-h ${cur?.id===x.id?'on':''}"><div><b>${fmtDate(x.date)}</b><small>${v?'Shift':'Group'} ${esc((v?x.shift:x.group)||'')} · ${esc(x.inspectedBy||'')}${n?` · <span class="ins-bad">${n} ملاحظة قائمة</span>`:' · كلها سليمة'}</small></div>
    <div class="ins-h-acts"><button class="secondary" onclick="insOpenK('${k}','${x.id}')">فتح</button><button class="secondary" onclick="${v?'insExport':'igExport'}('${x.id}')">Excel</button><button class="ghost danger" onclick="insDeleteK('${k}','${x.id}')">حذف</button></div></div>`}).join('');
}
function insRefreshIds(k){const v=k==='v',c=insCurOf(k);(v?INS_PATROLS:IG_GATES).forEach(row=>{const key=v?row[1]:row[0],id=(v?insRosterId:igRosterId)(row[2],c.date);if(id)c.rows[key][v?'pid':'lid']=id});insRender()}
function insSaveK(k){
  if(!isAdmin())return;const v=k==='v',c=insCurOf(k);if(!c.date){alert('اختر التاريخ');return}
  Object.values(c.rows).forEach(r=>{r.items=(r.items||[]).map(x=>({t:String(x.t||'').trim(),st:x.st||'new'})).filter(x=>x.t);r.obs=insObsText(r)});
  const list=v?insList():igList(),rec={...c,rows:JSON.parse(JSON.stringify(c.rows)),savedAt:new Date().toISOString()};
  if(c.id){const i=list.findIndex(x=>x.id===c.id);if(i>=0)list[i]=rec;else list.push(rec)}
  else{if(list.some(x=>x.date===c.date)&&!confirm(`فيه تفتيش محفوظ بتاريخ ${fmtDate(c.date)}. تضيف واحد ثاني؟`))return;rec.id=crypto.randomUUID?crypto.randomUUID():'ins-'+Date.now();list.push(rec);c.id=rec.id}
  save();insRender();
}
function insOpenK(k,id){const x=(k==='v'?insList():igList()).find(r=>r.id===id);if(!x)return;if(k==='v')insCur=insNorm(x);else igCur=insNorm(x);insRender();document.getElementById('insBody')?.scrollIntoView({behavior:'smooth'})}
function insDeleteK(k,id){if(!confirm('حذف هذا التفتيش؟'))return;const v=k==='v';state.inspections[v?'vehicle':'gate']=(v?insList():igList()).filter(x=>x.id!==id);
  if(v&&insCur?.id===id)insCur=insNew();if(!v&&igCur?.id===id)igCur=igNew();save();insRender()}
/* الخانة في الإكسل: النقاط المفتوحة بينها " - "، الجديدة بالأخضر */
/* bullets=true: كل نقطة في سطر وقدامها • (البوابات) */
function insObsCell(ref,r,s,bullets){
  const items=insOpenItems(r);if(!items.length)return insCell(ref,'Good Condition',s);
  const run=(t,green)=>`<r><rPr><sz val="13"/>${green?'<color rgb="FF00B050"/>':''}<rFont val="Bahnschrift"/></rPr><t xml:space="preserve">${lpxXml(t)}</t></r>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is>${items.map((x,i)=>bullets?run((i?'\n':'')+'• '+x.t.trim(),x.st==='new'):(i?run(' - ',false):'')+run(x.t.trim(),x.st==='new')).join('')}</is></c>`;
}
/* ===== Excel بنفس شكل النموذج (مع الشعار) ===== */
// styles: 0 default,1 title,2 small bold,3 section,4 head,5 cell,6 cellL,7 warn,8 by,9 cellL wrap,10 warn wrap
const INS_XSTYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Bahnschrift"/></font><font><b/><sz val="10"/><name val="Calibri"/></font><font><sz val="13"/><name val="Bahnschrift"/></font><font><b/><sz val="14"/><name val="Bahnschrift"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const insCell=(ref,v,s)=>v===''||v==null?`<c r="${ref}" s="${s}"/>`:`<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${lpxXml(v)}</t></is></c>`;
const insRow=(r,h,cells)=>`<row r="${r}" ht="${h}" customHeight="1">${cells.join('')}</row>`;
async function insLoadLogo(){if(!insLogo){try{const l=await supabaseFetch('/rest/v1/sm_reference?id=eq.xtime_logo&select=data');if(l.ok)insLogo=(await l.json())[0]?.data?.img||''}catch(e){}}}
/* o: {sheetName,cols,rows,merges,logoCol,logoOff,fileName} */
function insXlsx(o){
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${o.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${o.rows.join('')}</sheetData><mergeCells count="${o.merges.length}">${o.merges.map(x=>`<mergeCell ref="${x}"/>`).join('')}</mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="1"/>${insLogo?'<drawing r:id="rId1"/>':''}</worksheet>`;
  const files=[
    {name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${insLogo?'<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>':''}</Types>`},
    {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="${lpxXml(o.sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml',data:INS_XSTYLES},
    {name:'xl/worksheets/sheet1.xml',data:sheet}
  ];
  if(insLogo){
    const bin=Uint8Array.from(atob(insLogo.split(',')[1]),ch=>ch.charCodeAt(0)),E=9525,w=200,h=Math.round(200*85/245);
    files.push({name:'xl/worksheets/_rels/sheet1.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`},
      {name:'xl/drawings/_rels/drawing1.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>`},
      {name:'xl/drawings/drawing1.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>${o.logoCol}</xdr:col><xdr:colOff>${(o.logoOff||30)*E}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${2*E}</xdr:rowOff></xdr:from><xdr:ext cx="${w*E}" cy="${h*E}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w*E}" cy="${h*E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`},
      {name:'xl/media/image1.png',data:bin});
  }
  lpxDownload(lpxZip(files),o.fileName);
}
async function insExport(id){
  const c=id?insList().find(x=>x.id===id):insCur;if(!c)return;await insLoadLogo();
  const [y,m,d]=String(c.date).split('-'),dateTxt=`${d}/${m}/${y}`,cell=insCell,row=insRow,L='ABCDEFG';
  const rows=[row(1,34,[cell('A1','WEEKLY SOS VEHICLES INSPECTION REPORT',1),...'BCDE'.split('').map(k=>cell(k+'1','',1)),cell('F1','',0),cell('G1','',0)]),
    row(2,20,[cell('A2','PR/ISD/SOS/F-051',2),cell('B2','',2),cell('C2','Date:'+dateTxt,2),cell('D2','',2),cell('E2','Shift -'+(c.shift||''),2)]),
    row(3,20,L.split('').map(k=>cell(k+'3',k==='A'?'CARS INFORMATION & INSPECTION':'',3))),
    row(4,22,['NO','Patrol Name','Code','PR #','Patrol Man ID','Observation','Action Taken'].map((h,i)=>cell(L[i]+'4',h,4)))];
  INS_PATROLS.forEach(([name,code],i)=>{const r=c.rows?.[code]||{},n=5+i,open=insOpenItems(r).length,len=insObsText(r).length;
    rows.push(row(n,Math.max(21,Math.ceil(len/38)*20+2),[cell('A'+n,String(i+1),5),cell('B'+n,name,6),cell('C'+n,`(${code})`,5),cell('D'+n,r.pr||'',5),cell('E'+n,r.pid||'',5),insObsCell('F'+n,r,open?10:5),cell('G'+n,'',5)]))});
  const byRow=5+INS_PATROLS.length+2;rows.push(row(byRow,24,[cell('B'+byRow,'Inspected by : '+(c.inspectedBy||''),8)]));
  insXlsx({sheetName:'VEHICLES INSPECTION FORM',cols:[6,32,9,13,16,40,30],rows,merges:['A1:E1','F1:G2','A2:B2','C2:D2','A3:G3',`B${byRow}:E${byRow}`],logoCol:6,fileName:`Patrols Weekly Checklist Form ${d}-${m}-${y}.xlsx`});
}
/* ==================== Gate Inspection ====================
   Gate Leader ID من التوزيع. Gate 18 = Ind. Visitor ، Information office = Comm. Visitor */
const IG_GATES=[
  ['1','SSC Office ( 550A )','leadership|Shift Chief (01)'],
  ['2','Gate # 1 Industrial Area','stations|STN# 01'],
  ['3','Gate # 4 Industrial Area','stations|STN# 04'],
  ['4','Gate # 5 Industrial Area','stations|STN# 05'],
  ['5','Gate # 6 Industrial Area','stations|STN# 06'],
  ['6','Gate # 7 Industrial Area','stations|STN# 07'],
  ['7','Gate # 10 Community Area','stations|STN# 10'],
  ['8','Gate # 16A Industrial Area','stations|STN# 16A'],
  ['9','Gate # 17 Industrial Area','stations|STN# 17'],
  ['10','Gate # 18 Industrial Area','leadership|Ind. Visitor'],
  ['11','Security Control Center','leadership|SCC'],
  ['12','Comm. Group leader WR-500B','leadership|Community Supervisor (03)'],
  ['13','Information office Comm. Area','leadership|Comm. Visitor']
];
async function igExport(id){
  const c=id?igList().find(x=>x.id===id):igCur;if(!c)return;await insLoadLogo();
  const [y,m,d]=String(c.date).split('-'),cell=insCell,row=insRow,L='ABCDE';
  const rows=[row(1,34,[cell('A1','WEEKLY SOS GATES INSPECTION REPORT',1),...'BCD'.split('').map(k=>cell(k+'1','',1)),cell('E1','',0)]),
    row(2,20,[cell('A2','PR/ISD/SOS/F-051',2),cell('B2','',2),cell('C2','Group : '+(c.group||''),2),cell('D2',`Date : ${d}/${m}/${y}`,2)]),
    row(3,20,L.split('').map(k=>cell(k+'3',k==='A'?'GATES INFORMATION & INSPECTION':'',3))),
    row(4,22,['NO','Gate #','Gate Leader ID #','Observation','Action Taken'].map((h,i)=>cell(L[i]+'4',h,4)))];
  IG_GATES.forEach(([no,name],i)=>{const r=c.rows?.[no]||{},n=5+i,open=insOpenItems(r).length,lines=Math.max(1,insOpenItems(r).reduce((t,x)=>t+Math.ceil((x.t.trim().length+2)/58),0));
    rows.push(row(n,Math.max(21,lines*20+6),[cell('A'+n,no,5),cell('B'+n,name,6),cell('C'+n,r.lid||'',5),insObsCell('D'+n,r,open?9:5,true),cell('E'+n,'',5)]))});
  const byRow=5+IG_GATES.length+2;rows.push(row(byRow,24,[cell('B'+byRow,'Inspected by : '+(c.inspectedBy||''),8)]));
  insXlsx({sheetName:'GATES INSPECTION FORM',cols:[6,38,21,62,30],rows,merges:['A1:D1','E1:E2','A2:B2','A3:E3',`B${byRow}:D${byRow}`],logoCol:4,logoOff:10,fileName:`Gates Weekly Checklist Form ${d}-${m}-${y}.xlsx`});
}
