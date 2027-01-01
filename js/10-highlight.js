// ==================== Employees highlight (بديل "التقرير السنوي") ====================
// ملخص سنوي لكل موظف بنفس تصميم ملف Employee Highlight: أعداد الملاحظات والإنجازات + جدول Performance.
// يعرض داخل البرنامج، ويصدّر Excel لموظف واحد أو لكل الموظفين (ورقة لكل رقم باج).
const HL_BLOCKS=[
  ['Actions, Certificates, Letter',[['Counseling Session',{r:['Counseling Session']}],['Memo to File',{r:['Memo to File']}],['Warning Notice',{r:['Warning Notice']}],['Observations (01,02,03)',{r:['Observations (01,02,03)']}],['Appreciated Letter',{a:['شكر وتقدير','Appreciated Letter']}],['Safety Talk',{a:['Safety Talk']}],['Development Course',{a:['Development Course']}]]],
  ['Employee Activity',[['Safety suggestion',{a:['اقتراح تطويري','Safety Suggestion']}],['Near miss',{a:['بلاغ عن مشكلة','Near Miss']}],['Work improvement',{a:['Work Improvement']}],['Violation',{r:['Violation']}],['Smuggling case',{a:['Smuggling Case']}],['Observations By Email',{a:['Observations By Email']}],['Security Log',{a:['Security Log']}]]],
  ['Attendance of the Employee',[['M-Time',{r:['M time']}],['X-Time',{r:['X-Time']}],['Z-Time',{r:['Z-Time']}],['Late',{r:['Late']}],['Excuse',{r:['Excuse']}],['Remove From Duty',{r:['Remove From Duty']}],['Unplan Vacation',{r:['Unplan Vacation']}]]]
];
function hlData(emp,year){
  const inYear=x=>String(x.date||'').slice(0,4)===String(year);
  const recs=(state.records||[]).filter(x=>x.employeeId===emp.id&&inYear(x)),achs=(state.achievements||[]).filter(x=>x.employeeId===emp.id&&inYear(x));
  const sickDays=(state.leaves||[]).filter(l=>l.type==='sick'&&l.employeeId===emp.id).reduce((n,l)=>n+(typeof sickDaysIn==='function'?sickDaysIn(l,year+'-01-01',year+'-12-31'):0),0);
  const unpl=(state.leaves||[]).filter(l=>l.type==='unplanned'&&l.employeeId===emp.id&&String(l.start||'').slice(0,4)===String(year)).length;
  const count=m=>recs.filter(x=>(m.r||[]).includes(x.type)).length+achs.filter(x=>(m.a||[]).includes(x.type)).length+((m.r||[]).includes('M time')?sickDays:0)+((m.r||[]).includes('Unplan Vacation')?unpl:0);
  const blocks=HL_BLOCKS.map(([label,cols])=>({label,cols:cols.map(([h,m])=>({h,n:count(m)}))}));
  // كل الملاحظات والإنجازات بالتاريخ والتفاصيل (حتى اللي ما لها خانة في الأعلى)
  const rows=[...recs.map(x=>({date:x.date,type:x.type,note:x.note,minutes:x.minutes,kind:'r'})),...achs.map(x=>({date:x.date,type:x.type,note:x.note,kind:'a'}))].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const tm=t=>recs.filter(x=>x.type===t).reduce((n,x)=>n+(Number(x.minutes)||0),0),hm=m=>!m?'—':m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?` ${m%60}m`:''}`;
  const time=`Late: ${hm(tm('Late'))}   ·   Excuse: ${hm(tm('Excuse'))}`;
  return {name:emp.name||emp.nameAr||'',badge:emp.empId||'',blocks,rows,time};
}
function hlDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[2]}.${m[3]}.${m[1]}`:String(d||'')}
function hlSelected(){const id=document.getElementById('annualReportEmployee')?.value,year=Number(document.getElementById('annualReportYear')?.value);return {emp:state.employees.find(e=>e.id===id),year}}
/* Remarks = نوع السجل (Late, Excuse...). النوع العام «Performance» ما يعني شي، فيطلع فاضي */
function hlRemark(r){if(/^performance$/i.test(String(r?.type||'').trim()))return '';const m=Math.round(Number(r?.minutes)||0);return (r?.type||'')+(m?` (${Math.floor(m/60)?Math.floor(m/60)+'h ':''}${m%60?m%60+'m':''})`.replace(' )',')'):'')}
/* داخل البرنامج */
function renderAnnualEmployeeReport(){
  const {emp,year}=hlSelected(),box=document.getElementById('annualReportBox');if(!box)return;
  if(!emp||!year){alert('اختر الموظف والسنة');return}
  const d=hlData(emp,year),n=v=>v?v:'';
  box.innerHTML=`<div class="hl-sheet" dir="ltr">
    <div class="hl-title">Security &amp; Government Affairs Department<br>Security Operation Section<br>Employee Highlight ${year}<br>Group-A</div>
    <table class="hl-table"><colgroup><col style="width:19%">${'<col>'.repeat(7)}</colgroup>
      <tr><th class="hl-lab">Employee Name:</th><td class="hl-val" colspan="4">${esc(d.name)}</td><th class="hl-lab">Badge No.:</th><td class="hl-val" colspan="2">${esc(d.badge)}</td></tr>
      ${d.blocks.map(b=>`<tr><th class="hl-lab" rowspan="2">${esc(b.label)}</th>${b.cols.map(c=>`<th class="hl-cat">${esc(c.h)}</th>`).join('')}</tr><tr>${b.cols.map(c=>`<td class="hl-num">${n(c.n)}</td>`).join('')}</tr>`).join('')}
      <tr><th class="hl-lab">Total Time</th><td class="hl-val" colspan="7">${esc(d.time)}</td></tr>
    </table>
    <table class="hl-table hl-perf"><colgroup><col style="width:19%"><col><col style="width:22%"></colgroup>
      <tr><th class="hl-lab">Date</th><th class="hl-lab">Performance ( Good , Bad )</th><th class="hl-lab">Remarks</th></tr>
      ${d.rows.length?d.rows.map(r=>`<tr><td class="hl-cell">${esc(hlDate(r.date))}</td><td class="hl-cell">${esc(r.note||r.type)}</td><td class="hl-cell">${esc(hlRemark(r))}</td></tr>`).join(''):`<tr><td class="hl-cell" colspan="3">لا توجد ملاحظات أو إنجازات مسجلة في ${year}</td></tr>`}
    </table></div>
    <div class="hl-mobile">
      <div class="hlm-head"><b>${esc(d.name)}</b><span>Badge #${esc(d.badge)} · ${year}</span></div>
      <div class="hlm-block"><div class="hlm-title">Total Time</div><div class="hlm-row on"><span dir="ltr">${esc(d.time)}</span></div></div>
      ${d.blocks.map(b=>`<div class="hlm-block"><div class="hlm-title">${esc(b.label)}</div>${b.cols.map(c=>`<div class="hlm-row ${c.n?'on':''}"><span>${esc(c.h)}</span><b>${c.n||0}</b></div>`).join('')}</div>`).join('')}
      <div class="hlm-block"><div class="hlm-title">Performance ( Good , Bad )</div>
        ${d.rows.length?d.rows.map(r=>`<div class="hlm-card"><div class="hlm-date">${esc(hlDate(r.date))}</div><div class="hlm-text" dir="auto">${esc(r.note||r.type)}</div>${hlRemark(r)?`<div class="hlm-rem">${esc(hlRemark(r))}</div>`:''}</div>`).join(''):`<div class="hlm-empty">لا توجد ملاحظات أو إنجازات مسجلة في ${year}</div>`}
      </div>
    </div>`;
}
/* Excel بنفس التصميم */
function hlStyles(){
  const font=(sz,color,b,u)=>`<font>${b?'<b/>':''}${u?'<u/>':''}<sz val="${sz}"/><color rgb="FF${color}"/><name val="Garamond"/></font>`;
  const fonts=[font(11,'000000'),font(13,'1F2A9C',1,1),font(12,'1F2A9C',1),font(12,'000000',1),font(11,'1F2A9C',1),font(12,'000000',1,1),font(11,'000000')];
  const fill=c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',fill('F4B183'),fill('FCE4D6'),fill('DDEBF7'),fill('FFFFFF')];
  const s='<left style="thin"><color rgb="FF404040"/></left><right style="thin"><color rgb="FF404040"/></right><top style="thin"><color rgb="FF404040"/></top><bottom style="thin"><color rgb="FF404040"/></bottom>';
  const borders=['<border><left/><right/><top/><bottom/><diagonal/></border>',`<border>${s}<diagonal/></border>`];
  const xf=(f,fi,b,wrap)=>`<xf numFmtId="0" fontId="${f}" fillId="${fi}" borderId="${b}" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" readingOrder="1"${wrap?' wrapText="1"':''}/></xf>`;
  // 0 default · 1 title · 2 label · 3 value · 4 category · 5 number · 6 cell
  const xfs=[xf(0,0,0),xf(1,2,1,1),xf(2,2,1,1),xf(3,5,1,1),xf(4,3,1,1),xf(5,4,1),xf(6,4,1,1)];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
const HL_STYLE={hl_title:1,hl_lab:2,hl_val:3,hl_cat:4,hl_num:5,hl_cell:6};
function hlSheet(emp,year){
  const d=hlData(emp,year),E=(v,s)=>({v,s}),rows=[],merges=[],blank8=s=>Array.from({length:8},()=>E('',s));
  const row=(cells,height)=>{rows.push({height,cells});return rows.length};
  let r=row([E(`Security & Government Affairs Department\nSecurity Operation Section\nEmployee Highlight ${year}\nGroup-A`,'hl_title'),...blank8('hl_title').slice(1)],78);merges.push(`A${r}:H${r}`);
  r=row([E('Employee Name:','hl_lab'),E(d.name,'hl_val'),E('','hl_val'),E('','hl_val'),E('','hl_val'),E('Badge No.:','hl_lab'),E(d.badge===''?'':Number(d.badge)||d.badge,'hl_val'),E('','hl_val')],22);merges.push(`B${r}:E${r}`,`G${r}:H${r}`);
  d.blocks.forEach(b=>{const r1=row([E(b.label,'hl_lab'),...b.cols.map(c=>E(c.h,'hl_cat'))],32);row([E('','hl_lab'),...b.cols.map(c=>E(c.n||'','hl_num'))],22);merges.push(`A${r1}:A${r1+1}`)});
  r=row([E('Total Time','hl_lab'),E(d.time,'hl_val'),...Array.from({length:6},()=>E('','hl_val'))],22);merges.push(`B${r}:H${r}`);
  row(Array.from({length:8},()=>E('','default')),8);
  r=row([E('Date','hl_lab'),E('Performance ( Good , Bad )','hl_lab'),...Array.from({length:5},()=>E('','hl_lab')),E('Remarks','hl_lab')],24);merges.push(`B${r}:G${r}`);
  const list=d.rows.length?d.rows:[];
  list.forEach(x=>{const rr=row([E(hlDate(x.date),'hl_cell'),E(x.note||x.type,'hl_cell'),...Array.from({length:5},()=>E('','hl_cell')),E(hlRemark(x),'hl_cell')],Math.max(20,Math.ceil(String(x.note||x.type).length/95)*18));merges.push(`B${rr}:G${rr}`)});
  for(let i=list.length;i<18;i++){const rr=row(Array.from({length:8},()=>E('','hl_cell')),20);merges.push(`B${rr}:G${rr}`)}
  // لون التبويب: أصفر إذا عنده ملاحظات وإنجازات، أحمر ملاحظات بس، أخضر إنجازات بس
  const hasR=d.rows.some(x=>x.kind==='r'),hasA=d.rows.some(x=>x.kind==='a');
  const tab=hasR&&hasA?'FFFFC000':hasR?'FFC00000':hasA?'FF00B050':'';
  return {name:String(d.badge||d.name).slice(0,31),cols:[30,19,19,19,22,22,22,24],rows,merges,ltr:true,portrait:false,onePage:true,tab};
}
function hlDownload(sheets,filename){
  // نفس كاتب Excel الموجود، بتنسيقات خاصة بالـ Highlight وقت التصدير بس
  const origStyles=window.lpxStyles,origSheet=window.lpxSheet,added=[];
  Object.entries(HL_STYLE).forEach(([k,v])=>{if(!(k in LPX_STYLE)){LPX_STYLE[k]=v;added.push(k)}});
  const origDefault=LPX_STYLE.default;
  try{
    window.lpxStyles=hlStyles;LPX_STYLE.default=0;
    window.lpxSheet=sh=>{const x=origSheet(sh);return sh.tab?x.replace('<sheetPr>',`<sheetPr><tabColor rgb="${sh.tab}"/>`):x};
    lpxDownload(lpxWorkbook(sheets),filename)}
  finally{window.lpxStyles=origStyles;window.lpxSheet=origSheet;LPX_STYLE.default=origDefault;added.forEach(k=>delete LPX_STYLE[k])}
}
function exportAnnualEmployeeReport(){
  const {emp,year}=hlSelected();if(!emp||!year){alert('اختر الموظف والسنة');return}
  hlDownload([hlSheet(emp,year)],`Employee-Highlight-${emp.empId||'employee'}-${year}.xlsx`);
}
function exportAllEmployeesHighlight(){
  const year=Number(document.getElementById('annualReportYear')?.value);if(!year){alert('اختر السنة');return}
  const emps=[...(state.employees||[])].sort((a,b)=>String(a.empId).localeCompare(String(b.empId),undefined,{numeric:true}));
  if(!emps.length){alert('ما فيه موظفين');return}
  const used=new Set(),sheets=emps.map(e=>{const s=hlSheet(e,year);let n=s.name||'Sheet',k=2;while(used.has(n))n=`${s.name}-${k++}`;used.add(n);s.name=n;return s});
  hlDownload(sheets,`Employees-Highlight-${year}.xlsx`);
}

// ==================== استيراد ملف Employee Highlight ====================
// كل ورقة: يلقى "Badge No." ويربطها بالموظف بنفس الرقم. يقرأ جدول Performance (Date / Performance / Remarks).
// كل صف ينضاف إنجاز بنوع "Performance" والنص مثل ما هو. أرقام الجدول اللي فوق تتجاهل.
// الصف بدون تاريخ يتجاهل. المكرر = نفس الموضوع بنفس اليوم يتجاهل، وبموضوع مختلف ينضاف (وتقدر تشيل علامته في المعاينة).
let hlImport=null;
function hlSerialToISO(n){const d=new Date(Date.UTC(1899,11,30)+Math.round(Number(n))*86400000);return d.toISOString().slice(0,10)}
/* التواريخ: رقم Excel، أو 05.19.2025 (شهر.يوم.سنة مثل الملف)، أو Monday, June 2, 2025 */
function hlParseDate(v){
  v=String(v||'').trim();if(!v)return '';
  if(/^\d{5}(\.\d+)?$/.test(v)){const n=Number(v);if(n>20000&&n<80000)return hlSerialToISO(n)}
  let m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  m=v.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);if(m){let mo=+m[1],da=+m[2];if(mo>12&&da<=12)[mo,da]=[da,mo];if(mo>=1&&mo<=12&&da>=1&&da<=31)return `${m[3]}-${String(mo).padStart(2,'0')}-${String(da).padStart(2,'0')}`}
  const t=Date.parse(v.replace(/^[A-Za-z]+,\s*/,''));if(!isNaN(t)){const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
  return '';
}
/* نفس الموضوع: النص نفسه، أو كلمات مشتركة كثيرة (60% من الأقصر) */
function hlTokens(t){return new Set(String(t||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(w=>w.length>2))}
function hlSameTopic(a,b){
  const na=String(a||'').toLowerCase().replace(/\s+/g,' ').trim(),nb=String(b||'').toLowerCase().replace(/\s+/g,' ').trim();if(na&&na===nb)return true;
  const A=hlTokens(a),B=hlTokens(b);if(!A.size||!B.size)return false;let c=0;A.forEach(w=>{if(B.has(w))c++});return c/Math.min(A.size,B.size)>=.6;
}
function hlParseSheet(sheet){
  const rows=sheet.rows,find=re=>{for(let r=0;r<rows.length;r++){const c=rows[r].findIndex(x=>re.test(x||''));if(c>=0)return [r,c]}return null};
  const after=(pos)=>{if(!pos)return '';const row=rows[pos[0]];for(let c=pos[1]+1;c<row.length;c++)if(row[c])return row[c];return ''};
  const badge=after(find(/^badge\s*no/i)).replace(/\.0+$/,''),name=after(find(/^employee\s*name/i));
  const title=rows.flat().find(x=>/employee\s*highlight\s*\d{4}/i.test(x||''))||'',year=(title.match(/(\d{4})/)||[])[1]||'';
  let hr=-1,dc=-1,pc=-1,rc=-1;
  for(let r=0;r<rows.length&&hr<0;r++){const row=rows[r];const d=row.findIndex(x=>/^date$/i.test(x||'')),p=row.findIndex(x=>/performance/i.test(x||''));if(d>=0&&p>=0){hr=r;dc=d;pc=p;rc=row.findIndex(x=>/^remarks?$/i.test(x||''))}}
  const items=[];let undated=0;
  if(hr>=0)rows.slice(hr+1).forEach(row=>{
    const end=rc>pc?rc:row.length;let text='';for(let c=pc;c<end;c++)if(row[c]){text=row[c];break}
    if(!text){for(let c=dc+1;c<pc;c++)if(row[c]){text=row[c];break}}
    const remarks=rc>=0?(row[rc]||''):'',raw=row[dc]||'';
    if(!text&&!remarks)return;
    const date=hlParseDate(raw);if(!date){undated++;return}
    items.push({date,raw,note:[text,remarks].filter(Boolean).join(' · ')});
  });
  return {sheet:sheet.name,badge,name,year,items,undated,found:hr>=0};
}
function openHighlightImport(){if(!isAdmin())return;const i=document.getElementById('hlImportFile');i.value='';i.click()}
async function hlImportFile(input){
  const file=input.files?.[0];if(!file)return;
  if(!/\.xlsx$/i.test(file.name)){alert('الملف لازم يكون xlsx. إذا عندك xls قديم: افتحه في Excel واحفظه باسم xlsx');return}
  try{
    const sheets=(await ctReadXlsx(await file.arrayBuffer())).map(hlParseSheet);
    const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
    const plan=sheets.map(s=>{
      const emp=s.badge?state.employees.find(e=>String(e.empId)===String(s.badge)):null;
      if(!emp)return {...s,emp:null,add:[],dup:[]};
      // المكرر = نفس الموضوع بنفس اليوم. نفس اليوم بموضوع مختلف ينضاف، ويطلع في المعاينة مع اللي موجود عشان تقرر
      const mine=[...(state.achievements||[]),...(state.records||[])].filter(x=>x.employeeId===emp.id);
      const inFile=new Set(),add=[],dup=[];
      s.items.forEach(it=>{
        const k=it.date+'|'+norm(it.note);if(inFile.has(k)){dup.push(it);return}
        const same=mine.filter(x=>x.date===it.date),match=same.find(x=>hlSameTopic(x.note||x.type,it.note));
        if(match){dup.push({...it,existing:match.note||match.type});return}
        inFile.add(k);add.push({...it,include:true,sameDay:same.map(x=>`${x.type}: ${x.note||'—'}`)});
      });
      return {...s,emp,add,dup};
    });
    hlImport={file:file.name,plan};renderHighlightImport();document.getElementById('hlImportModal').classList.add('show');
  }catch(e){alert('تعذر قراءة الملف: '+(e.message||e))}
}
function renderHighlightImport(){
  const {plan,file}=hlImport,ok=plan.filter(p=>p.emp),bad=plan.filter(p=>!p.emp);
  const tot=k=>ok.reduce((a,p)=>a+(k==='add'?p.add.filter(x=>x.include).length:p[k].length),0),und=ok.reduce((a,p)=>a+p.undated,0);
  document.getElementById('hlImportSummary').innerHTML=`الملف: ${esc(file)} · ${plan.length} ورقة<br><b>${tot('add')}</b> إضافة جديدة (الإيجابي إنجاز، والتأخير/الاستئذان/المرضية… لسجل الملاحظات) · <b>${tot('dup')}</b> مكرر (نفس الموضوع بنفس اليوم) بيتجاهل · <b>${und}</b> صف بدون تاريخ بيتجاهل`+
    (bad.length?`<div style="color:#b45309;margin-top:4px">⚠ ${bad.length} ورقة ما لقيت موظفها برقم الباج: ${bad.map(p=>esc(p.sheet)+(p.badge?` (#${esc(p.badge)})`:'')).join('، ')}</div>`:'');
  document.getElementById('hlImportPreview').innerHTML=ok.filter(p=>p.add.length||p.dup.length||p.undated).map(p=>`<div class="hl-imp-emp"><b>${esc(p.emp.nameAr||p.emp.name)}</b> · #${esc(p.badge)} <span class="chip">${p.add.filter(x=>x.include).length} جديد</span>${p.dup.length?` <span class="chip">${p.dup.length} مكرر</span>`:''}${p.undated?` <span class="chip">${p.undated} بدون تاريخ</span>`:''}
    ${p.add.length?`<table class="ct-prev"><tbody>${p.add.map((it,ii)=>`<tr class="${it.sameDay.length?'hl-sameday':''}"><td><input type="checkbox" ${it.include?'checked':''} onchange="hlImport.plan[${hlImport.plan.indexOf(p)}].add[${ii}].include=this.checked;renderHighlightImport()" aria-label="إضافة"></td><td dir="ltr" style="white-space:nowrap">${esc(it.date)}</td><td dir="ltr" style="color:var(--muted);white-space:nowrap">${esc(it.raw)}</td><td dir="auto">${esc(it.note)}${it.sameDay.length?`<div class="hl-sd">⚠ موجود بنفس اليوم: ${it.sameDay.map(esc).join(' · ')}</div>`:''}</td></tr>`).join('')}</tbody></table>`:''}
    ${p.dup.length?`<details class="hl-dup"><summary>المكرر (${p.dup.length}) — ما بينضاف</summary><table class="ct-prev"><tbody>${p.dup.map(it=>`<tr><td dir="ltr" style="white-space:nowrap">${esc(it.date)}</td><td dir="auto">${esc(it.note)}${it.existing?`<div class="hl-sd">= ${esc(it.existing)}</div>`:''}</td></tr>`).join('')}</tbody></table></details>`:''}</div>`).join('')||'<div class="small-note">ما فيه إضافات جديدة.</div>';
  document.getElementById('hlImportOk').disabled=!tot('add');
}
/* صفوف جدول Performance السلبية (تأخير، استئذان، مرضية...) تروح لسجل الملاحظات بنوعها، والباقي إنجاز */
function hlRecordType(note){
  const n=String(note||'');
  if(/\blate\b|تأخير|تاخير|اتاخير/i.test(n))return 'Late';
  if(/عياد|clinic|medical release/i.test(n))return 'Remove From Duty'; // Medical release = Remove From Duty
  if(/excuse|exceuse|استئذان|استاذان|استذان/i.test(n))return 'Excuse';
  if(/sick|مرضي/i.test(n))return 'M time';
  if(/remove from duty/i.test(n))return 'Remove From Duty';
  if(/مناصح|counsel/i.test(n))return 'Counseling Session';
  if(/unattended|ولم يكترث/i.test(n))return 'Note';
  return '';
}
function confirmHighlightImport(){
  if(!isAdmin()||!hlImport)return;let n=0;const now=new Date().toISOString();
  if(!Array.isArray(state.achievements))state.achievements=[];
  if(!Array.isArray(state.records))state.records=[];let r=0;
  hlImport.plan.forEach(p=>{if(!p.emp)return;p.add.filter(it=>it.include).forEach(it=>{const id=crypto.randomUUID?crypto.randomUUID():'hl'+Date.now()+Math.random(),t=hlRecordType(it.note);
    if(t){state.records.push({id,employeeId:p.emp.id,type:t,date:it.date,note:it.note,createdAt:now,source:'highlight-import'});r++}
    else{state.achievements.push({id,employeeId:p.emp.id,type:'Performance',date:it.date,note:it.note,createdAt:now,source:'highlight-import'});n++}})});
  hlImport=null;closeModal('hlImportModal');save();setCloudStatus('online',`تم استيراد ${n} إنجاز و${r} ملاحظة`);
  if(document.getElementById('annualReportEmployee')?.value)renderAnnualEmployeeReport();
}
/* زر الاستيراد للأدمن بس */
{const _sv=window.showView;window.showView=function(id,btn){_sv(id,btn);if(id==='reportsView'){const b=document.getElementById('hlImportBtn');if(b)b.style.display=isAdmin()?'':'none'}}}
