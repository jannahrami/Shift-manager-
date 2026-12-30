// ==================== التحضير اليومي (للأدمن بس) ====================
// كل يوم صف في جدول sm_tahdeer (day, data). اليوم الجديد يبدأ من آخر تحضير محفوظ قبله.
// الجدول ينرسم بستايل داخلي عشان «نسخ الجدول» يلصق في Outlook كجدول حقيقي.
let thDayCur='',thData=null,thDirty=false,thFrom='';
const TH_ST={
  title:'background:#a9c4ec;color:#1f3fbf;font-weight:bold;text-align:center;padding:10px;border:1px solid #555',
  head:'background:#e6c9a8;color:#c0392b;font-weight:bold;text-align:center;padding:8px;border:1px solid #555',
  lab:'background:#c9daf8;background-image:linear-gradient(90deg,#9fbbe8,#dbe6f8);color:#1f3fbf;font-weight:bold;text-align:center;padding:9px 6px;border:1px solid #555;width:30%',
  cell:'text-align:center;padding:9px 6px;border:1px solid #555;color:#222;background:#fff'
};
const TH_DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function thDayLabel(d){const x=new Date(d+'T12:00:00');return `${TH_DAYS[x.getDay()]} ${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`}
function thStatus(t,cls=''){const s=document.getElementById('thStatus');if(s){s.textContent=t;s.className='th-status '+cls}}
async function thLoad(day){
  if(!isAdmin()){document.getElementById('thBox').innerHTML='<div class="empty">التحضير للأدمن فقط</div>';return}
  if(thDirty&&thDayCur&&day!==thDayCur&&!confirm('فيه تعديلات ما انحفظت على تحضير '+thDayLabel(thDayCur)+'. تتركها؟'))return;
  thDayCur=day||todayISO();const inp=document.getElementById('thDay');if(inp)inp.value=thDayCur;
  thStatus('جاري التحميل...');thData=null;thDirty=false;thFrom='';thRender();
  try{
    let r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=eq.${thDayCur}&select=data,updated_at`);if(!r.ok)throw new Error('HTTP '+r.status);
    let rows=await r.json();
    if(rows.length){thData=rows[0].data;thStatus('محفوظ','ok')}
    else{
      r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=lt.${thDayCur}&select=day,data&order=day.desc&limit=1`);if(!r.ok)throw new Error('HTTP '+r.status);
      rows=await r.json();
      if(rows.length){thData=JSON.parse(JSON.stringify(rows[0].data));thFrom=rows[0].day;
        thData.sections.forEach(s=>{if(s.key==='leave')s.rows.forEach(x=>{if(/^(Late|Excuse)$/i.test(x.label))x.names=[]})});
        thDirty=true;thStatus('جديد · منسوخ من تحضير '+thDayLabel(thFrom)+' (التأخير والاستئذان فاضية) · ما انحفظ','warn')}
      else{thStatus('ما فيه تحضير محفوظ قبل هذا اليوم','warn')}
    }
  }catch(e){thStatus('تعذر التحميل: '+e.message,'bad')}
  thRender();
}
function thShift(n){thLoad(addDaysISO(thDayCur||todayISO(),n))}
function thNames(a){return a.length?a.map(x=>x.lead?`<span style="color:#c0392b">${esc(x.n)}</span>`:esc(x.n)).join(' - '):'&nbsp;'}
function thTableHTML(withDate){
  if(!thData)return '';
  const r=[`<tr><td colspan="3" style="${TH_ST.title}">${esc(thData.title||'')}</td></tr>`];
  thData.sections.forEach((s,si)=>{
    r.push(s.extra?`<tr><td style="${TH_ST.head}">${esc(s.head)}</td><td style="${TH_ST.head}">Name</td><td style="${TH_ST.head}"></td></tr>`:`<tr><td style="${TH_ST.head}">${esc(s.head)}</td><td colspan="2" style="${TH_ST.head}">Name</td></tr>`);
    s.rows.forEach((x,ri)=>{const at=withDate?'':` data-th="${si}.${ri}" class="th-cell"`;
      r.push(s.extra?`<tr><td style="${TH_ST.lab}">${esc(x.label)}</td><td dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td><td style="${TH_ST.cell}"${at}>${esc(x.x||'')||'&nbsp;'}</td></tr>`
        :`<tr><td style="${TH_ST.lab}">${esc(x.label)}</td><td colspan="2" dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td></tr>`)});
  });
  return `${withDate?`<p dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-weight:bold">تحضير يوم ${thDayLabel(thDayCur)}</p>`:''}<table dir="ltr" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:820px;font-family:Tahoma,Arial,sans-serif;font-size:14px">${r.join('')}</table>`;
}
function thRender(){
  const box=document.getElementById('thBox');if(!box)return;
  box.innerHTML=thData?thTableHTML(false):'<div class="empty">—</div>';
  box.querySelectorAll('.th-cell').forEach(c=>c.onclick=()=>thEdit(c.dataset.th));
  const b=document.getElementById('thSaveBtn');if(b)b.classList.toggle('th-dirty',thDirty);
}
function thMark(){thDirty=true;thStatus('فيه تعديلات ما انحفظت','warn');thRender()}
/* محرر الخانة */
function thEdit(key){
  const [si,ri]=key.split('.').map(Number),s=thData.sections[si],row=s.rows[ri];
  let m=document.getElementById('thModal');
  if(!m){m=document.createElement('div');m.id='thModal';m.className='modal';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)thEditClose()})}
  const opts=[...new Set((state.employees||[]).map(e=>e.nameAr||e.name).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')).map(n=>`<option value="${esc(n)}">`).join('');
  const draw=()=>{m.innerHTML=`<div class="sheet th-ed">
    <h3>${esc(s.head)} · ${esc(row.label)}</h3>
    <div class="th-ed-list">${row.names.length?row.names.map((x,i)=>`<div class="th-ed-row">
      <input value="${esc(x.n)}" list="thNamesList" oninput="thEdName(${si},${ri},${i},this.value)">
      <label class="th-lead"><input type="checkbox" ${x.lead?'checked':''} onchange="thEdLead(${si},${ri},${i},this.checked)"> ليدر</label>
      <button type="button" class="secondary" ${i?'':'disabled'} onclick="thEdMove(${si},${ri},${i})" title="لفوق">↑</button>
      <button type="button" class="secondary danger" onclick="thEdDel(${si},${ri},${i})">حذف</button></div>`).join(''):'<div class="th-empty">فاضية</div>'}</div>
    <div class="th-ed-add"><input id="thAddName" list="thNamesList" placeholder="أضف اسم (اختر من الموظفين أو اكتب)" onkeydown="if(event.key==='Enter'){event.preventDefault();thEdAdd(${si},${ri})}"><button type="button" class="primary" onclick="thEdAdd(${si},${ri})">إضافة</button></div>
    ${s.extra?`<label class="th-x">الخانة الجانبية<input value="${esc(row.x||'')}" oninput="thEdX(${si},${ri},this.value)"></label>`:''}
    <datalist id="thNamesList">${opts}</datalist>
    <div class="th-ed-foot"><button type="button" class="primary" onclick="thEditClose()">تم</button></div></div>`;
    setTimeout(()=>document.getElementById('thAddName')?.focus(),30)};
  window.thEdRedraw=draw;draw();m.classList.add('show');
}
function thEditClose(){document.getElementById('thModal')?.classList.remove('show');thRender()}
function thRow(si,ri){return thData.sections[si].rows[ri]}
function thEdName(si,ri,i,v){thRow(si,ri).names[i].n=v;thDirty=true;thStatus('فيه تعديلات ما انحفظت','warn')}
function thEdLead(si,ri,i,v){thRow(si,ri).names[i].lead=!!v;thMark();thEdRedraw()}
function thEdDel(si,ri,i){thRow(si,ri).names.splice(i,1);thMark();thEdRedraw()}
function thEdMove(si,ri,i){const a=thRow(si,ri).names;[a[i-1],a[i]]=[a[i],a[i-1]];thMark();thEdRedraw()}
function thEdAdd(si,ri){const inp=document.getElementById('thAddName'),v=(inp?.value||'').trim();if(!v)return;
  // لو الاسم موجود في خانة ثانية نسأل ننقله
  const where=[];thData.sections.forEach((s,a)=>s.rows.forEach((x,b)=>{if((a!==si||b!==ri)&&x.names.some(n=>n.n===v))where.push([a,b])}));
  if(where.length&&confirm(`${v} موجود في ${where.map(([a,b])=>thData.sections[a].rows[b].label).join('، ')}. تنقله من هناك؟`))where.forEach(([a,b])=>{const r=thData.sections[a].rows[b];r.names=r.names.filter(n=>n.n!==v)});
  thRow(si,ri).names.push({n:v});thMark();thEdRedraw()}
function thEdX(si,ri,v){thRow(si,ri).x=v;thDirty=true;thStatus('فيه تعديلات ما انحفظت','warn')}
async function thSave(){
  if(!isAdmin()||!thData)return;
  thData.sections.forEach(s=>s.rows.forEach(x=>{x.names=x.names.map(n=>({...n,n:String(n.n||'').trim()})).filter(n=>n.n)}));
  thStatus('جاري الحفظ...');
  try{const r=await supabaseFetch('/rest/v1/sm_tahdeer?on_conflict=day',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({day:thDayCur,data:thData,updated_at:new Date().toISOString()})});
    if(!r.ok)throw new Error('HTTP '+r.status);thDirty=false;thFrom='';thStatus('محفوظ','ok');thRender()}
  catch(e){thStatus('تعذر الحفظ: '+e.message,'bad')}
}
async function thCopy(){
  if(!thData)return;const html=thTableHTML(true);
  const text=`تحضير يوم ${thDayLabel(thDayCur)}\n`+thData.sections.map(s=>s.head+'\n'+s.rows.map(x=>`${x.label}: ${x.names.map(n=>n.n).join(' - ')}${x.x?' | '+x.x:''}`).join('\n')).join('\n\n');
  try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);thToast('انسخ الجدول. الصقه في إيميل جديد من Outlook')}
  catch{const d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;top:0';d.innerHTML=html;document.body.appendChild(d);
    const rg=document.createRange();rg.selectNodeContents(d);const sel=getSelection();sel.removeAllRanges();sel.addRange(rg);
    let ok=false;try{ok=document.execCommand('copy')}catch{}sel.removeAllRanges();d.remove();thToast(ok?'انسخ الجدول. الصقه في إيميل جديد من Outlook':'تعذر النسخ التلقائي. حدد الجدول وانسخه يدوي')}
}
function thToast(t){let e=document.getElementById('thToast');if(!e){e=document.createElement('div');e.id='thToast';e.className='th-toast';document.body.appendChild(e)}e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2600)}
{const _sv=window.showView;window.showView=function(id){const r=_sv.apply(this,arguments);if(id==='tahdeerView'&&(!thData||!thDayCur))thLoad(todayISO());return r}}
window.addEventListener('beforeunload',e=>{if(thDirty){e.preventDefault();e.returnValue=''}});

// ==================== التغطية من التحضير اليومي (من 30/12/2026) ====================
const COV_START='2026-12-30';
let covSeq=0;
function covKind(label){if(/^Patrol/i.test(label))return 'p';if(/^(STN|Ind\.?\s*Visitor|SCC|RORO)/i.test(label))return 'g';return ''}
{
  const _prep=window.prepGateCoverage;
  window.prepGateCoverage=function(){
    const sel=document.getElementById('gateCoverageYear');
    if(sel){const prev=sel.value,ys=new Set((getAvailableHistoryYears()||[]).map(String));ys.add(todayISO().slice(0,4));ys.add(COV_START.slice(0,4));
      const years=[...ys].sort().reverse();sel.innerHTML=years.map(y=>`<option value="${y}">${y}</option>`).join('');sel.value=prev&&years.includes(prev)?prev:todayISO().slice(0,4)}
    renderGateCoverage();
  };
  const _oldRender=window.renderGateCoverage;
  window.renderGateCoverage=async function(){
    const year=document.getElementById('gateCoverageYear')?.value||todayISO().slice(0,4),mon=document.getElementById('gateCoverageMonth')?.value||'';
    // القديم (من التوزيع الشهري): للسنوات قبل بداية التحضير وسنة البداية
    const old=document.getElementById('covOldSec');if(old)old.hidden=year>COV_START.slice(0,4);
    try{_oldRender()}catch(e){console.warn(e)}
    const gB=document.getElementById('covGates'),pB=document.getElementById('covPatrols'),st=document.getElementById('covStatus');if(!gB||!pB)return;
    if(!isAdmin()){gB.innerHTML=pB.innerHTML='<div class="empty">التغطية من التحضير للأدمن فقط</div>';if(st)st.textContent='';return}
    const from=mon?`${year}-${mon}-01`:`${year}-01-01`,to=mon?addDaysISO(addMonthsISO(`${year}-${mon}-01`,1),-1):`${year}-12-31`;
    const my=++covSeq;if(st)st.textContent='جاري التحميل...';
    let rows=[];
    try{const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${from}&day=lte.${to}&select=day,data&order=day.asc`);if(!r.ok)throw new Error('HTTP '+r.status);rows=await r.json()}
    catch(e){if(my===covSeq&&st)st.textContent='تعذر التحميل: '+e.message;return}
    if(my!==covSeq)return;
    const agg={g:{},p:{}};
    rows.forEach(({day,data})=>(data?.sections||[]).forEach(s=>s.rows.forEach(x=>{const k=covKind(x.label);if(!k)return;
      const b=agg[k][x.label]||(agg[k][x.label]={});
      (x.names||[]).forEach(n=>{const nm=String(n.n||'').trim();if(!nm)return;const o=b[nm]||(b[nm]={days:0,last:'',lead:false});o.days++;if(day>o.last)o.last=day;if(n.lead)o.lead=true})})));
    const order=lbl=>{const m=/(\d+)/.exec(lbl);return [covKind(lbl)==='g'&&!/^STN/i.test(lbl)?1:0,m?Number(m[1]):999,lbl]};
    const card=([loc,emp])=>{const list=Object.entries(emp).sort((a,b)=>b[1].days-a[1].days||a[0].localeCompare(b[0],'ar'));
      return `<div class="coverage-card"><h4>${esc(loc)}</h4>${list.map(([n,o])=>`<div class="coverage-row"><span class="cov-name${o.lead?' cov-lead':''}">${esc(n)}<small>آخر مرة ${fmtDate(o.last)}</small></span><span class="cov-count">${o.days===1?'يوم':o.days===2?'يومين':o.days+(o.days<=10?' أيام':' يوم')}</span></div>`).join('')||'<div class="empty">لا يوجد</div>'}</div>`};
    const draw=(box,obj,empty)=>{const e=Object.entries(obj).sort((a,b)=>{const x=order(a[0]),y=order(b[0]);return x[0]-y[0]||x[1]-y[1]||String(x[2]).localeCompare(y[2])});box.innerHTML=e.length?e.map(card).join(''):`<div class="empty">${empty}</div>`};
    const none=to<COV_START?'الفترة هذي قبل بداية التحضير اليومي (30/12/2026). شوف قسم «من التوزيع الشهري» تحت.':'ما فيه تحضير محفوظ في هذي الفترة';
    draw(gB,agg.g,none);draw(pB,agg.p,none);
    if(st)st.textContent=rows.length?`${rows.length===1?'يوم واحد محفوظ':rows.length===2?'يومين محفوظين':rows.length+(rows.length<=10?' أيام محفوظة':' يوم محفوظ')} · من ${fmtDate(rows[0].day)} إلى ${fmtDate(rows[rows.length-1].day)}`:'';
  };
}
