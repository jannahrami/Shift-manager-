// ==================== مؤشر الاعتمادية — كرت في ملف الموظف (للأدمن) ====================
// من التحضير اليومي (sm_tahdeer، من 30/12/2026). لكل يوم الموظف موجود فيه:
//   ما ينحسب: L-Time · P-Time (إجازة مستحقة) · Day off · Course · Training
//   غير نظيف: Late · Excuse · M-Time · Z-Time · X-Time
//   نظيف: في موقع عمل وما هو في أي خانة من اللي فوق، وما عليه سجل تأخير/استئذان/M time/X/Z ولا مرضية في نفس اليوم
// المؤشر: يبدأ 100، ويخصم عن كل يوم غير نظيف (أعلى خصم في اليوم): Late −3 · M-Time −3 · Excuse −2 · X/Z-Time −5. أقل من 10 أيام = «بيانات قليلة».
const RL_SKIP=/^(L-Time|P-Time|Day off|Course|Training)$/i;
const RL_DIRTY=/^(Late|Excuse|M-Time|Z-Time|X-Time)$/i;
const RL_MIN=10;
const RL_W={Late:3,M:3,Excuse:2,X:5,Z:5};
const rlDed=ks=>Math.max(0,...ks.map(k=>RL_W[k]||0));
const RL_TH_START='2026-12-30'; // أول يوم في التحضير اليومي
const rlCache={};
let rlYearSel=null;
async function rlLoad(year){
  const c=rlCache[year];if(c&&Date.now()-c.t<60000)return c.rows;
  const to=`${year}-12-31`<todayISO()?`${year}-12-31`:todayISO();
  const r=await supabaseFetch(`/rest/v1/sm_tahdeer?day=gte.${year}-01-01&day=lte.${to}&select=day,data&order=day.asc`);
  if(!r.ok)throw new Error('HTTP '+r.status);
  const rows=await r.json();rlCache[year]={t:Date.now(),rows};return rows;
}
/* حساب موظف من صفوف التحضير */
function rlCompute(empId,rows,year){
  const out={days:0,clean:0,skip:0,ded:0,by:{},sched:0,year:year||null};
  const recT={'Late':'Late','Excuse':'Excuse','M time':'M','X-Time':'X','Z-Time':'Z'};
  const recs=(state.records||[]).filter(r=>r.employeeId===empId&&recT[r.type]),sick=(state.leaves||[]).filter(l=>l.employeeId===empId&&l.type==='sick');
  rows.forEach(({day,data})=>{
    const labels=[];
    [data,data?.community].filter(Boolean).forEach(sh=>(sh.sections||[]).forEach(s=>(s.rows||[]).forEach(x=>{
      if((x.names||[]).some(n=>{const e=typeof thFindEmp==='function'?thFindEmp(n.n):null;return e&&e.id===empId}))labels.push(String(x.label||'').trim())})));
    if(!labels.length)return;
    // سجلات نفس اليوم (تأخير/استئذان انسجل وبعدين انشال من الخانة، أو مرضية) تخلي اليوم غير نظيف
    recs.filter(r=>r.date===day).forEach(r=>{const k=recT[r.type];if(!labels.some(l=>l.replace(/-Time$/i,'').toLowerCase()===k.toLowerCase()))labels.push(k==='M'||k==='X'||k==='Z'?k+'-Time':k)});
    if(sick.some(l=>l.start<=day&&l.end>=day)&&!labels.some(l=>/^M-Time$/i.test(l)))labels.push('M-Time');
    const dirty=labels.filter(l=>RL_DIRTY.test(l)),post=labels.filter(l=>!RL_DIRTY.test(l)&&!RL_SKIP.test(l));
    if(dirty.length){out.days++;const ks=[...new Set(dirty.map(l=>l.replace(/-Time$/i,'')))];ks.forEach(k=>out.by[k]=(out.by[k]||0)+1);out.ded+=rlDed(ks)}
    else if(post.length){out.days++;out.clean++}
    else out.skip++;
  });
  // قبل بداية التحضير (30/12/2026): أيام الدوام من جدول مناوبات القروب، والسجلات والإجازات
  if(out.year&&out.year<2027&&typeof groupShiftForDate==='function'){
    const other=(state.leaves||[]).filter(l=>l.employeeId===empId&&l.type!=='sick');
    const last=`${out.year}-12-31`<todayISO()?`${out.year}-12-31`:todayISO();
    for(let d=`${out.year}-01-01`;d<=last&&d<RL_TH_START;d=addDaysISO(d,1)){
      const dr=[...new Set(recs.filter(r=>r.date===d).map(r=>recT[r.type]))];
      if(!dr.includes('M')&&sick.some(l=>l.start<=d&&l.end>=d))dr.push('M');
      if(dr.length){out.days++;out.sched++;dr.forEach(k=>out.by[k]=(out.by[k]||0)+1);out.ded+=rlDed(dr);continue}
      if(groupShiftForDate(d).code==='OFF')continue;
      if(other.some(l=>l.start<=d&&l.end>=d)){out.skip++;continue}
      out.days++;out.clean++;out.sched++;
    }
  }
  out.pct=out.days?Math.max(0,100-out.ded):null;
  return out;
}
function rlColor(p){return p>=90?'g':p>=70?'y':'r'}
async function rlRenderProfile(){
  const side=document.querySelector('#employeeProfileView .pf-side');if(!side)return;
  let box=document.getElementById('pfSideRel');
  if(!isAdmin()){if(box)box.remove();return}
  if(!box){box=document.createElement('div');box.className='section';box.id='pfSideRel';const sc=document.getElementById('pfSideScore');if(sc)sc.after(box);else side.prepend(box)}
  const id=typeof selectedEmployeeId!=='undefined'?selectedEmployeeId:null;if(!id){box.innerHTML='';return}
  const cy=+todayISO().slice(0,4),year=rlYearSel||cy,years=[cy,cy-1].filter(y=>y>=2026);
  const head=`<div class="pf-ph"><h3>الاعتمادية</h3>${years.length>1?`<select class="rl-ysel" onchange="rlYearSel=+this.value;rlRenderProfile()">${years.map(y=>`<option value="${y}" ${y===year?'selected':''}>${y}</option>`).join('')}</select>`:`<span class="rl-yl">${year}</span>`}</div>`;
  box.innerHTML=head+'<div class="pf-body"><div class="rl-none">جاري الحساب...</div></div>';
  try{
    const rows=await rlLoad(year);if(selectedEmployeeId!==id)return;
    const R=rlCompute(id,rows,year);
    let body;
    if(!R.days)body='<div class="rl-none">ما فيه أيام محسوبة له في هذي السنة</div>';
    else{
      const det=Object.entries(R.by).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span class="rl-tag"><bdi>${esc(k.length===1?k+"-Time":k)}</bdi> ${n} · <bdi dir="ltr">−${n*(RL_W[k]||0)}</bdi></span>`).join('');
      body=`<div class="rl-fig"><b class="rl-n rl-${R.days<RL_MIN?'n0':rlColor(R.pct)}"><bdi dir="ltr">${R.pct}</bdi><small class="rl-of">/100</small></b><div class="rl-bar"><i class="rl-${R.days<RL_MIN?'n0':rlColor(R.pct)}" style="width:${R.pct}%"></i></div></div>
        <div class="rl-sub">${R.days-R.clean?`<b class="rl-bad">${R.days-R.clean} يوم غير نظيف</b> من ${R.days} · `:''}${R.clean} يوم نظيف${R.skip?` · ${R.skip} إجازة/دورة ما انحسبت`:''}</div>
        ${det?`<div class="rl-tags">${det}</div>`:'<div class="rl-ok">ولا يوم عليه تأخير أو استئذان أو غياب</div>'}
        ${R.sched?`<div class="rl-src">${R.sched} يوم محسوبة من جدول مناوبات القروب والسجلات (قبل بداية التحضير 30/12/2026)، والباقي من التحضير</div>`:''}
        ${R.days<RL_MIN?`<div class="rl-few">بيانات قليلة (أقل من ${RL_MIN} أيام) · تصير أدق مع الأيام</div>`:''}`;
    }
    box.innerHTML=head+`<div class="pf-body">${body}<details class="rl-how"><summary>كيف تنحسب؟</summary><p>قبل 30/12/2026: أيام الدوام من جدول مناوبات القروب بدون الأوف، ولا تنحسب أيام الإجازات، واليوم غير نظيف لو عليه سجل Late / Excuse / M time / X-Time أو مرضية. من 30/12/2026: من التحضير اليومي. اليوم النظيف: في موقع عمل بدون Late / Excuse / M-Time / Z-Time / X-Time. ما ينحسب: L-Time و P-Time و Day off و Course و Training. المؤشر يبدأ 100، وينخصم عن كل يوم غير نظيف: Late −3 · M-Time −3 · Excuse −2 · X-Time / Z-Time −5 (لو اليوم فيه أكثر من حالة ينخصم الأعلى بس). الألوان: 90 وفوق أخضر · 70–89 أصفر · تحت 70 أحمر.</p></details></div>`;
  }catch(e){box.innerHTML=head+`<div class="pf-body"><div class="rl-none">تعذر الحساب: ${esc(e.message||e)}</div></div>`}
}
{const s=document.createElement('style');s.textContent=`
#pfSideRel .pf-ph{display:flex;align-items:center;justify-content:space-between;gap:8px}
#pfSideRel .rl-ysel{font:inherit;font-size:12px;padding:2px 6px;border-radius:8px}#pfSideRel .rl-yl{font-size:12px;color:var(--t3,#8a96a8)}
#pfSideRel .rl-fig{display:flex;align-items:center;gap:12px;margin:2px 0 4px}
#pfSideRel .rl-n{font-size:30px;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums}
#pfSideRel .rl-bar{flex:1;height:8px;border-radius:6px;background:var(--line,#e6eaf0);overflow:hidden}#pfSideRel .rl-bar i{display:block;height:100%;border-radius:6px}
#pfSideRel .rl-g{color:#2f7d55}#pfSideRel i.rl-g{background:#3f9a6b}#pfSideRel b.rl-y{color:#8f5c14}#pfSideRel i.rl-y{background:#d9a441}
#pfSideRel b.rl-r{color:#b3263a}#pfSideRel i.rl-r{background:#d1495b}#pfSideRel b.rl-n0{color:var(--t3,#8a96a8)}#pfSideRel i.rl-n0{background:#b8c2cf}
#pfSideRel .rl-src{font-size:11.5px;color:var(--t3,#8a96a8);margin-top:8px;line-height:1.6}#pfSideRel .rl-of{font-size:13px;font-weight:500;color:var(--t3,#8a96a8);margin-inline-start:2px}#pfSideRel .rl-bad{color:#9b1f31;font-weight:600}#pfSideRel .rl-sub{font-size:12px;color:var(--t2,#5d6b80)}
#pfSideRel .rl-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#pfSideRel .rl-tag{font-size:11.5px;background:#f8e1e4;color:#9b1f31;border-radius:6px;padding:1px 7px}
#pfSideRel .rl-ok{font-size:12px;color:#2f7d55;margin-top:6px}#pfSideRel .rl-few{font-size:11.5px;color:#8f5c14;background:#fbf1dc;border-radius:8px;padding:4px 8px;margin-top:8px}
#pfSideRel .rl-none{font-size:12.5px;color:var(--t3,#8a96a8)}#pfSideRel .rl-how{margin-top:10px;font-size:12px;color:var(--t2,#5d6b80)}#pfSideRel .rl-how summary{cursor:pointer}#pfSideRel .rl-how p{margin:6px 0 0;line-height:1.7}`;document.head.appendChild(s)}
{const _r=window.renderEmployeeProfile;if(_r)window.renderEmployeeProfile=function(){const v=_r.apply(this,arguments);try{rlRenderProfile()}catch(e){console.warn(e)}return v}}
