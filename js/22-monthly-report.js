// ==================== تقرير الموظف لفترة يختارها (English, A4, طباعة / PDF) — للأدمن بس ====================
const MR_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MR_ROLE={chief:'Shift Chief',assistant:'Assistant Shift Chief',community:'Community Group Leader',clerk:'Shift Clerk',scc:'SCC',visitor:'Ind. Visitor',commVisitor:'Comm. Visitor',leader:'Leader',officer:'Officer',patrol:'Patrol',flex:'Flex'};
function mrOpen(id){
  if(!isAdmin())return;
  let m=document.getElementById('mrModal');
  if(!m){m=document.createElement('div');m.id='mrModal';m.className='modal';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('show')})}
  const e=state.employees.find(x=>x.id===id);if(!e)return;
  m.innerHTML=`<div class="sheet mr-sheet"><h3>تقرير الموظف · ${esc(e.nameAr||e.name)}</h3>
    <div class="mr-quick">${[['m0','هذا الشهر'],['m1','الشهر اللي راح'],['q','آخر 3 شهور'],['ytd','من أول السنة'],['y','السنة كاملة']].map(([k,l])=>`<button type="button" class="secondary" data-k="${k}" onclick="mrQuick('${k}')">${l}</button>`).join('')}</div>
    <div class="mr-range"><label class="small-note">من<input type="date" id="mrFrom"></label><label class="small-note">إلى<input type="date" id="mrTo"></label></div>
    <p class="small-note">صفحة A4 بالإنجليزي. من نافذة الطباعة اختر «Save as PDF» عشان تحفظه.</p>
    <div class="form-actions"><button class="primary" onclick="mrPrint('${id}')">طباعة / حفظ PDF</button><button class="secondary" onclick="document.getElementById('mrModal').classList.remove('show')">إلغاء</button></div></div>`;
  mrQuick('m0');
  m.classList.add('show');
}
function mrQuick(k){
  const t=todayISO(),y=+t.slice(0,4),mo=+t.slice(5,7),me=(yy,mm)=>{const d=new Date(yy,mm,0);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`},ms=(yy,mm)=>{const d=new Date(yy,mm-1,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`};
  const r={m0:[ms(y,mo),me(y,mo)],m1:[ms(y,mo-1),me(y,mo-1)],q:[ms(y,mo-2),me(y,mo)],ytd:[`${y}-01-01`,t],y:[`${y}-01-01`,`${y}-12-31`]}[k];
  document.getElementById('mrFrom').value=r[0];document.getElementById('mrTo').value=r[1];
  document.querySelectorAll('#mrModal .mr-quick button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
}
async function mrPrint(id){
  const from=document.getElementById('mrFrom').value,to=document.getElementById('mrTo').value;
  if(!from||!to||from>to){alert('اختر فترة صحيحة: «من» قبل «إلى»');return}
  const w=window.open('','_blank');if(!w){alert('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة وجرب مرة ثانية');return}
  w.document.write('<p style="font-family:Arial;padding:24px">Preparing report…</p>');
  const e=state.employees.find(x=>x.id===id);
  const H=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fd=d=>{const [yy,mm,dd]=String(d).split('-');return `${dd} ${MR_MONTHS[+mm-1].slice(0,3)} ${yy}`};
  const enT=t=>{if(typeof HL_BLOCKS!=='undefined')for(const [,cols] of HL_BLOCKS)for(const [h,m] of cols)if((m.a||[]).includes(t)||(m.r||[]).includes(t))return h;return t};
  const hm=m=>!m?'—':m<60?`${m}m`:`${Math.floor(m/60)}h${m%60?` ${m%60}m`:''}`;
  const col=s=>s>=90?'#1f7a4d':s>=75?'#a86a0c':'#b3263a';
  const P=scPeriod(id,from,to);
  const fm=from.slice(0,7),tm=to.slice(0,7),whole=from.endsWith('-01')&&to===(()=>{const d=new Date(+tm.slice(0,4),+tm.slice(5,7),0);return `${tm}-${String(d.getDate()).padStart(2,'0')}`})();
  const title=whole&&fm===tm?`${MR_MONTHS[+fm.slice(5,7)-1]} ${fm.slice(0,4)}`:`${fd(from)} → ${fd(to)}`;
  const mlist=[];for(let d=new Date(+fm.slice(0,4),+fm.slice(5,7)-1,1);;d.setMonth(d.getMonth()+1)){const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;if(k>tm||k>todayISO().slice(0,7))break;mlist.push(k)}
  const strip=mlist.length>1?mlist.map(k=>{const M=scMonth(id,k);return `<span class="mo"><small>${MR_MONTHS[+k.slice(5,7)-1].slice(0,3)}${mlist.some(x=>x.slice(0,4)!==k.slice(0,4))?' '+k.slice(2,4):''}</small><b style="color:${col(M.disc)}">${M.disc}</b>${M.ach?`<i>+${M.ach}</i>`:''}</span>`}).join(''):'';
  const recs=(state.records||[]).filter(r=>r.employeeId===id&&r.date>=from&&r.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  const achs=(state.achievements||[]).filter(a=>a.employeeId===id&&a.date>=from&&a.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  const cnt=t=>recs.filter(r=>r.type===t),sum=a=>a.reduce((n,r)=>n+(Number(r.minutes)||0),0);
  const leaves=(state.leaves||[]).filter(l=>String(l.employeeId)===String(id)&&l.start<=to&&l.end>=from).sort((a,b)=>a.start.localeCompare(b.start));
  const sickDays=leaves.filter(l=>l.type==='sick').reduce((n,l)=>n+(typeof sickDaysIn==='function'?sickDaysIn(l,from,to):0),0);
  // أماكنه من التحضير
  let posts=[],tahdeerDays=0;
  try{const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${from}&day=lte.${to}&select=day,data`);if(r.ok){const rows=await r.json();tahdeerDays=rows.length;const c=new Map();
    rows.forEach(({data})=>[data,data?.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>s.rows.forEach(x=>x.names.forEach(n=>{if(thFindEmp(n.n)?.id===id)c.set(x.label,(c.get(x.label)||0)+1)})))));
    posts=[...c].sort((a,b)=>b[1]-a[1])}}catch{}
  const tc=t=>{const a=cnt(t);if(!a.length)return '0';const nt=a.filter(r=>!(Number(r.minutes)>0)).length,m=sum(a);return `${a.length} ×${m?' · '+hm(m):''}${m&&nt?` (${nt} no time)`:''}`};
  const att=[['Late',tc('Late')],['Excuse',tc('Excuse')],['M time / sick days',String(cnt('M time').length+sickDays)],['X-Time',String(cnt('X-Time').length)],['Z-Time',String(cnt('Z-Time').length)],['Remove From Duty',String(cnt('Remove From Duty').length)],['Unplanned leave',String(cnt('Unplan Vacation').length+leaves.filter(l=>l.type==='unplanned'&&l.start>=from&&l.start<=to).length)]];
  const log=[...recs.map(r=>({d:r.date,t:r.type,n:[r.minutes?hm(Number(r.minutes)):'',r.note||''].filter(Boolean).join(' · ')})),...achs.map(a=>({d:a.date,t:a.type,n:a.note||'',ach:1}))].sort((a,b)=>a.d.localeCompare(b.d));
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${H(e.name)} — ${title}</title><style>
  @page{size:A4;margin:14mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,Helvetica,sans-serif;color:#1a2233;font-size:11.5px;margin:0}
  .top{background:#1f3864;color:#fff;padding:14px 18px;border-radius:6px;display:flex;justify-content:space-between;align-items:flex-end}
  .top h1{margin:0;font-size:19px}.top .sub{opacity:.85;margin-top:4px;font-size:12px}.top .mo{text-align:right;font-size:15px;font-weight:bold}
  h2{font-size:12.5px;color:#1f3864;margin:16px 0 6px;border-bottom:2px solid #1f3864;padding-bottom:3px;text-transform:none}
  .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}.kpi{border:1px solid #d5dbe5;border-radius:6px;padding:10px 12px}
  .kpi span{display:block;color:#5d6b80;font-size:11px}.kpi b{font-size:24px}
  table{width:100%;border-collapse:collapse;table-layout:fixed}td.num{width:40%;overflow-wrap:anywhere}td.dates{width:64%;white-space:normal}td,th{border:1px solid #d5dbe5;padding:5px 8px;text-align:left;vertical-align:top}th{background:#eef2f8;color:#1f3864;font-weight:bold}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.neg{color:#b3263a;font-weight:bold}.pos{color:#1f7a4d;font-weight:bold}.num{text-align:right;white-space:nowrap}.muted{color:#8a94a6}
  .ar{direction:rtl;unicode-bidi:plaintext}.sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:34px}.sign div{border-top:1px solid #1a2233;padding-top:6px;color:#5d6b80}
  .note{color:#5d6b80;font-size:10.5px;margin-top:6px}.strip{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.strip .mo{border:1px solid #d5dbe5;border-radius:5px;padding:4px 8px;text-align:center;min-width:48px}.strip small{display:block;color:#5d6b80;font-size:9.5px}.strip b{font-size:13px}.strip i{font-style:normal;color:#1f7a4d;font-size:10px;margin-left:3px}tr{page-break-inside:avoid}thead{display:table-header-group}.foot{margin-top:14px;color:#8a94a6;font-size:10px;display:flex;justify-content:space-between}
  @media print{.noprint{display:none}}</style></head><body>
  <div class="top"><div><h1>${H(e.name||e.nameAr)}</h1><div class="sub">Badge #${H(e.empId)}${e.dutyRole&&MR_ROLE[e.dutyRole]?' · '+MR_ROLE[e.dutyRole]:''}${e.position?' · '+H(e.position):''}</div></div><div class="mo">Employee Report<br>${title}</div></div>
  <div class="kpis"><div class="kpi"><span>Discipline (out of 100)</span><b style="color:${col(P.disc)}">${P.disc}</b></div><div class="kpi"><span>Achievement points</span><b style="color:#1f7a4d">${P.ach?'+'+P.ach:'0'}</b></div><div class="kpi"><span>Total</span><b>${P.total}</b></div></div>${mlist.length>1?'<div class="note">Discipline is cumulative over the whole period (starts at 100)</div>':''}${strip?`<div class="strip">${strip}</div>`:''}
  <div class="two"><div><h2>Rating breakdown</h2><table><tbody>${P.items.length?P.items.map(i=>`<tr><td>${H(i.en)}</td><td class="num ${i.pts<0?'neg':'pos'}">${i.pts>0?'+':'−'}${Math.abs(i.pts)}</td></tr>`).join(''):'<tr><td class="muted">Nothing affected the rating in this period</td></tr>'}</tbody></table></div>
  <div><h2>Attendance</h2><table><tbody>${att.map(([a,b])=>`<tr><td>${a}</td><td class="num">${b}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="two"><div><h2>Leaves</h2><table><tbody>${leaves.length?leaves.map(l=>`<tr><td>${l.type==='sick'?'Sick (M time)':l.type==='unplanned'?'Unplanned':'Annual'}</td><td class="num dates">${fd(l.start)} → ${fd(l.end)}</td></tr>`).join(''):'<tr><td class="muted">No leaves in this period</td></tr>'}</tbody></table></div>
  <div><h2>Posts from daily sheet</h2><table><tbody>${posts.length?posts.map(([p,n])=>`<tr><td>${H(p)}</td><td class="num">${n} day${n>1?'s':''}</td></tr>`).join(''):`<tr><td class="muted">${tahdeerDays?'Not found in saved sheets':'No saved daily sheets in this period'}</td></tr>`}</tbody></table></div></div>
  <h2>Log</h2><table><thead><tr><th style="width:90px">Date</th><th style="width:170px">Type</th><th>Details</th></tr></thead><tbody>${log.length?log.map(r=>`<tr><td>${fd(r.d)}</td><td class="${r.ach?'pos':''}">${H(enT(r.t))}</td><td class="ar">${H(r.n)||'<span class="muted">—</span>'}</td></tr>`).join(''):'<tr><td colspan="3" class="muted">No records in this period</td></tr>'}</tbody></table>
  <div class="sign"><div>Supervisor signature</div><div>Employee signature</div></div>
  <div class="foot"><span>Shift Manager</span><span>Printed ${fd(todayISO())}</span></div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
  w.document.open();w.document.write(html);w.document.close();
  document.getElementById('mrModal')?.classList.remove('show');
}
{const _r=window.renderEmployeeProfile;if(_r)window.renderEmployeeProfile=function(){const v=_r.apply(this,arguments);try{
  const acts=document.querySelector('.pf-acts');if(acts&&isAdmin()&&!acts.querySelector('.mr-btn')&&typeof selectedEmployeeId!=='undefined'){const b=document.createElement('button');b.className='secondary mr-btn';b.textContent='تقرير الموظف';b.onclick=()=>mrOpen(selectedEmployeeId);const ref=[...acts.children].find(x=>/Counseling/.test(x.textContent));acts.insertBefore(b,ref||acts.lastElementChild)}
}catch(e){console.warn(e)}return v}}
