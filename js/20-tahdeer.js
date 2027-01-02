// ==================== التحضير اليومي (للأدمن بس) ====================
// كل يوم صف في جدول sm_tahdeer (day, data). data = جدول الصناعية {title,sections} + data.community (جدول السكن).
// اليوم الجديد يبدأ من آخر تحضير محفوظ قبله (Late و Excuse تتفضى).
// الجدول ينرسم بستايل داخلي عشان «نسخ الجدول» يلصق في Outlook كجدول حقيقي.
// عند الحفظ: أسماء M-Time / Late / Excuse تنسجل تلقائياً في ملف الموظف (records بـ src:'tahdeer').
let thDayCur='',thData=null,thDirty=false,thFrom='',thSheet='ind',thLeaveMsg='';
// كل جدول ينحفظ لحاله: thDS يتابع التعديلات لكل جدول، وthSaved هل للجدول نسخة محفوظة في اليوم
let thDS={ind:false,com:false},thSaved={ind:false,com:false};
const TH_SH_AR={ind:'الصناعية',com:'السكن'};
function thSetDirty(k,v=true){if(k==='both'){thDS.ind=thDS.com=v}else thDS[k]=v;thDirty=thDS.ind||thDS.com}
function thStatusNow(){const p=k=>`${TH_SH_AR[k]}: ${thDS[k]?'فيه تعديلات ما انحفظت':thSaved[k]?'محفوظ':'ما انحفظ'}`;thStatus(p('ind')+' · '+p('com'),thDirty?'warn':'ok')}
const TH_ST={
  title:'background:#a9c4ec;color:#1f3fbf;font-weight:bold;text-align:center;padding:10px;border:1px solid #555',
  head:'background:#e6c9a8;color:#c0392b;font-weight:bold;text-align:center;padding:8px;border:1px solid #555',
  lab:'background:#c9daf8;background-image:linear-gradient(90deg,#9fbbe8,#dbe6f8);color:#1f3fbf;font-weight:bold;text-align:center;padding:9px 6px;border:1px solid #555;width:30%',
  cell:'text-align:center;padding:9px 6px;border:1px solid #555;color:#222;background:#fff',
  // السكن
  cgrey:'background:#c4c8d4;color:#111;font-weight:bold;text-align:center;padding:10px 6px;border:1px solid #555',
  clink:'background:#c4c8d4;color:#1a1aff;font-weight:bold;text-decoration:underline;text-align:center;padding:10px 6px;border:1px solid #555;width:16%',
  clab:'background:#d5d8e1;color:#111;font-weight:bold;text-align:center;padding:10px 6px;border:1px solid #555;width:16%',
  cprc:'text-align:center;padding:9px 6px;border:1px solid #555;color:#b03a2e;font-weight:bold;background:#fff',
  cmil:'text-align:center;padding:9px 6px;border:1px solid #555;color:#1a1aff;font-weight:bold;background:#fff'
};
const TH_COM_DEFAULT={title:'Community Area',sections:[
  {key:'cgates',head:'Gates',rows:[{label:'STN# 10',names:[]},{label:'Comm.Visitor Office',names:[]}]},
  {key:'cpatrols',head:'Patrols',extra:2,rows:['03','05','07','08'].map(n=>({label:`Patrol# (${n})`,names:[],x:'',x2:''}))},
  {key:'cleave',head:'',horizontal:true,rows:['L-Time','Excuse','P-Time','M-Time','Late','Z-Time'].map(l=>({label:l,names:[]}))}]};
const TH_DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const TH_CLEAR=/^(Late|Excuse)$/i;
function thDayLabel(d){const x=new Date(d+'T12:00:00');return `${TH_DAYS[x.getDay()]} ${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`}
function thStatus(t,cls=''){const s=document.getElementById('thStatus');if(s){s.textContent=t;s.className='th-status '+cls}}
function thCur(){return thSheet==='com'?thData.community:thData}
function thAllSheets(d=thData){return d?[d,d.community].filter(Boolean):[]}
function thSetSheet(k){thSheet=k;document.querySelectorAll('.th-sheet button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));thRender()}
async function thLoad(day){
  if(!isAdmin()){document.getElementById('thBox').innerHTML='<div class="empty">التحضير للأدمن فقط</div>';return}
  if(thDirty&&thDayCur&&day!==thDayCur&&!confirm('فيه تعديلات ما انحفظت على تحضير '+thDayLabel(thDayCur)+'. تتركها؟'))return;
  thDayCur=day||todayISO();const inp=document.getElementById('thDay');if(inp)inp.value=thDayCur;
  thStatus('جاري التحميل...');thData=null;thSetDirty('both',false);thSaved={ind:false,com:false};thFrom='';thLeaveMsg='';thRender();
  try{
    let r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=eq.${thDayCur}&select=data,updated_at`);if(!r.ok)throw new Error('HTTP '+r.status);
    let rows=await r.json();
    if(rows.length){thData=rows[0].data;thSaved={ind:true,com:!!thData.community};thStatusNow()}
    else{
      r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=lt.${thDayCur}&select=day,data&order=day.desc&limit=1`);if(!r.ok)throw new Error('HTTP '+r.status);
      rows=await r.json();
      if(rows.length){thData=JSON.parse(JSON.stringify(rows[0].data));thFrom=rows[0].day;
        thAllSheets().forEach(sh=>sh.sections.forEach(s=>s.rows.forEach(x=>{if(TH_CLEAR.test(x.label))x.names=[]})));
        thSetDirty('both');thStatus('جديد · منسوخ من تحضير '+thDayLabel(thFrom)+' (التأخير والاستئذان فاضية) · ما انحفظ','warn')}
      else{thStatus('ما فيه تحضير محفوظ قبل هذا اليوم','warn')}
    }
    if(thData&&!thData.community)thData.community=JSON.parse(JSON.stringify(TH_COM_DEFAULT));
    if(thData&&thFrom&&thDirty)thApplyLeaves();
  }catch(e){thStatus('تعذر التحميل: '+e.message,'bad')}
  thRender();
}
/* ربط الإجازات: اليوم الجديد فقط. سنوية → L-Time، مرضية → M-Time. اللي رجع من إجازته ينشال من خانة الإجازة. */
function thApplyLeaves(){
  const day=thDayCur,prev=thFrom,emps=state.employees||[];
  const leaveOn=(id,d)=>(state.leaves||[]).find(l=>String(l.employeeId)===String(id)&&l.status!=='rejected'&&l.start<=d&&l.end>=d);
  const key=l=>String(l||'').toLowerCase().replace(/\s+/g,'');
  const target=l=>l.type==='sick'?'m-time':'l-time';
  const sheets=[['ind',thData],['com',thData.community]].filter(x=>x[1]);
  const isLeaveSec=s=>/^(leave|cleave)$/.test(s.key);
  const rowOf=(sh,k)=>{for(const s of sh.sections)if(isLeaveSec(s))for(const x of s.rows)if(key(x.label)===k)return x;return null};
  const where=id=>{const out=[];sheets.forEach(([k,sh])=>sh.sections.forEach(s=>s.rows.forEach(x=>x.names.forEach((n,i)=>{if(thFindEmp(n.n)?.id===id)out.push({k,sh,s,x,n})}))));return out};
  const moved=[],back=[],freed=[],homed=[];
  const findPost=(sh,label)=>{for(const s of sh.sections)if(!isLeaveSec(s))for(const x of s.rows)if(x.label===label&&!TH_CLEAR.test(x.label))return x;return null};
  emps.forEach(e=>{
    const L=leaveOn(e.id,day),pos=where(e.id);
    if(L){
      const t=target(L),home=(pos.find(p=>!isLeaveSec(p.s))||pos[0]||{sh:thData}).sh,dest=rowOf(home,t);if(!dest)return;
      const already=pos.some(p=>p.x===dest);let label=pos[0]?.n.n||e.nameAr||e.name;
      const hp=pos.find(p=>!isLeaveSec(p.s)&&!TH_CLEAR.test(p.x.label)),homeTag=hp?{k:hp.k,label:hp.x.label}:null;
      pos.forEach(p=>{if(p.x===dest)return;p.x.names=p.x.names.filter(n=>n!==p.n);if(!isLeaveSec(p.s))freed.push(p.x.label)});
      if(!already){const nn={n:String(label).replace(/\s*\([^)]*\)\s*/g,' ').trim()};if(homeTag)nn.home=homeTag;dest.names.push(nn);moved.push(`${label} ← ${dest.label}`)}
      else if(pos.length>1)moved.push(`${label} ← ${dest.label}`);
    }else{
      const PL=prev?leaveOn(e.id,prev):null;if(!PL)return;
      pos.filter(p=>isLeaveSec(p.s)&&key(p.x.label)===target(PL)).forEach(p=>{p.x.names=p.x.names.filter(n=>n!==p.n);
        const h=p.n.home,hs=h&&(h.k==='com'?thData.community:thData),hr=hs&&findPost(hs,h.label);
        if(!hr){back.push(p.n.n);return}
        if(!hr.names.some(n=>thFindEmp(n.n)?.id===e.id))hr.names.push({n:p.n.n});homed.push(`${p.n.n} رجع لـ ${hr.label}`);
        hr.names.filter(n=>n.from&&thFindEmp(n.n)?.id!==e.id).forEach(n=>{const fs=n.from.k==='com'?thData.community:thData,fr=fs&&findPost(fs,n.from.label);if(!fr||fr===hr)return;
          hr.names=hr.names.filter(z=>z!==n);const nn={n:n.n};if(!fr.names.some(z=>z.n===n.n))fr.names.push(nn);homed.push(`${n.n} رجع لـ ${fr.label}`)});
      });
    }
  });
  const parts=[];if(moved.length)parts.push('من الإجازات: '+moved.join(' · '));if(homed.length)parts.push('رجعوا لمواقعهم: '+homed.join(' · '));if(back.length)parts.push('رجع من الإجازة: '+back.join('، ')+' (اختر له مكان)');
  if(freed.length)parts.push('فضت بسبب الإجازات: '+[...new Set(freed)].join('، '));
  thLeaveMsg=parts.join('<br>');
}
function thShift(n){thLoad(addDaysISO(thDayCur||todayISO(),n))}
function thNames(a,sep=' - '){return a.length?a.map(x=>x.lead?`<font color="#c0392b"><span style="color:#c0392b !important;mso-style-textfill-fill-color:#c0392b">${esc(x.n)}</span></font>`:esc(x.n)).join(sep):'&nbsp;'}
function thIndHTML(sh,edit){
  const r=[`<tr><td colspan="3" style="${TH_ST.title}">${esc(sh.title||'')}</td></tr>`];
  sh.sections.forEach((s,si)=>{
    r.push(s.extra?`<tr><td style="${TH_ST.head}">${esc(s.head)}</td><td style="${TH_ST.head}">Name</td><td style="${TH_ST.head}"></td></tr>`:`<tr><td style="${TH_ST.head}">${esc(s.head)}</td><td colspan="2" style="${TH_ST.head}">Name</td></tr>`);
    s.rows.forEach((x,ri)=>{const at=edit?` data-th="${si}.${ri}" class="th-cell"`:'';
      r.push(s.extra?`<tr><td style="${TH_ST.lab}">${esc(x.label)}</td><td dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td><td style="${TH_ST.cell}"${at}>${esc(x.x||'')||'&nbsp;'}</td></tr>`
        :`<tr><td style="${TH_ST.lab}">${esc(x.label)}</td><td colspan="2" dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td></tr>`)});
  });
  return `<table dir="ltr" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:820px;font-family:Tahoma,Arial,sans-serif;font-size:14px">${r.join('')}</table>`;
}
function thComHTML(sh,edit){
  const T='border-collapse:collapse;width:100%;max-width:900px;font-family:Arial,sans-serif;font-size:14px';
  const r=[];let lv='';
  sh.sections.forEach((s,si)=>{
    if(s.horizontal){
      const at=ri=>edit?` data-th="${si}.${ri}" class="th-cell"`:'';
      lv=`<table dir="ltr" cellspacing="0" style="${T};border-top:0"><tr>${s.rows.map(x=>`<td style="${TH_ST.cgrey};width:${(100/s.rows.length).toFixed(2)}%">${esc(x.label)}</td>`).join('')}</tr><tr>${s.rows.map((x,ri)=>`<td dir="rtl" style="${TH_ST.cell};vertical-align:top;height:60px"${at(ri)}>${thNames(x.names,'<br>')}</td>`).join('')}</tr></table>`;
      return}
    if(s.key==='cgates')r.push(`<tr><td style="${TH_ST.clink}">${esc(s.head)}</td><td colspan="3" style="${TH_ST.cgrey}">${esc(sh.title||'')}</td></tr>`);
    else r.push(`<tr><td style="${TH_ST.clink}">${esc(s.head)}</td><td colspan="3" style="${TH_ST.cgrey}">&nbsp;</td></tr>`);
    s.rows.forEach((x,ri)=>{const at=edit?` data-th="${si}.${ri}" class="th-cell"`:'';
      r.push(s.extra?`<tr><td style="${TH_ST.clab}">${esc(x.label)}</td><td dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td><td style="${TH_ST.cprc}"${at}>${esc(x.x||'')||'&nbsp;'}</td><td style="${TH_ST.cmil}"${at}>${esc(x.x2||'')||'&nbsp;'}</td></tr>`
        :`<tr><td style="${TH_ST.clab}">${esc(x.label)}</td><td colspan="3" dir="rtl" style="${TH_ST.cell}"${at}>${thNames(x.names)}</td></tr>`)});
  });
  return `<table dir="ltr" cellspacing="0" style="${T}">${r.join('')}</table>${lv}`;
}
function thSheetHTML(edit,k=thSheet){const sh=k==='com'?thData.community:thData;return k==='com'?thComHTML(sh,edit):thIndHTML(sh,edit)}
function thRender(){
  const box=document.getElementById('thBox');if(!box)return;
  let ln=document.getElementById('thLeaveNote');if(!ln){ln=document.createElement('div');ln.id='thLeaveNote';ln.className='th-leave-note';box.parentNode.insertBefore(ln,box)}
  ln.innerHTML=thLeaveMsg;ln.style.display=thLeaveMsg?'':'none';
  box.innerHTML=thData?thSheetHTML(true):'<div class="empty">—</div>';
  box.querySelectorAll('.th-cell').forEach(c=>c.onclick=()=>thEdit(c.dataset.th));
  const b=document.getElementById('thSaveBtn');if(b){b.classList.toggle('th-dirty',!!thDS[thSheet]);b.textContent='حفظ '+TH_SH_AR[thSheet]}
  const cb=document.getElementById('thCopyBtn');if(cb)cb.textContent=thSheet==='com'?'نسخ جدول السكن':'نسخ جدول الصناعية';
}
function thMark(k=thSheet){thSetDirty(k);thStatusNow();thRender()}
/* محرر الخانة */
function thEdit(key){
  const [si,ri]=key.split('.').map(Number),s=thCur().sections[si],row=s.rows[ri];
  let m=document.getElementById('thModal');
  if(!m){m=document.createElement('div');m.id='thModal';m.className='modal';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)thEditClose()})}
  const opts=[...new Set((state.employees||[]).map(e=>thShortName(e)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')).map(n=>`<option value="${esc(n)}">`).join('');
  const xs=s.extra===2?[['x','رقم السيارة (PRC)'],['x2','Mileage']]:s.extra?[['x','الخانة الجانبية']]:[];
  const draw=()=>{m.innerHTML=`<div class="sheet th-ed">
    <h3>${esc(s.head||'')}${s.head?' · ':''}${esc(row.label)}</h3>
    <div class="th-ed-list">${row.names.length?row.names.map((x,i)=>`<div class="th-ed-row">
      <input value="${esc(x.n)}" list="thNamesList" oninput="thEdName(${si},${ri},${i},this.value)">
      <label class="th-lead"><input type="checkbox" ${x.lead?'checked':''} onchange="thEdLead(${si},${ri},${i},this.checked)"> ليدر</label>
      <button type="button" class="secondary" ${i?'':'disabled'} onclick="thEdMove(${si},${ri},${i})" title="لفوق">↑</button>
      <select class="th-mv" onchange="thEdMoveTo(${si},${ri},${i},this.value)" aria-label="نقل إلى">${thMoveOpts(si,ri)}</select>
      <button type="button" class="secondary danger" onclick="thEdDel(${si},${ri},${i})">حذف</button></div>`).join(''):'<div class="th-empty">فاضية</div>'}</div>
    <div class="th-ed-add"><input id="thAddName" list="thNamesList" placeholder="أضف اسم (اختر من الموظفين أو اكتب)" onkeydown="if(event.key==='Enter'){event.preventDefault();thEdAdd(${si},${ri})}"><button type="button" class="primary" onclick="thEdAdd(${si},${ri})">إضافة</button></div>
    ${xs.map(([k,l])=>`<label class="th-x">${l}<input value="${esc(row[k]||'')}" oninput="thEdX(${si},${ri},'${k}',this.value)"></label>`).join('')}
    <datalist id="thNamesList">${opts}</datalist>
    <div class="th-ed-foot"><button type="button" class="primary" onclick="thEditClose()">تم</button></div></div>`;
    setTimeout(()=>document.getElementById('thAddName')?.focus(),30)};
  window.thEdRedraw=draw;draw();m.classList.add('show');
}
/* قائمة «نقل إلى»: كل خانات الجدولين، والبوابات والدوريات الفاضية أولاً */
function thMoveOpts(si,ri){
  const cur=thSheet,sheets=[['ind','الصناعية',thData],['com','السكن',thData.community]].filter(x=>x[2]);
  const isPost=s=>!/^(leave|cleave)$/.test(s.key),empty=[],groups=[];
  sheets.forEach(([k,lab,sh])=>{const o=[];sh.sections.forEach((s,a)=>s.rows.forEach((x,b)=>{if(k===cur&&a===si&&b===ri)return;
    const v=`${k}:${a}.${b}`,n=x.names.length,tag=isPost(s)?(n?` · ${n}`:' · فاضية'):(n?` · ${n}`:'');
    if(isPost(s)&&!n)empty.push(`<option value="${v}">${esc(x.label)} (${lab})</option>`);
    o.push(`<option value="${v}">${esc(x.label)}${tag}</option>`)}));
    groups.push(`<optgroup label="${lab}">${o.join('')}</optgroup>`)});
  return `<option value="">نقل إلى…</option>${empty.length?`<optgroup label="فاضية الحين">${empty.join('')}</optgroup>`:''}${groups.join('')}`;
}
function thEdMoveTo(si,ri,i,val){if(!val)return;
  const [k,pos]=val.split(':'),[a,b]=pos.split('.').map(Number),sh=k==='com'?thData.community:thData,dest=sh?.sections[a]?.rows[b];if(!dest)return;
  const src=thRow(si,ri),nm=src.names.splice(i,1)[0];
  thTagMove(nm,thSheet,src,k,dest);if(!dest.names.some(n=>n.n===nm.n))dest.names.push(nm);
  if(k!==thSheet)thSetDirty(k);thMark();thEdRedraw();thToast(`انتقل ${nm.n} إلى ${dest.label}${k!==thSheet?(k==='com'?' (السكن)':' (الصناعية)'):''}`)}
function thEditClose(){document.getElementById('thModal')?.classList.remove('show');thRender()}
function thRow(si,ri){return thCur().sections[si].rows[ri]}
/* نوع الخانة: leave = خانات الإجازة (L-Time/M-Time...) · clear = Late/Excuse · post = موقع عمل */
function thKindOf(x,sh){for(const s of (sh||thCur()).sections)if(s.rows.includes(x))return /^(leave|cleave)$/.test(s.key)?'leave':TH_CLEAR.test(x.label)?'clear':'post';return TH_CLEAR.test(x.label)?'clear':'post'}
function thSheetOf(k){return k==='com'?thData.community:thData}
/* يحفظ على الاسم: home = موقعه قبل ما يروح إجازة · from = موقعه قبل ما يغطي مكان أحد */
function thTagMove(nm,srcK,src,destK,dest){const sk=thKindOf(src,thSheetOf(srcK)),dk=thKindOf(dest,thSheetOf(destK));
  if(dk==='leave'){if(sk==='post'){nm.home={k:srcK,label:src.label}}delete nm.from}
  else if(dk==='post'){delete nm.home;if(sk==='post')nm.from={k:srcK,label:src.label};else delete nm.from}}
function thEdName(si,ri,i,v){thRow(si,ri).names[i].n=v;thSetDirty(thSheet);thStatusNow()}
function thEdLead(si,ri,i,v){thRow(si,ri).names[i].lead=!!v;thMark();thEdRedraw()}
function thEdDel(si,ri,i){thRow(si,ri).names.splice(i,1);thMark();thEdRedraw()}
function thEdMove(si,ri,i){const a=thRow(si,ri).names;[a[i-1],a[i]]=[a[i],a[i-1]];thMark();thEdRedraw()}
function thEdAdd(si,ri){const inp=document.getElementById('thAddName'),v=(inp?.value||'').trim();if(!v)return;
  // الموظف في مكان واحد بس: لو موجود في أي خانة ثانية (الصناعية أو السكن) ينشال منها تلقائياً
  const emp=typeof thFindEmp==='function'?thFindEmp(v):null,same=n=>n.n===v||(emp&&thFindEmp(n.n)?.id===emp.id),cur=thRow(si,ri),gone=[];
  if(cur.names.some(same)){if(inp)inp.value='';thToast(`${v} موجود أصلاً في ${cur.label}`);return}
  // Late/Excuse ما تشيل الموظف من موقعه، والإضافة لموقع ما تشيله من Late/Excuse (داوم بس تأخر أو استأذن)
  const curKind=thKindOf(cur),nm={n:v};let tagged=false;
  if(curKind!=='clear')[['ind',thData],['com',thData.community]].forEach(([k,sh])=>sh&&sh.sections.forEach(s=>s.rows.forEach(x=>{if(x===cur||thKindOf(x,sh)==='clear')return;const before=x.names.length;x.names=x.names.filter(n=>!same(n));
    if(x.names.length<before){if(!tagged){thTagMove(nm,k,x,thSheet,cur);tagged=true}gone.push(x.label+(k!==thSheet?` (${TH_SH_AR[k]})`:''));if(k!==thSheet)thSetDirty(k)}})));
  cur.names.push(nm);thMark();thEdRedraw();
  if(gone.length)thToast(`${v} انشال من ${gone.join('، ')}`)}
function thEdX(si,ri,k,v){thRow(si,ri)[k]=v;thSetDirty(thSheet);thStatusNow()}
async function thSave(){
  if(!isAdmin()||!thData)return;
  const k=thSheet,mine=k==='com'?thData.community:thData;if(!mine)return;
  // توحيد الأسماء: أي اسم يعرفه البرنامج ينكتب الأول والأخير من ملف الموظف، والباقي يبقى زي ما هو
  mine.sections.forEach(s=>s.rows.forEach(x=>{x.names=x.names.map(n=>{const v=String(n.n||'').trim(),e=v&&thFindEmp(v);return {...n,n:e?thShortName(e):v}}).filter(n=>n.n)}));
  thStatus('جاري حفظ '+TH_SH_AR[k]+'...');
  let saved;
  try{
    // نجيب المحفوظ الحين ونبدّل جدول واحد بس، عشان الجدول الثاني يبقى زي ما انحفظ آخر مرة
    const g=await supabaseFetch(`/rest/v1/sm_tahdeer?day=eq.${thDayCur}&select=data`);if(!g.ok)throw new Error('HTTP '+g.status);
    const cur=(await g.json())[0]?.data||null,copy=o=>JSON.parse(JSON.stringify(o));
    if(k==='com'){saved=cur?{...cur,community:copy(mine)}:{...copy(thData),community:copy(mine)}}
    else{const {community,...ind}=thData;saved={...copy(ind),community:cur?.community?cur.community:copy(community||TH_COM_DEFAULT)}}
    const r=await supabaseFetch('/rest/v1/sm_tahdeer?on_conflict=day',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({day:thDayCur,data:saved,updated_at:new Date().toISOString()})});
    if(!r.ok)throw new Error('HTTP '+r.status);
    // اليوم الجديد: أول حفظ يكتب الجدول الثاني بنسخته المنقولة، بس يبقى معلّم «ما انحفظ» لين تحفظه أنت
    thSetDirty(k,false);thSaved[k]=true;window.v2ThMiss=null;if(!cur){thSaved[k==='com'?'ind':'com']=false}if(!thDirty)thFrom='';thStatusNow();thRender()}
  catch(e){thStatus('تعذر الحفظ: '+e.message,'bad');return}
  thSyncRecords(thDayCur,saved);
}
/* ===== التسجيل التلقائي في ملف الموظف ===== */
const TH_REC={'m-time':'M time','mtime':'M time','late':'Late','excuse':'Excuse'};
function thNorm(t){return String(t||'').replace(/\([^)]*\)/g,'').replace(/[ـ\u064B-\u0652]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').replace(/(^| )(عبد|ابو) /g,'$1$2').trim()}
/* الاسم الموحد في التحضير والتقارير: الاسم الأول والأخير من ملف الموظف */
function thShortName(e){const t=String(e?.nameAr||e?.name||'').trim().split(/\s+/).filter(Boolean);return t.length>2?t[0]+' '+t[t.length-1]:t.join(' ')}
function thFindEmp(name){
  const n=thNorm(name);if(!n)return null;const emps=state.employees||[];
  let m=emps.filter(e=>thNorm(e.nameAr)===n||thNorm(e.name).toLowerCase()===n.toLowerCase());if(m.length===1)return m[0];
  m=emps.filter(e=>thNorm(thShortName(e))===n);if(m.length===1)return m[0];
  const tk=n.split(' ');m=emps.filter(e=>{const a=thNorm(e.nameAr);return a&&tk.every(t=>a.split(' ').includes(t))});return m.length===1?m[0]:null}
/* M-Time → إجازة مرضية. يوم واحد، أو تمديد مرضية تنتهي أمس. thDays = الأيام اللي أضافها التحضير (عشان لو انشال الاسم ترجع) */
function thSyncSick(day,wantM){
  state.leaves=state.leaves||[];const out={parts:[],changed:false},prev=addDaysISO(day,-1),next=addDaysISO(day,1),added=[],undone=[];
  const manualM=id=>(state.records||[]).some(r=>r.src!=='tahdeer'&&r.employeeId===id&&r.type==='M time'&&r.date===day);
  wantM.forEach(({e})=>{
    if(state.leaves.some(l=>l.employeeId===e.id&&l.status!=='rejected'&&l.type==='sick'&&l.start<=day&&l.end>=day))return; // مسجلة أصلاً
    if(manualM(e.id))return; // فيه ملاحظة M time يدوية لنفس اليوم
    const ext=state.leaves.find(l=>l.employeeId===e.id&&l.status!=='rejected'&&l.type==='sick'&&l.end===prev);
    if(ext){ext.end=day;ext.thDays=[...(ext.thDays||[]),day];added.push(`${e.nameAr||e.name} (تمددت)`)}
    else{state.leaves.push({id:crypto.randomUUID(),employeeId:e.id,start:day,end:day,type:'sick',note:'من التحضير',balanceDaysCharged:0,thDays:[day]});added.push(e.nameAr||e.name)}
  });
  // اللي انشال من M-Time: نرجّع اليوم اللي أضافه التحضير بس
  state.leaves.slice().forEach(l=>{if(l.type!=='sick'||!(l.thDays||[]).includes(day)||wantM.some(w=>w.e.id===l.employeeId))return;
    l.thDays=l.thDays.filter(d=>d!==day);const e=(state.employees||[]).find(x=>x.id===l.employeeId);undone.push(e?.nameAr||e?.name||'');
    if(l.start===day&&l.end===day)state.leaves=state.leaves.filter(x=>x!==l);else if(l.end===day)l.end=prev;else if(l.start===day)l.start=next});
  if(added.length)out.parts.push('انسجلت مرضية (M time): '+added.join('، '));
  if(undone.length)out.parts.push('انشال يوم المرضية لـ '+undone.join('، '));
  out.changed=!!(added.length||undone.length);return out;
}
function thSyncRecords(day,data=thData){
  if(!Array.isArray(state.records))state.records=[];
  const want=[],unknown=[];
  thAllSheets(data).forEach(sh=>sh.sections.forEach(s=>s.rows.forEach(x=>{const type=TH_REC[String(x.label).toLowerCase().replace(/\s+/g,'')];if(!type)return;
    x.names.forEach(nm=>{const e=thFindEmp(nm.n);if(!e){unknown.push(`${nm.n} (${x.label})`);return}if(!want.some(w=>w.e.id===e.id&&w.type===type))want.push({e,type})})})));
  // M-Time ما ينسجل ملاحظة: ينسجل إجازة مرضية (ما تنخصم من الرصيد) عشان يطلع في التقويم. الملاحظات القديمة من التحضير لهذا اليوم تنشال
  const wantM=want.filter(w=>w.type==='M time');for(let i=want.length-1;i>=0;i--)if(want[i].type==='M time')want.splice(i,1);
  const sickMsg=thSyncSick(day,wantM);
  const auto=state.records.filter(r=>r.src==='tahdeer'&&r.date===day);
  const sickCovers=id=>(state.leaves||[]).some(l=>l.type==='sick'&&l.employeeId===id&&l.start<=day&&l.end>=day);
  const manual=(id,type)=>state.records.some(r=>r.src!=='tahdeer'&&r.employeeId===id&&r.type===type&&r.date===day);
  // التأخير والاستئذان: لو انشال الاسم من الخانة يبقى التسجيل، والحذف يدوي من ملف الموظف
  const removed=auto.filter(r=>r.type!=='Late'&&r.type!=='Excuse'&&!want.some(w=>w.e.id===r.employeeId&&w.type===r.type));
  const add=want.filter(w=>!auto.some(r=>r.employeeId===w.e.id&&r.type===w.type)&&!manual(w.e.id,w.type)&&!(w.type==='M time'&&sickCovers(w.e.id)));
  const skipSick=want.filter(w=>w.type==='M time'&&sickCovers(w.e.id)&&!auto.some(r=>r.employeeId===w.e.id&&r.type===w.type));
  const finish=mins=>{
    if(removed.length)state.records=state.records.filter(r=>!removed.includes(r));
    add.forEach((w,i)=>{const m=Math.round(Number(mins?.[i])||0);const rec={id:'r_th_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),employeeId:w.e.id,type:w.type,date:day,note:`${w.type==='Late'?'تأخير':w.type==='Excuse'?'استئذان':w.type}${m>0?` ${m} دقيقة`:''}`,src:'tahdeer',createdAt:new Date().toISOString()};if(m>0&&w.type!=='M time')rec.minutes=m;state.records.push(rec)});
    if(add.length||removed.length||sickMsg.changed){save();try{if(typeof renderAll==='function')renderAll()}catch{}}
    const parts=[...sickMsg.parts];if(add.length)parts.push(`انسجل في ملف الموظف: ${add.map(w=>`${w.e.nameAr||w.e.name} (${w.type})`).join('، ')}`);if(removed.length)parts.push(`انشال ${removed.length} من التسجيل التلقائي`);if(skipSick.length)parts.push(`ما انسجل M time لـ ${skipSick.map(w=>w.e.nameAr||w.e.name).join('، ')} لأن عنده إجازة مرضية مسجلة`);
    if(unknown.length)alert('ما قدرت أعرف هالأسماء في قائمة الموظفين، فما انسجلت في ملفاتهم:\n'+unknown.join('\n')+'\n\nاختر الاسم من القائمة في الخانة واحفظ مرة ثانية.');
    if(parts.length)thToast(parts.join(' · '));
    try{thCheckLTime(day,data)}catch(e){console.warn(e)}
  };
  const needMin=add.filter(w=>w.type!=='M time');
  if(!needMin.length){finish([]);return}
  let m=document.getElementById('thMinModal');if(!m){m=document.createElement('div');m.id='thMinModal';m.className='modal';document.body.appendChild(m)}
  m.innerHTML=`<div class="sheet th-ed"><h3>مدة التأخير والاستئذان</h3><p class="th-hint">بينسجلون في ملفاتهم بتاريخ ${thDayLabel(day)}. اكتب المدة بالدقائق عشان سلّم الانضباط يحسب صح، أو خلها فاضية.</p>
    <div class="th-ed-list">${add.map((w,i)=>w.type==='M time'?'':`<label class="th-min-row"><span><b>${esc(w.e.nameAr||w.e.name)}</b> · ${w.type==='Late'?'تأخير':'استئذان'}</span><input type="number" min="1" step="1" inputmode="numeric" placeholder="دقائق" data-i="${i}"></label>`).join('')}</div>
    <div class="th-ed-foot"><button type="button" class="secondary" id="thMinSkip">تخطي (بدون مدة)</button><button type="button" class="primary" id="thMinOk">تسجيل</button></div></div>`;
  m.classList.add('show');
  const done=withVals=>{const v=[];if(withVals)m.querySelectorAll('input[data-i]').forEach(i=>v[+i.dataset.i]=i.value);m.classList.remove('show');finish(v)};
  m.querySelector('#thMinOk').onclick=()=>done(true);m.querySelector('#thMinSkip').onclick=()=>done(false);
}
/* ===== L-Time بدون إجازة مسجلة: يسأل سنوية / Unplanned / تجاهل ===== */
function thCheckLTime(day,data=thData){
  const ign=JSON.parse(localStorage.getItem('thLtIgnore:'+day)||'[]'),seen=new Set(),list=[];
  thAllSheets(data).forEach(sh=>sh.sections.forEach(s=>s.rows.forEach(x=>{if(String(x.label).toLowerCase().replace(/\s+/g,'')!=='l-time')return;
    x.names.forEach(nm=>{const e=thFindEmp(nm.n);if(!e||seen.has(e.id)||ign.includes(e.id))return;seen.add(e.id);
      if((state.leaves||[]).some(l=>String(l.employeeId)===String(e.id)&&l.status!=='rejected'&&l.start<=day&&l.end>=day))return;list.push(e)})})));
  if(!list.length)return;
  let m=document.getElementById('thLtModal');if(!m){m=document.createElement('div');m.id='thLtModal';m.className='modal';document.body.appendChild(m)}
  m.innerHTML=`<div class="sheet th-ed"><h3>L-Time بدون إجازة مسجلة</h3><p class="th-hint">هالأسماء في L-Time يوم ${thDayLabel(day)} وما لهم إجازة مسجلة. اختر وش تبغى تسجل لكل واحد. الإجازة يوم واحد، ولو كان في إجازة أمس بنفس النوع تتمدد يوم.</p>
    <div class="th-ed-list">${list.map((e,i)=>`<div class="th-lt-row"><b>${esc(e.nameAr||e.name)}</b><span class="th-lt-opts">${[['annual','سنوية'],['unplanned','Unplanned'],['skip','تجاهل']].map(([v,l],k)=>`<label><input type="radio" name="thlt${i}" value="${v}" ${k===0?'checked':''}> ${l}</label>`).join('')}</span></div>`).join('')}</div>
    <div class="th-ed-foot"><button type="button" class="secondary" id="thLtLater">بعدين</button><button type="button" class="primary" id="thLtOk">تسجيل</button></div></div>`;
  m.classList.add('show');
  m.querySelector('#thLtLater').onclick=()=>m.classList.remove('show');
  m.querySelector('#thLtOk').onclick=()=>{
    const done=[],skipped=[],prev=addDaysISO(day,-1),cy=new Date().getFullYear(),fut=Number(day.slice(0,4))>cy;
    list.forEach((e,i)=>{const v=m.querySelector(`input[name="thlt${i}"]:checked`)?.value||'skip';
      if(v==='skip'){skipped.push(e.id);return}
      const type=v==='unplanned'?'unplanned':undefined;
      const ext=(state.leaves||[]).find(l=>String(l.employeeId)===String(e.id)&&l.end===prev&&(l.type||undefined)===type&&l.status!=='rejected');
      if(ext){ext.end=day;if(fut&&Number(ext.pendingChargeYear)===Number(day.slice(0,4)))ext.pendingChargeDays=(Number(ext.pendingChargeDays)||0)+1;else if(fut){ext.pendingChargeYear=Number(day.slice(0,4));ext.pendingChargeDays=1}else{ext.balanceDaysCharged=(Number(ext.balanceDaysCharged)||0)+1;e.leaveBalance=(Number(e.leaveBalance)||0)-1}}
      else{state.leaves.push({id:crypto.randomUUID(),employeeId:e.id,start:day,end:day,type,note:'من التحضير',balanceDaysCharged:fut?0:1,...(fut?{pendingChargeYear:Number(day.slice(0,4)),pendingChargeDays:1}:{})});if(!fut)e.leaveBalance=(Number(e.leaveBalance)||0)-1}
      done.push(`${e.nameAr||e.name} (${type?'Unplanned':'سنوية'}${ext?' · تمددت':''})`)});
    if(skipped.length)localStorage.setItem('thLtIgnore:'+day,JSON.stringify([...ign,...skipped]));
    m.classList.remove('show');
    if(done.length){save();try{if(typeof renderAll==='function')renderAll()}catch{}thToast('انسجلت إجازة: '+done.join('، '))}
  };
}
/* ===== أرشيف التحضير: وين كان الموظف كل يوم ===== */
function thArchive(){
  if(!isAdmin())return;
  let m=document.getElementById('thArcModal');
  if(!m){m=document.createElement('div');m.id='thArcModal';m.className='modal';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('show')})}
  const emps=[...(state.employees||[])].sort((a,b)=>String(a.nameAr||a.name).localeCompare(String(b.nameAr||b.name),'ar'));
  const prev=m.dataset.emp||'',mo=m.dataset.mo||(thDayCur||todayISO()).slice(0,7);
  m.innerHTML=`<div class="sheet th-arc"><div class="th-arc-head"><h3>أرشيف التحضير</h3><button type="button" class="secondary" onclick="document.getElementById('thArcModal').classList.remove('show')">إغلاق</button></div>
    <div class="th-arc-bar"><label>الموظف<select id="thArcEmp" onchange="thArcRun()"><option value="">اختر موظف</option>${emps.map(e=>`<option value="${esc(e.id)}" ${e.id===prev?'selected':''}>${esc(e.nameAr||e.name)}</option>`).join('')}</select></label>
    <label>الشهر<input type="month" id="thArcMo" value="${mo}" onchange="thArcRun()"></label></div>
    <div id="thArcOut"><div class="empty">اختر موظف عشان يطلع لك وين كان كل يوم</div></div></div>`;
  m.classList.add('show');if(prev)thArcRun();
}
async function thArcRun(){
  const m=document.getElementById('thArcModal'),id=document.getElementById('thArcEmp').value,mo=document.getElementById('thArcMo').value,out=document.getElementById('thArcOut');
  m.dataset.emp=id;m.dataset.mo=mo;if(!id||!mo){out.innerHTML='<div class="empty">اختر موظف عشان يطلع لك وين كان كل يوم</div>';return}
  const from=mo+'-01',last=new Date(+mo.slice(0,4),+mo.slice(5,7),0).getDate(),to=`${mo}-${String(last).padStart(2,'0')}`,seq=(thArcRun.seq=(thArcRun.seq||0)+1);
  out.innerHTML='<div class="empty">جاري التحميل...</div>';
  let rows=[];try{const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${from}&day=lte.${to}&select=day,data&order=day.desc`);if(!r.ok)throw new Error('HTTP '+r.status);rows=await r.json()}
  catch(e){out.innerHTML=`<div class="empty">تعذر التحميل: ${esc(e.message)}</div>`;return}
  if(seq!==thArcRun.seq)return;
  const cache=new Map(),who=n=>{if(!cache.has(n))cache.set(n,thFindEmp(n)?.id||null);return cache.get(n)};
  const days=rows.map(({day,data})=>{const at=[];[[data,'الصناعية'],[data?.community,'السكن']].forEach(([sh,lab])=>sh&&(sh.sections||[]).forEach(s=>s.rows.forEach(x=>x.names.forEach(n=>{if(who(n.n)===id)at.push({label:x.label,lead:!!n.lead,sheet:lab})}))));return {day,at}});
  const cnt=new Map();days.forEach(d=>d.at.forEach(a=>cnt.set(a.label,(cnt.get(a.label)||0)+1)));
  const dn=n=>n===1?'يوم':n===2?'يومين':n+(n<=10?' أيام':' يوم');
  const saved=new Map(days.map(d=>[d.day,d])),today=todayISO(),list=[];
  for(let d=last;d>=1;d--){const day=`${mo}-${String(d).padStart(2,'0')}`;if(day>today||day<COV_START)continue;list.push(saved.get(day)||{day,none:true})}
  const sum=[...cnt].sort((a,b)=>b[1]-a[1]).map(([l,n])=>`<span class="th-arc-chip"><b>${esc(l)}</b> · ${dn(n)}</span>`).join('');
  out.innerHTML=`<div class="th-arc-sum">${sum||'<span class="th-hint">ما ظهر في أي تحضير محفوظ هذا الشهر</span>'}</div>
    <div class="th-arc-list">${list.length?list.map(d=>`<div class="th-arc-row${d.none?' none':''}"><span class="th-arc-day">${thDayLabel(d.day)}</span><span class="th-arc-at">${d.none?'ما فيه تحضير':d.at.length?d.at.map(a=>`${esc(a.label)}${a.lead?' <em>ليدر</em>':''} <small>${a.sheet}</small>`).join(' · '):'<span class="th-arc-miss">غير موجود في التحضير</span>'}</span>${d.none?'':`<button type="button" class="th-arc-open" onclick="document.getElementById('thArcModal').classList.remove('show');thLoad('${d.day}')">فتح</button>`}</div>`).join(''):'<div class="empty">ما فيه أيام في هذا الشهر للحين</div>'}</div>`;
}
async function thCopy(){
  if(!thData)return;const com=thSheet==='com';
  const html=`<p dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-weight:bold">${com?'Community Attendance':'تحضير يوم'} ${com?`${thDayCur.slice(5,7)}/${thDayCur.slice(8,10)}/${thDayCur.slice(0,4)}`:thDayLabel(thDayCur)}</p>`+thSheetHTML(false);
  const sh=thCur(),text=`${com?'Community Attendance':'تحضير يوم'} ${thDayLabel(thDayCur)}\n`+sh.sections.map(s=>(s.head||'')+'\n'+s.rows.map(x=>`${x.label}: ${x.names.map(n=>n.n).join(' - ')}${x.x?' | '+x.x:''}${x.x2?' | '+x.x2:''}`).join('\n')).join('\n\n');
  const doc=`<html><head><meta charset="utf-8"></head><body>${html}</body></html>`;
  try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([doc],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);thToast('انسخ الجدول. الصقه في إيميل جديد من Outlook')}
  catch{const d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;top:0';d.innerHTML=html;document.body.appendChild(d);
    const rg=document.createRange();rg.selectNodeContents(d);const sel=getSelection();sel.removeAllRanges();sel.addRange(rg);
    let ok=false;try{ok=document.execCommand('copy')}catch{}sel.removeAllRanges();d.remove();thToast(ok?'انسخ الجدول. الصقه في إيميل جديد من Outlook':'تعذر النسخ التلقائي. حدد الجدول وانسخه يدوي')}
}
function thToast(t){let e=document.getElementById('thToast');if(!e){e=document.createElement('div');e.id='thToast';e.className='th-toast';document.body.appendChild(e)}e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),t.length>80?8000:4000)}
{const _sv=window.showView;window.showView=function(id){const r=_sv.apply(this,arguments);if(id==='tahdeerView'&&(!thData||!thDayCur))thLoad(todayISO());return r}}
window.addEventListener('beforeunload',e=>{if(thDirty){e.preventDefault();e.returnValue=''}});

// ==================== التغطية من التحضير اليومي (من 30/12/2026) ====================
const COV_START='2026-12-30';
let covSeq=0;
function covKind(label){if(/^Patrol/i.test(label))return 'p';if(/^(STN|Ind\.?\s*Visitor|Comm\.?\s*Visitor|SCC|RORO)/i.test(label))return 'g';return ''}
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
    rows.forEach(({day,data})=>[data,data?.community].filter(Boolean).flatMap(sh=>sh.sections||[]).forEach(s=>s.rows.forEach(x=>{const k=covKind(x.label);if(!k)return;
      const b=agg[k][x.label]||(agg[k][x.label]={});
      (x.names||[]).forEach(n=>{const raw=String(n.n||'').trim();if(!raw)return;const e=thFindEmp(raw),nm=e?thShortName(e):raw;const o=b[nm]||(b[nm]={days:0,last:'',lead:false,seen:new Set()});if(o.seen.has(day)){if(n.lead)o.lead=true;return}o.seen.add(day);o.days++;if(day>o.last)o.last=day;if(n.lead)o.lead=true})})));
    const order=lbl=>{const m=/(\d+)/.exec(lbl);return [covKind(lbl)==='g'&&!/^STN/i.test(lbl)?1:0,m?Number(m[1]):999,lbl]};
    const card=([loc,emp])=>{const list=Object.entries(emp).sort((a,b)=>b[1].days-a[1].days||a[0].localeCompare(b[0],'ar'));
      return `<div class="coverage-card"><h4>${esc(loc)}</h4>${list.map(([n,o])=>`<div class="coverage-row"><span class="cov-name${o.lead?' cov-lead':''}">${esc(n)}<small>آخر مرة ${fmtDate(o.last)}</small></span><span class="cov-count">${o.days===1?'يوم':o.days===2?'يومين':o.days+(o.days<=10?' أيام':' يوم')}</span></div>`).join('')||'<div class="empty">لا يوجد</div>'}</div>`};
    const draw=(box,obj,empty)=>{const e=Object.entries(obj).sort((a,b)=>{const x=order(a[0]),y=order(b[0]);return x[0]-y[0]||x[1]-y[1]||String(x[2]).localeCompare(y[2])});box.innerHTML=e.length?e.map(card).join(''):`<div class="empty">${empty}</div>`};
    const none=to<COV_START?'الفترة هذي قبل بداية التحضير اليومي (30/12/2026). شوف قسم «من التوزيع الشهري» تحت.':'ما فيه تحضير محفوظ في هذي الفترة';
    draw(gB,agg.g,none);draw(pB,agg.p,none);
    if(st)st.textContent=rows.length?`${rows.length===1?'يوم واحد محفوظ':rows.length===2?'يومين محفوظين':rows.length+(rows.length<=10?' أيام محفوظة':' يوم محفوظ')} · من ${fmtDate(rows[0].day)} إلى ${fmtDate(rows[rows.length-1].day)}`:'';
  };
}
