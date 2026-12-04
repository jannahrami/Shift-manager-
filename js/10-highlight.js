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
  const count=m=>recs.filter(x=>(m.r||[]).includes(x.type)).length+achs.filter(x=>(m.a||[]).includes(x.type)).length;
  const blocks=HL_BLOCKS.map(([label,cols])=>({label,cols:cols.map(([h,m])=>({h,n:count(m)}))}));
  // كل الملاحظات والإنجازات بالتاريخ والتفاصيل (حتى اللي ما لها خانة في الأعلى)
  const rows=[...recs.map(x=>({date:x.date,type:x.type,note:x.note,kind:'r'})),...achs.map(x=>({date:x.date,type:x.type,note:x.note,kind:'a'}))].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return {name:emp.name||emp.nameAr||'',badge:emp.empId||'',blocks,rows};
}
function hlDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[2]}.${m[3]}.${m[1]}`:String(d||'')}
function hlSelected(){const id=document.getElementById('annualReportEmployee')?.value,year=Number(document.getElementById('annualReportYear')?.value);return {emp:state.employees.find(e=>e.id===id),year}}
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
    </table>
    <table class="hl-table hl-perf"><colgroup><col style="width:19%"><col><col style="width:22%"></colgroup>
      <tr><th class="hl-lab">Date</th><th class="hl-lab">Performance ( Good , Bad )</th><th class="hl-lab">Remarks</th></tr>
      ${d.rows.length?d.rows.map(r=>`<tr><td class="hl-cell">${esc(hlDate(r.date))}</td><td class="hl-cell">${esc(r.note||r.type)}</td><td class="hl-cell">${esc(r.type)}</td></tr>`).join(''):`<tr><td class="hl-cell" colspan="3">لا توجد ملاحظات أو إنجازات مسجلة في ${year}</td></tr>`}
    </table></div>`;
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
  row(Array.from({length:8},()=>E('','default')),8);
  r=row([E('Date','hl_lab'),E('Performance ( Good , Bad )','hl_lab'),...Array.from({length:5},()=>E('','hl_lab')),E('Remarks','hl_lab')],24);merges.push(`B${r}:G${r}`);
  const list=d.rows.length?d.rows:[];
  list.forEach(x=>{const rr=row([E(hlDate(x.date),'hl_cell'),E(x.note||x.type,'hl_cell'),...Array.from({length:5},()=>E('','hl_cell')),E(x.type,'hl_cell')],Math.max(20,Math.ceil(String(x.note||x.type).length/95)*18));merges.push(`B${rr}:G${rr}`)});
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
