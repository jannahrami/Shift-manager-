// ==================== Inspection: Vehicle + Gate (أسبوعي) ====================
// state.inspections.vehicle = [{id,date,shift,inspectedBy,rows:{code:{pr,pid,obs}},savedAt}]
// Patrol Name + Code ثابتين. PR# من آخر تفتيش، Patrol Man ID من التوزيع (الجدول اللي فيه التاريخ)، والكل قابل للتعديل.
// الملاحظات تنسحب من آخر تفتيش محفوظ (تعدلها لو تغير شي). Action Taken يطلع فاضي في الإكسل. أي Observation غير "Good condition" يتلوّن أصفر.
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
const INS_OBS=['Good condition','Dash Cam charger N/M','Dash Cam N/M','Replacment'];
let insTab='vehicle',insCur=null,insLogo='';
{
  const _show=window.showView;
  window.showView=function(id){const r=_show.apply(this,arguments);if(id==='inspectionView')insInit();return r};
  const _role=window.applyRoleUI;
  window.applyRoleUI=function(){const r=_role.apply(this,arguments);const b=document.getElementById('insNavBtn');if(b)b.style.display=isAdmin()?'':'none';return r};
}
const insList=()=>{state.inspections=state.inspections||{};state.inspections.vehicle=state.inspections.vehicle||[];return state.inspections.vehicle};
const insGood=o=>!o||/^good condition$/i.test(String(o).trim());
/* Patrol Man ID من التوزيع: الجدول اللي فترته فيها التاريخ؛ أول موظف مو في إجازة ذاك اليوم */
function insRosterId(key,date){
  const periods=state.monthlySchedulePeriods||{},month=Object.keys(periods).find(m=>periods[m].start<=date&&periods[m].end>=date);
  const ids=(month&&state.monthlySchedules?.[month]?.[key])||[];
  const onLeave=id=>(state.leaves||[]).some(l=>l.employeeId===id&&l.start<=date&&l.end>=date);
  const id=ids.find(x=>!onLeave(x))||ids[0],e=state.employees.find(x=>x.id===id);return e?String(e.empId||''):'';
}
function insNew(){
  const last=[...insList()].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0],date=todayISO(),rows={};
  INS_PATROLS.forEach(([,code,key])=>{rows[code]={pr:last?.rows?.[code]?.pr||INS_PR_DEFAULT[code]||'',pid:insRosterId(key,date),obs:last?.rows?.[code]?.obs||''}});
  return {id:'',date,shift:last?.shift||'A',inspectedBy:last?.inspectedBy||'',rows};
}
function insInit(){if(!insCur)insCur=insNew();if(!igCur)igCur=igNew();insRender()}
function insSetTab(t){insTab=t;insRender()}
function insRender(){
  const box=document.getElementById('insBody');if(!box)return;
  document.querySelectorAll('#insTabs button').forEach(b=>b.classList.toggle('active',b.dataset.t===insTab));
  if(insTab==='gate'){igRender(box);return}
  const c=insCur,opts=INS_OBS.map(o=>`<option value="${esc(o)}">`).join('');
  box.innerHTML=`<div class="ins-meta"><label>Date<input type="date" value="${esc(c.date)}" onchange="insCur.date=this.value;insRefreshIds()"></label>
    <label>Shift<select onchange="insCur.shift=this.value">${['A','B','C','D'].map(s=>`<option ${c.shift===s?'selected':''}>${s}</option>`).join('')}</select></label>
    <label class="ins-by">Inspected by<input value="${esc(c.inspectedBy)}" list="insByList" placeholder="الاسم" oninput="insCur.inspectedBy=this.value"></label>
    <datalist id="insByList">${state.employees.map(e=>`<option value="${esc(e.name||'')}">`).join('')}</datalist><datalist id="insObsList">${opts}</datalist></div>
    <div class="ins-table" dir="ltr"><div class="ins-tr ins-th"><span>NO</span><span>Patrol Name</span><span>Code</span><span>PR #</span><span>Patrol Man ID</span><span>Observation</span></div>
    ${INS_PATROLS.map(([name,code],i)=>{const r=c.rows[code]||{};return `<div class="ins-tr ${insGood(r.obs)?'':'ins-warn'}" data-code="${code}"><span class="ins-no">${i+1}</span><span class="ins-name">${esc(name)}</span><span class="ins-code">(${code})</span>
      <input class="ins-in" value="${esc(r.pr||'')}" placeholder="PR # (PRC-)" oninput="insSet('${code}','pr',this.value)" aria-label="PR #">
      <input class="ins-in" value="${esc(r.pid||'')}" inputmode="numeric" placeholder="Patrol Man ID" oninput="insSet('${code}','pid',this.value)" aria-label="Patrol Man ID">
      <input class="ins-in ins-obs" value="${esc(r.obs||'')}" list="insObsList" placeholder="Good condition" oninput="insSet('${code}','obs',this.value,this)" aria-label="Observation"></div>`}).join('')}</div>
    <div class="ins-acts"><button class="secondary" onclick="insAllGood()">الباقي Good condition</button><button class="primary" onclick="insSave()">${c.id?'حفظ التعديل':'حفظ'}</button><button class="secondary" onclick="insExport()">تصدير Excel</button>${c.id?'<button class="ghost" onclick="insCur=insNew();insRender()">+ تفتيش جديد</button>':''}</div>
    <h3 class="ins-hh">التفتيشات السابقة</h3><div class="ins-hist">${insHistory()}</div>`;
}
function insHistory(){
  const l=[...insList()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(!l.length)return '<div class="empty">ما فيه تفتيشات محفوظة</div>';
  return l.map(x=>{const n=INS_PATROLS.filter(([,c])=>!insGood(x.rows?.[c]?.obs)).length;return `<div class="ins-h ${insCur?.id===x.id?'on':''}"><div><b>${fmtDate(x.date)}</b><small>Shift ${esc(x.shift||'')} · ${esc(x.inspectedBy||'')}${n?` · <span class="ins-bad">${n} ملاحظة</span>`:' · كلها سليمة'}</small></div>
    <div class="ins-h-acts"><button class="secondary" onclick="insOpen('${x.id}')">فتح</button><button class="secondary" onclick="insExport('${x.id}')">Excel</button><button class="ghost danger" onclick="insDelete('${x.id}')">حذف</button></div></div>`}).join('');
}
function insSet(code,k,v,el){insCur.rows[code]=insCur.rows[code]||{};insCur.rows[code][k]=v.trim();if(k==='obs'&&el)el.closest('.ins-tr').classList.toggle('ins-warn',!insGood(v))}
function insRefreshIds(){INS_PATROLS.forEach(([,code,key])=>{const id=insRosterId(key,insCur.date);if(id){insCur.rows[code]=insCur.rows[code]||{};insCur.rows[code].pid=id}});insRender()}
function insAllGood(){INS_PATROLS.forEach(([,code])=>{insCur.rows[code]=insCur.rows[code]||{};if(!insCur.rows[code].obs)insCur.rows[code].obs='Good condition'});insRender()}
function insSave(){
  if(!isAdmin())return;const c=insCur;if(!c.date){alert('اختر التاريخ');return}
  const empty=INS_PATROLS.filter(([,code])=>!c.rows[code]?.obs).length;
  if(empty&&!confirm(`${empty} دورية بدون Observation. تحفظ كذا؟`))return;
  const list=insList(),rec={...c,rows:JSON.parse(JSON.stringify(c.rows)),savedAt:new Date().toISOString()};
  if(c.id){const i=list.findIndex(x=>x.id===c.id);if(i>=0)list[i]=rec;else list.push(rec)}
  else{if(list.some(x=>x.date===c.date)&&!confirm(`فيه تفتيش محفوظ بتاريخ ${fmtDate(c.date)}. تضيف واحد ثاني؟`))return;rec.id=crypto.randomUUID?crypto.randomUUID():'ins-'+Date.now();list.push(rec);c.id=rec.id}
  save();insRender();
}
function insOpen(id){const x=insList().find(r=>r.id===id);if(!x)return;insCur=JSON.parse(JSON.stringify(x));insRender();document.getElementById('insBody')?.scrollIntoView({behavior:'smooth'})}
function insDelete(id){if(!confirm('حذف هذا التفتيش؟'))return;state.inspections.vehicle=insList().filter(x=>x.id!==id);if(insCur?.id===id)insCur=insNew();save();insRender()}
/* ===== Excel بنفس شكل النموذج (مع الشعار) ===== */
// styles: 0 default,1 title,2 small bold,3 section,4 head,5 cell,6 cellL,7 warn,8 by,9 cellL wrap
const INS_XSTYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Bahnschrift"/></font><font><b/><sz val="10"/><name val="Calibri"/></font><font><sz val="13"/><name val="Bahnschrift"/></font><font><b/><sz val="14"/><name val="Bahnschrift"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">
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
  INS_PATROLS.forEach(([name,code],i)=>{const r=c.rows?.[code]||{},n=5+i,ob=r.obs||'';
    rows.push(row(n,21,[cell('A'+n,String(i+1),5),cell('B'+n,name,6),cell('C'+n,`(${code})`,5),cell('D'+n,r.pr||'',5),cell('E'+n,r.pid||'',5),cell('F'+n,ob,insGood(ob)?5:7),cell('G'+n,'',5)]))});
  const byRow=5+INS_PATROLS.length+2;rows.push(row(byRow,24,[cell('B'+byRow,'Inspected by : '+(c.inspectedBy||''),8)]));
  insXlsx({sheetName:'VEHICLES INSPECTION FORM',cols:[6,32,9,13,16,40,30],rows,merges:['A1:E1','F1:G2','A2:B2','C2:D2','A3:G3',`B${byRow}:E${byRow}`],logoCol:6,fileName:`Patrols Weekly Checklist Form ${d}-${m}-${y}.xlsx`});
}

/* ==================== Gate Inspection ====================
   state.inspections.gate = [{id,date,group,inspectedBy,rows:{no:{lid,obs}},savedAt}]
   Gate Leader ID من التوزيع: في البوابات يفضّل الليدر المو في إجازة، وإلا أول موظف. قابل للتعديل.
   Gate 18 = Ind. Visitor ، Information office = Comm. Visitor */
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
let igCur=null;
const igList=()=>{state.inspections=state.inspections||{};state.inspections.gate=state.inspections.gate||[];return state.inspections.gate};
function igRosterId(key,date){
  const periods=state.monthlySchedulePeriods||{},month=Object.keys(periods).find(m=>periods[m].start<=date&&periods[m].end>=date);
  const ids=(month&&state.monthlySchedules?.[month]?.[key])||[];
  const onLeave=id=>(state.leaves||[]).some(l=>l.employeeId===id&&l.start<=date&&l.end>=date);
  const emp=id=>state.employees.find(x=>x.id===id),avail=ids.filter(x=>!onLeave(x));
  const id=avail.find(x=>emp(x)?.dutyRole==='leader')||avail[0]||ids[0],e=emp(id);return e?String(e.empId||''):'';
}
function igNew(){
  const last=[...igList()].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0],date=todayISO(),rows={};
  IG_GATES.forEach(([no,,key])=>{rows[no]={lid:igRosterId(key,date),obs:last?.rows?.[no]?.obs||''}});
  return {id:'',date,group:last?.group||insCur?.shift||'A',inspectedBy:last?.inspectedBy||insCur?.inspectedBy||'',rows};
}
function igRender(box){
  const c=igCur;
  box.innerHTML=`<div class="ins-meta"><label>Date<input type="date" value="${esc(c.date)}" onchange="igCur.date=this.value;igRefreshIds()"></label>
    <label>Group<select onchange="igCur.group=this.value">${['A','B','C','D'].map(s=>`<option ${c.group===s?'selected':''}>${s}</option>`).join('')}</select></label>
    <label class="ins-by">Inspected by<input value="${esc(c.inspectedBy)}" list="insByList" placeholder="الاسم" oninput="igCur.inspectedBy=this.value"></label>
    <datalist id="insByList">${state.employees.map(e=>`<option value="${esc(e.name||'')}">`).join('')}</datalist></div>
    <div class="ig-list" dir="ltr">${IG_GATES.map(([no,name])=>{const r=c.rows[no]||{};return `<div class="ig-row" data-no="${no}"><div class="ig-top"><span class="ins-no">${no}</span><span class="ins-name">${esc(name)}</span>
      <input class="ins-in ig-lid" value="${esc(r.lid||'')}" inputmode="numeric" placeholder="Gate Leader ID" oninput="igSet('${no}','lid',this.value)" aria-label="Gate Leader ID">
      <button type="button" class="secondary ig-good" onclick="igGood('${no}')">Good Condition</button></div>
      <textarea class="ig-obs" rows="2" placeholder="Observation" oninput="igSet('${no}','obs',this.value)" aria-label="Observation">${esc(r.obs||'')}</textarea></div>`}).join('')}</div>
    <div class="ins-acts"><button class="secondary" onclick="igAllGood()">الباقي Good Condition</button><button class="primary" onclick="igSave()">${c.id?'حفظ التعديل':'حفظ'}</button><button class="secondary" onclick="igExport()">تصدير Excel</button>${c.id?'<button class="ghost" onclick="igCur=igNew();insRender()">+ تفتيش جديد</button>':''}</div>
    <h3 class="ins-hh">التفتيشات السابقة</h3><div class="ins-hist">${igHistory()}</div>`;
}
function igHistory(){
  const l=[...igList()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  if(!l.length)return '<div class="empty">ما فيه تفتيشات محفوظة</div>';
  return l.map(x=>{const n=IG_GATES.filter(([no])=>!insGood(x.rows?.[no]?.obs)).length;return `<div class="ins-h ${igCur?.id===x.id?'on':''}"><div><b>${fmtDate(x.date)}</b><small>Group ${esc(x.group||'')} · ${esc(x.inspectedBy||'')}${n?` · <span class="ins-bad">${n} ملاحظة</span>`:' · كلها سليمة'}</small></div>
    <div class="ins-h-acts"><button class="secondary" onclick="igOpen('${x.id}')">فتح</button><button class="secondary" onclick="igExport('${x.id}')">Excel</button><button class="ghost danger" onclick="igDelete('${x.id}')">حذف</button></div></div>`}).join('');
}
function igSet(no,k,v){igCur.rows[no]=igCur.rows[no]||{};igCur.rows[no][k]=k==='obs'?v:v.trim()}
function igGood(no){igCur.rows[no]=igCur.rows[no]||{};igCur.rows[no].obs='Good Condition';const t=document.querySelector(`.ig-row[data-no="${no}"] .ig-obs`);if(t)t.value='Good Condition'}
function igRefreshIds(){IG_GATES.forEach(([no,,key])=>{const id=igRosterId(key,igCur.date);if(id){igCur.rows[no]=igCur.rows[no]||{};igCur.rows[no].lid=id}});insRender()}
function igAllGood(){IG_GATES.forEach(([no])=>{igCur.rows[no]=igCur.rows[no]||{};if(!String(igCur.rows[no].obs||'').trim())igCur.rows[no].obs='Good Condition'});insRender()}
function igSave(){
  if(!isAdmin())return;const c=igCur;if(!c.date){alert('اختر التاريخ');return}
  Object.values(c.rows).forEach(r=>{r.obs=String(r.obs||'').trim()});
  const empty=IG_GATES.filter(([no])=>!c.rows[no]?.obs).length;
  if(empty&&!confirm(`${empty} بوابة بدون Observation. تحفظ كذا؟`))return;
  const list=igList(),rec={...c,rows:JSON.parse(JSON.stringify(c.rows)),savedAt:new Date().toISOString()};
  if(c.id){const i=list.findIndex(x=>x.id===c.id);if(i>=0)list[i]=rec;else list.push(rec)}
  else{if(list.some(x=>x.date===c.date)&&!confirm(`فيه تفتيش بوابات محفوظ بتاريخ ${fmtDate(c.date)}. تضيف واحد ثاني؟`))return;rec.id=crypto.randomUUID?crypto.randomUUID():'ig-'+Date.now();list.push(rec);c.id=rec.id}
  save();insRender();
}
function igOpen(id){const x=igList().find(r=>r.id===id);if(!x)return;igCur=JSON.parse(JSON.stringify(x));insRender();document.getElementById('insBody')?.scrollIntoView({behavior:'smooth'})}
function igDelete(id){if(!confirm('حذف هذا التفتيش؟'))return;state.inspections.gate=igList().filter(x=>x.id!==id);if(igCur?.id===id)igCur=igNew();save();insRender()}
async function igExport(id){
  const c=id?igList().find(x=>x.id===id):igCur;if(!c)return;await insLoadLogo();
  const [y,m,d]=String(c.date).split('-'),cell=insCell,row=insRow,L='ABCDE';
  const rows=[row(1,34,[cell('A1','WEEKLY SOS GATES INSPECTION REPORT',1),...'BCD'.split('').map(k=>cell(k+'1','',1)),cell('E1','',0)]),
    row(2,20,[cell('A2','PR/ISD/SOS/F-051',2),cell('B2','',2),cell('C2','Group : '+(c.group||''),2),cell('D2',`Date : ${d}/${m}/${y}`,2)]),
    row(3,20,L.split('').map(k=>cell(k+'3',k==='A'?'GATES INFORMATION & INSPECTION':'',3))),
    row(4,22,['NO','Gate #','Gate Leader ID #','Observation','Action Taken'].map((h,i)=>cell(L[i]+'4',h,4)))];
  IG_GATES.forEach(([no,name],i)=>{const r=c.rows?.[no]||{},n=5+i,ob=String(r.obs||'');
    const lines=ob.split('\n').reduce((s,t)=>s+Math.max(1,Math.ceil(t.length/55)),0);
    rows.push(row(n,Math.max(21,lines*20+6),[cell('A'+n,no,5),cell('B'+n,name,6),cell('C'+n,r.lid||'',5),cell('D'+n,ob,insGood(ob)?5:9),cell('E'+n,'',5)]))});
  const byRow=5+IG_GATES.length+2;rows.push(row(byRow,24,[cell('B'+byRow,'Inspected by : '+(c.inspectedBy||''),8)]));
  insXlsx({sheetName:'GATES INSPECTION FORM',cols:[6,38,21,62,30],rows,merges:['A1:D1','E1:E2','A2:B2','A3:E3',`B${byRow}:D${byRow}`],logoCol:4,logoOff:10,fileName:`Gates Weekly Checklist Form ${d}-${m}-${y}.xlsx`});
}
