// ==================== تصدير History إلى Excel (من – إلى) ====================
// شهري: من التوزيع الشهري (locationHistory) · يومي: من التحضير المحفوظ (من 30/12/2026)
// من ملف الموظف (موظف واحد) أو من صفحة التغطية (كل الموظفين). للأدمن.
const HX_DAILY_START='2026-12-30';
const HX_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const HX_DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
let hxEmp=null;
function hxName(e){return typeof thShortName==='function'?thShortName(e):(e.nameAr||e.name||'')}
function hxOpen(empId){
  if(typeof isAdmin==='function'&&!isAdmin())return;
  hxEmp=empId?state.employees.find(e=>e.id===empId)||null:null;
  let m=document.getElementById('hxModal');if(!m){m=document.createElement('div');m.id='hxModal';m.className='modal';document.body.appendChild(m)}
  const t=todayISO();
  m.innerHTML=`<div class="sheet th-ed"><h3>History إلى Excel${hxEmp?` — ${esc(hxName(hxEmp))}`:' — كل الموظفين'}</h3>
    <p class="th-hint">الأشهر من التوزيع الشهري، والأيام من التحضير المحفوظ (من 30/12/2026).</p>
    <div class="hx-row"><label>من<input type="date" id="hxFrom" value="${t.slice(0,4)}-01-01"></label><label>إلى<input type="date" id="hxTo" value="${t}"></label></div>
    <div class="hx-quick"><button type="button" class="secondary" onclick="hxSet('2026-01-01','2026-12-31')">2026</button><button type="button" class="secondary" onclick="hxSet('${t.slice(0,8)}01','${t}')">هذا الشهر</button><button type="button" class="secondary" onclick="hxSet('${t.slice(0,4)}-01-01','${t}')">هذي السنة</button></div>
    <div class="th-ed-foot"><button type="button" class="secondary" onclick="document.getElementById('hxModal').classList.remove('show')">إغلاق</button><button type="button" class="primary" id="hxGo" onclick="hxRun()">تنزيل Excel</button></div></div>`;
  m.classList.add('show');
}
function hxSet(a,b){document.getElementById('hxFrom').value=a;document.getElementById('hxTo').value=b}
function hxMonths(from,to){const out=[];let [y,m]=from.slice(0,7).split('-').map(Number);const [ty,tm]=to.slice(0,7).split('-').map(Number);while(y<ty||(y===ty&&m<=tm)){out.push(`${y}-${String(m).padStart(2,'0')}`);m++;if(m>12){m=1;y++}}return out}
function hxMonthLocs(empId,ym){const y=Number(ym.slice(0,4));try{const r=getEmployeeLocationHistory(empId,y).find(x=>x.month===ym);return r?r.locations:[]}catch{return []}}
async function hxRun(){
  const from=document.getElementById('hxFrom').value,to=document.getElementById('hxTo').value,btn=document.getElementById('hxGo');
  if(!from||!to||from>to){alert('اختر فترة صحيحة: من قبل إلى');return}
  btn.disabled=true;btn.textContent='جاري التجهيز...';
  try{
    const emps=hxEmp?[hxEmp]:[...state.employees].sort((a,b)=>hxName(a).localeCompare(hxName(b),'ar'));
    // شهري: الأشهر اللي لها بيانات في التوزيع الشهري
    const months=hxMonths(from,to).filter(ym=>emps.some(e=>hxMonthLocs(e.id,ym).length));
    // يومي: من التحضير
    const dFrom=from<HX_DAILY_START?HX_DAILY_START:from,dTo=to>todayISO()?todayISO():to,daily={},days=[];
    if(dFrom<=dTo){
      const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${dFrom}&day=lte.${dTo}&select=day,data&order=day.asc`);if(!r.ok)throw new Error('HTTP '+r.status);
      (await r.json()).forEach(({day,data})=>{days.push(day);const map=daily[day]={};
        [data,data?.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>(s.rows||[]).forEach(x=>{if(/^(Late|Excuse)$/i.test(x.label))return;
          (x.names||[]).forEach(n=>{const e=typeof thFindEmp==='function'?thFindEmp(n.n):null;if(!e)return;(map[e.id]=map[e.id]||[]);if(!map[e.id].includes(x.label))map[e.id].push(x.label)})})))});
    }
    if(!months.length&&!days.length){alert('ما فيه بيانات في هذي الفترة');return}
    const H=v=>({v,s:'head'}),B=(v,z)=>({v,s:z?'zebraWrap':'wrap'}),C=(v,z)=>({v,s:z?'zebraC':'bodyC'});
    const mLabel=ym=>`${HX_MONTHS[Number(ym.slice(5,7))-1]} ${ym.slice(0,4)}`,dLabel=d=>`${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`;
    const title=hxEmp?`History — ${hxName(hxEmp)}`:'History — كل الموظفين',sub=`من ${dLabel(from)} إلى ${dLabel(to)}`;
    const sheets=[];
    if(hxEmp){
      if(months.length){const rows=[{height:28,cells:[{v:title,s:'title'},null]},{cells:[{v:sub+' · التوزيع الشهري',s:'sub'},null]},{height:22,cells:[H('الشهر'),H('الموقع')]}];
        months.forEach((ym,i)=>rows.push({cells:[C(mLabel(ym),i%2),B(hxMonthLocs(hxEmp.id,ym).join(' / ')||'—',i%2)]}));
        sheets.push({name:'شهري',cols:[18,40],rows,merges:['A1:B1','A2:B2'],freeze:3})}
      if(days.length){const rows=[{height:28,cells:[{v:title,s:'title'},null,null]},{cells:[{v:sub+' · من التحضير',s:'sub'},null,null]},{height:22,cells:[H('التاريخ'),H('اليوم'),H('الموقع')]}];
        days.forEach((d,i)=>rows.push({cells:[C(dLabel(d),i%2),C(HX_DAYS[new Date(d+'T12:00:00').getDay()],i%2),B((daily[d][hxEmp.id]||[]).join(' / ')||'—',i%2)]}));
        sheets.push({name:'يومي (التحضير)',cols:[14,12,36],rows,merges:['A1:C1','A2:C2'],freeze:3})}
    }else{
      const grid=(name,cols,label,val,note,w)=>{const n=cols.length+2,last=lpxCol(n-1);
        const rows=[{height:28,cells:[{v:title,s:'title'},...Array(n-1).fill(null)]},{cells:[{v:sub+' · '+note,s:'sub'},...Array(n-1).fill(null)]},{height:22,cells:[H('#'),H('الموظف'),...cols.map(c=>H(label(c)))]}];
        emps.forEach((e,i)=>rows.push({cells:[C(i+1,i%2),B(hxName(e),i%2),...cols.map(c=>C(val(e,c)||'',i%2))]}));
        sheets.push({name,cols:[5,24,...cols.map(()=>w)],rows,merges:[`A1:${last}1`,`A2:${last}2`],freeze:3,filter:`A3:${last}${rows.length}`})};
      if(months.length)grid('شهري',months,mLabel,(e,ym)=>hxMonthLocs(e.id,ym).join(' / '),'التوزيع الشهري',16);
      if(days.length)grid('يومي (التحضير)',days,dLabel,(e,d)=>(daily[d][e.id]||[]).join(' / '),'من التحضير',14);
    }
    const fn=`History_${hxEmp?(hxEmp.empId||hxName(hxEmp)).toString().replace(/\s+/g,'_'):'All'}_${from}_to_${to}.xlsx`;
    lpxDownload(lpxWorkbook(sheets),fn);
    document.getElementById('hxModal').classList.remove('show');
  }catch(e){alert('تعذر التصدير: '+e.message)}
  finally{if(btn){btn.disabled=false;btn.textContent='تنزيل Excel'}}
}
{const s=document.createElement('style');s.textContent='#hxModal .hx-row{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0}#hxModal .hx-row label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted,#667);flex:1;min-width:140px}#hxModal .hx-quick{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px}';document.head.appendChild(s)}
