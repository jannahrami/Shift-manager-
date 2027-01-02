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
    // ملخص لكل موظف: الموقع → أيام (التحضير) + أشهر (التوزيع) + أول/آخر مرة. المقارنة على كل الموظفين
    const all=[...state.employees],sum={};
    const bump=(id,loc,kind,key,label)=>{const m=sum[id]=sum[id]||{};const o=m[loc]=m[loc]||{d:0,m:0,f:null,l:null};o[kind]++;
      if(!o.f||key<o.f.k)o.f={k:key,t:label};if(!o.l||key>o.l.k)o.l={k:key,t:label}};
    all.forEach(e=>{months.forEach(ym=>hxMonthLocs(e.id,ym).forEach(loc=>bump(e.id,loc,'m',ym+'-01',mLabel(ym))));
      days.forEach(d=>(daily[d][e.id]||[]).forEach(loc=>bump(e.id,loc,'d',d,dLabel(d))))});
    const avg=(loc,kind,skip)=>{const v=all.filter(e=>e.id!==skip).map(e=>sum[e.id]?.[loc]?.[kind]||0).filter(x=>x>0);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:0};
    const GATES=['STN# 01','STN# 04','STN# 05','STN# 06','STN# 07','STN# 10','STN# 16A','STN# 17'],PATS=['05','06','07','08','09','010','011','012','013'].map(n=>`Patrol# (${n})`);
    const norm=l=>String(l).replace(/^STN#\s*17A$/i,'STN# 17').replace(/^STN#\s*/i,'STN# ').replace(/^Patrol#?\s*/i,'Patrol# ');
    const has=(id,loc)=>Object.keys(sum[id]||{}).some(k=>norm(k)===loc);
    const cnt=(n,w1,w2,w3)=>n===1?w1:n===2?w2:`${n} ${n<=10?w3:w1}`;
    const fmt=o=>[o.d?cnt(o.d,'يوم','يومين','أيام'):'',o.m?cnt(o.m,'شهر','شهرين','أشهر'):''].filter(Boolean).join(' + ');
    const order=(id)=>Object.entries(sum[id]||{}).sort((a,b)=>(b[1].d-a[1].d)||(b[1].m-a[1].m)||a[0].localeCompare(b[0]));
    const sheets=[];
    if(hxEmp){
      const id=hxEmp.id,list=order(id),ng=GATES.filter(g=>!has(id,g)),np=PATS.filter(p=>!has(id,p));
      const rows=[{height:28,cells:[{v:title,s:'title'},null,null,null,null,null,null]},{cells:[{v:sub+' · الأيام من التحضير والأشهر من التوزيع الشهري',s:'sub'},null,null,null,null,null,null]},
        {height:22,cells:[H('الموقع'),H('أيام (التحضير)'),H('أشهر (التوزيع)'),H('أول مرة'),H('آخر مرة'),H('متوسط باقي الموظفين (أيام)'),H('متوسط باقي الموظفين (أشهر)')]}];
      list.forEach(([loc,o],i)=>rows.push({cells:[B(loc,i%2),C(o.d||'',i%2),C(o.m||'',i%2),C(o.f?.t||'',i%2),C(o.l?.t||'',i%2),C(avg(loc,'d',id)||'',i%2),C(avg(loc,'m',id)||'',i%2)]}));
      if(!list.length)rows.push({cells:[B('ما فيه بيانات في هذي الفترة'),null,null,null,null,null,null]});
      const gc=GATES.length-ng.length,pc=PATS.length-np.length;
      rows.push({cells:[]},{height:22,cells:[{v:`الخلاصة: غطى ${gc} من ${GATES.length} بوابات و ${pc} من ${PATS.length} دوريات`,s:'head'},null,null,null,null,null,null]},
        {cells:[{v:'بوابات ما اشتغل فيها:',s:'wrap'},{v:ng.join('  ·  ')||'غطى كل البوابات',s:'wrap'},null,null,null,null,null]},
        {cells:[{v:'دوريات ما اشتغل فيها:',s:'wrap'},{v:np.join('  ·  ')||'غطى كل الدوريات',s:'wrap'},null,null,null,null,null]},
        {cells:[{v:'المتوسط = متوسط اللي اشتغلوا في نفس الموقع من باقي الموظفين في نفس الفترة',s:'sub'},null,null,null,null,null,null]});
      const n=rows.length;
      sheets.push({name:'ملخص',cols:[30,14,14,16,16,20,20],rows,merges:['A1:G1','A2:G2',`A${n-3}:G${n-3}`,`B${n-2}:G${n-2}`,`B${n-1}:G${n-1}`,`A${n}:G${n}`],freeze:3});
      if(months.length){const r=[{height:28,cells:[{v:title,s:'title'},null]},{cells:[{v:sub+' · التوزيع الشهري',s:'sub'},null]},{height:22,cells:[H('الشهر'),H('الموقع')]}];
        months.forEach((ym,i)=>r.push({cells:[C(mLabel(ym),i%2),B(hxMonthLocs(id,ym).join(' / ')||'—',i%2)]}));
        sheets.push({name:'شهري',cols:[18,40],rows:r,merges:['A1:B1','A2:B2'],freeze:3})}
      if(days.length){const r=[{height:28,cells:[{v:title,s:'title'},null,null]},{cells:[{v:sub+' · من التحضير',s:'sub'},null,null]},{height:22,cells:[H('التاريخ'),H('اليوم'),H('الموقع')]}];
        days.forEach((d,i)=>r.push({cells:[C(dLabel(d),i%2),C(HX_DAYS[new Date(d+'T12:00:00').getDay()],i%2),B((daily[d][id]||[]).join(' / ')||'—',i%2)]}));
        sheets.push({name:'يومي (التحضير)',cols:[14,12,36],rows:r,merges:['A1:C1','A2:C2'],freeze:3})}
    }else{
      // كل موقع في عمود: الرقم = عدد الأيام من التحضير (ولو الفترة ما فيها تحضير = عدد الأشهر من التوزيع)
      const kind=days.length?'d':'m',unit=kind==='d'?'أيام من التحضير':'أشهر من التوزيع الشهري';
      const val=(id,col)=>Object.entries(sum[id]||{}).filter(([l])=>norm(l)===col||l===col).reduce((n,[,o])=>n+(o[kind]||0),0);
      const others=[...new Set(all.flatMap(e=>Object.keys(sum[e.id]||{})))].filter(l=>!GATES.includes(norm(l))&&!PATS.includes(norm(l))&&all.some(e=>(sum[e.id]?.[l]?.[kind]||0)>0)).sort();
      const cols=[...GATES,...PATS,...others],short=c=>c.replace(/^STN#\s*/,'STN ').replace(/^Patrol#\s*\((\d+)\)$/,'P $1');
      const n=cols.length+4,last=lpxCol(n-1);
      const rows=[{height:28,cells:[{v:title,s:'title'},...Array(n-1).fill(null)]},{cells:[{v:`${sub} · الرقم = عدد ${unit} · الخانة الفاضية = ما اشتغل فيه`,s:'sub'},...Array(n-1).fill(null)]},
        {height:22,cells:[H('#'),H('الموظف'),...cols.map(c=>H(short(c))),H('بوابات غطاها'),H('دوريات غطاها')]}];
      emps.forEach((e,i)=>{const v=cols.map(c=>val(e.id,c));
        rows.push({cells:[C(i+1,i%2),B(hxName(e),i%2),...v.map(x=>C(x||'',i%2)),C(`${GATES.filter((g,k)=>v[k]>0).length}/${GATES.length}`,i%2),C(`${PATS.filter((p,k)=>v[GATES.length+k]>0).length}/${PATS.length}`,i%2)]})});
      sheets.push({name:'ملخص',cols:[5,22,...cols.map(c=>c.length>12?13:8),12,12],rows,merges:[`A1:${last}1`,`A2:${last}2`],freeze:3,filter:`A3:${last}${rows.length}`});
      if(months.length){const n=months.length+2,last=lpxCol(n-1);
        const r=[{height:28,cells:[{v:title,s:'title'},...Array(n-1).fill(null)]},{cells:[{v:sub+' · التوزيع الشهري',s:'sub'},...Array(n-1).fill(null)]},{height:22,cells:[H('#'),H('الموظف'),...months.map(m=>H(mLabel(m)))]}];
        emps.forEach((e,i)=>r.push({cells:[C(i+1,i%2),B(hxName(e),i%2),...months.map(m=>C(hxMonthLocs(e.id,m).join(' / '),i%2))]}));
        sheets.push({name:'شهري',cols:[5,24,...months.map(()=>16)],rows:r,merges:[`A1:${last}1`,`A2:${last}2`],freeze:3,filter:`A3:${last}${r.length}`})}
    }
    const fn=`History_${hxEmp?(hxEmp.empId||hxName(hxEmp)).toString().replace(/\s+/g,'_'):'All'}_${from}_to_${to}.xlsx`;
    lpxDownload(lpxWorkbook(sheets),fn);
    document.getElementById('hxModal').classList.remove('show');
  }catch(e){alert('تعذر التصدير: '+e.message)}
  finally{if(btn){btn.disabled=false;btn.textContent='تنزيل Excel'}}
}
{const s=document.createElement('style');s.textContent='#hxModal .hx-row{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0}#hxModal .hx-row label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted,#667);flex:1;min-width:140px}#hxModal .hx-quick{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px}';document.head.appendChild(s)}
