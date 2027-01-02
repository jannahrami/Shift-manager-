// ==================== التقييم السنوي (S / E+ / E / M) — صفحة لحالها، للأدمن ====================
// الترتيب بالمجموع السنوي من «تقييم الموظفين» (scYearFull). الدرجات بكوتا نسب لكل سنة، والتقريب لأقرب عدد
// واللي يفضل من التقريب يروح لـ E. التوزيع بالكوتا بالضبط: التعادل بالمجموع ينكسر بالانضباط ثم الاسم. تقدر تغيّر درجة أي موظف يدوي.
// الحفظ: state.appraisal[year] = {quota:{S,'E+',E,M}, over:{empId:grade}}
const AP_GRADES=['S','E+','E','M'];
const AP_DEFAULT={S:10,'E+':20,E:50,M:20};
const AP_CLS={S:'s','E+':'ep',E:'e',M:'m'};
function apYear(){const s=document.getElementById('apYear');return s?+s.value:+todayISO().slice(0,4)-1}
function apCfg(year,create){
  if(!state.appraisal||typeof state.appraisal!=='object'){if(!create)return {quota:{...AP_DEFAULT},over:{}};state.appraisal={}}
  let c=state.appraisal[year];
  if(!c){if(!create)return {quota:{...AP_DEFAULT},over:{}};c=state.appraisal[year]={quota:{...AP_DEFAULT},over:{}}}
  if(!c.quota)c.quota={...AP_DEFAULT};if(!c.over)c.over={};return c;
}
function apCounts(n,q){
  const c={S:Math.round(n*(+q.S||0)/100),'E+':Math.round(n*(+q['E+']||0)/100),M:Math.round(n*(+q.M||0)/100)};
  c.E=Math.max(0,n-c.S-c['E+']-c.M);return c;
}
function apName(e){return typeof thShortName==='function'?thShortName(e):(e.nameAr||e.name)}
/* الحساب: كل الموظفين مرتبين بالمجموع ثم الانضباط ثم الاسم، والدرجة التلقائية حسب مكانه في الترتيب (الكوتا بالضبط) */
function apCompute(year){
  const cfg=apCfg(year),rows=(state.employees||[]).map(e=>{const m=scYearFull(e.id,year);return m?{e,disc:m.disc,ach:m.ach,total:m.total,items:m.items}:null}).filter(Boolean)
    .sort((a,b)=>b.total-a.total||b.disc-a.disc||String(apName(a.e)).localeCompare(String(apName(b.e)),'ar'));
  const n=rows.length,cnt=apCounts(n,cfg.quota),cut=[cnt.S,cnt.S+cnt['E+'],cnt.S+cnt['E+']+cnt.E];
  // S / E+ / E بس للي مجموعهم فوق 100 (بالكوتا كحد أقصى)، و 100 وتحت = M (Meets the requirements)
  rows.forEach((r,i)=>{r.rank=rows.filter(x=>x.total>r.total).length+1;r.auto=r.total<=100?'M':i<cut[0]?'S':i<cut[1]?'E+':i<cut[2]?'E':'M';
    const o=cfg.over[r.e.id];r.manual=AP_GRADES.includes(o)&&o!==r.auto;r.grade=AP_GRADES.includes(o)?o:r.auto});
  const got={};AP_GRADES.forEach(g=>got[g]=rows.filter(r=>r.grade===g).length);
  return {rows,n,cnt,got,cfg};
}
function apQuota(g,v){if(!isAdmin())return;const c=apCfg(apYear(),true);c.quota[g]=Math.max(0,Math.min(100,Math.round(Number(v)||0)));save();renderAppraisal()}
function apResetQuota(){if(!isAdmin())return;const c=apCfg(apYear(),true);c.quota={...AP_DEFAULT};save();renderAppraisal()}
function apOverride(id,g){if(!isAdmin())return;const c=apCfg(apYear(),true);if(AP_GRADES.includes(g))c.over[id]=g;else delete c.over[id];save();renderAppraisal()}
function renderAppraisal(){
  const box=document.getElementById('apBox');if(!box)return;
  if(!isAdmin()){box.innerHTML='<div class="empty">التقييم السنوي للأدمن فقط</div>';return}
  const ys=document.getElementById('apYear');
  if(ys&&!ys.options.length){const cy=+todayISO().slice(0,4);[cy,cy-1,cy-2].forEach(y=>ys.add(new Option(y,y)));ys.value=+todayISO().slice(5,7)<=3?cy-1:cy}
  const year=apYear(),{rows,n,cnt,got,cfg}=apCompute(year),q=cfg.quota,sum=AP_GRADES.reduce((a,g)=>a+(+q[g]||0),0);
  document.getElementById('apQuota').innerHTML=AP_GRADES.map(g=>`<label class="ap-q"><b class="ap-g ${AP_CLS[g]}"><bdi dir="ltr">${g}</bdi></b><input type="number" min="0" max="100" value="${+q[g]||0}" onchange="apQuota('${g}',this.value)"><span>%</span></label>`).join('')
    +`<button type="button" class="secondary" onclick="apResetQuota()">الافتراضي</button>${sum!==100?`<span class="ap-warn">مجموع النسب ${sum}% (لازم 100%)</span>`:''}`;
  if(!n){box.innerHTML='<div class="empty">ما فيه بيانات لهذي السنة</div>';return}
  const over=['S','E+','E'].filter(g=>got[g]>cnt[g]);
  const sumHtml=`<div class="ap-sum">${AP_GRADES.map(g=>`<div class="ap-sum-i ${AP_CLS[g]}"><span class="ap-g ${AP_CLS[g]}"><bdi dir="ltr">${g}</bdi></span><b>${got[g]}</b><small>${g==='M'?'100 وتحت + الباقي':`الحد ${cnt[g]} · ${+q[g]||0}%`}</small></div>`).join('')}<div class="ap-sum-i"><span>الموظفين</span><b>${n}</b><small>سنة ${year}</small></div></div>
    ${over.length?`<div class="ap-note">تنبيه: ${over.map(g=>`\u2066${g}\u2069 صار ${got[g]} والكوتا ${cnt[g]}`).join(' · ')} (بسبب تعديل يدوي)</div>`:''}`;
  const sel=r=>`<select class="ap-sel" onchange="apOverride('${r.e.id}',this.value)"><option value="">تلقائي (\u2066${r.auto}\u2069)</option>${AP_GRADES.map(g=>`<option value="${g}" ${cfg.over[r.e.id]===g?'selected':''}>${g}</option>`).join('')}</select>`;
  box.innerHTML=sumHtml+`<div class="att-wrap"><table class="att-table ap-table"><thead><tr><th class="c">#</th><th>الموظف</th><th class="c">الانضباط</th><th class="c">الإنجاز</th><th class="c">المجموع</th><th class="c">الدرجة</th><th class="c">تعديل يدوي</th></tr></thead><tbody>
    ${rows.map((r,i)=>{const brk=i&&rows[i-1].auto!==r.auto?' ap-brk':'';return `<tr class="${brk}"><td class="c">${r.rank}</td><td><a href="#" onclick="openEmployeeProfile('${r.e.id}');return false">${esc(apName(r.e))}</a> <small class="sc-badge">#${esc(r.e.empId||'')}</small></td><td class="c">${r.disc}</td><td class="c">${r.ach?'+'+r.ach:'—'}</td><td class="c"><b>${r.total}</b></td><td class="c"><span class="ap-g ${AP_CLS[r.grade]}"><bdi dir="ltr">${r.grade}</bdi></span>${r.manual?'<small class="ap-man">يدوي</small>':''}</td><td class="c">${sel(r)}</td></tr>`}).join('')}
    </tbody></table></div><p class="small-note">الترتيب بالمجموع السنوي من «تقييم الموظفين». S و E+ و E بس للي مجموعهم فوق 100، بالكوتا كحد أقصى (لو نفس المجموع على الحد: الأعلى انضباط ثم الاسم). اللي 100 وتحت = M (Meets the requirements). الخط بين الصفوف = حد الدرجة.</p>`;
}
function apExcel(){
  if(!isAdmin())return;const year=apYear(),{rows,cnt,got,cfg}=apCompute(year);if(!rows.length){alert('ما فيه بيانات');return}
  const H=v=>({v,s:'head'}),C=(v,z)=>({v,s:z?'zebraC':'bodyC'}),W=(v,z)=>({v,s:z?'zebraWrap':'wrap'});
  const out=[{height:28,cells:[{v:`التقييم السنوي ${year}`,s:'title'},...Array(7).fill(null)]},
    {cells:[{v:'الكوتا: '+AP_GRADES.map(g=>g==='M'?`M (100 وتحت) ${got[g]}`:`${g} ${+cfg.quota[g]||0}% (حد ${cnt[g]}) → ${got[g]}`).join(' · ')+' · S/E+/E بس للي فوق 100',s:'sub'},...Array(7).fill(null)]},
    {height:22,cells:[H('#'),H('الموظف'),H('الرقم'),H('الانضباط'),H('الإنجاز'),H('المجموع'),H('الدرجة'),H('ملاحظة')]}];
  rows.forEach((r,i)=>{const z=i%2;out.push({cells:[C(r.rank,z),W(apName(r.e),z),C(r.e.empId||'',z),C(r.disc,z),C(r.ach||'',z),C(r.total,z),C(r.grade,z),W(r.manual?`يدوي (التلقائي ${r.auto})`:'',z)]})});
  lpxDownload(lpxWorkbook([{name:`التقييم السنوي ${year}`,cols:[5,24,10,11,10,10,9,22],rows:out,merges:['A1:H1','A2:H2'],freeze:3,filter:`A3:H${out.length}`}]),`Group_A_Annual_Appraisal_${year}.xlsx`);
}
function apPdf(){
  if(!isAdmin())return;const year=apYear(),{rows,n,cnt,got,cfg}=apCompute(year);if(!rows.length){alert('ما فيه بيانات');return}
  const w=window.open('','_blank');if(!w){alert('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة وجرب مرة ثانية');return}
  const X=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const COL={S:'#2f7d55','E+':'#3b7fa8',E:'#8a96a8',M:'#c27a2c'},BG={S:'#e3f3ea','E+':'#e2eef6',E:'#eef1f5',M:'#f8ecdd'};
  // شريط التوزيع
  let x=0;const bar=AP_GRADES.map(g=>{const wd=got[g]/n*660,s=`<rect x="${x}" y="0" width="${wd}" height="26" fill="${COL[g]}"/>${got[g]?`<text x="${x+wd/2}" y="17" text-anchor="middle" class="bt">${g} · ${got[g]}</text>`:''}`;x+=wd;return s}).join('');
  const grp=g=>{const L=rows.filter(r=>r.grade===g);return L.length?`<div class="grp"><h2><span class="g" style="background:${BG[g]};color:${COL[g]}"><bdi dir="ltr">${g}</bdi></span>${L.length} موظف<small>${g==='M'?'100 وتحت + الباقي':`الحد ${cnt[g]} · ${+cfg.quota[g]||0}%`}</small></h2>
    <table><thead><tr><th class="c">#</th><th>الموظف</th><th class="c">الانضباط</th><th class="c">الإنجاز</th><th class="c">المجموع</th><th>ملاحظة</th></tr></thead><tbody>${L.map(r=>`<tr><td class="c">${r.rank}</td><td class="nm">${X(apName(r.e))}<small>#${X(r.e.empId||'')}</small></td><td class="c">${r.disc}</td><td class="c">${r.ach?`<bdi dir="ltr">+${r.ach}</bdi>`:'—'}</td><td class="c tot">${r.total}</td><td>${r.manual?`<span class="man">يدوي (التلقائي <bdi dir="ltr">${r.auto}</bdi>)</span>`:''}</td></tr>`).join('')}</tbody></table></div>`:''};
  const today=todayISO().split('-').reverse().join('/');
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>التقييم السنوي ${year}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:"IBM Plex Sans Arabic",Tahoma,Arial,sans-serif;color:#1a2233;font-size:11px;margin:0}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f3a5f;padding-bottom:10px;margin-bottom:14px}.hd h1{font-size:22px;font-weight:600;margin:0;color:#1f3a5f}.hd .sub{color:#5d6b80;font-size:12px;margin-top:2px}.hd .dt{color:#5d6b80;font-size:11px;text-align:left}
.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.kp div{border:1px solid #e3e8ef;border-radius:10px;padding:8px 10px;border-top:3px solid var(--c)}.kp span{font-weight:600;color:var(--c);font-size:13px}.kp b{display:block;font-size:22px;font-weight:600}.kp small{color:#5d6b80;font-size:10px}
.card{border:1px solid #e3e8ef;border-radius:12px;padding:10px 12px;margin-bottom:6px}svg{direction:ltr}svg text{direction:ltr}.bt{font-size:11px;fill:#fff;font-weight:600;font-family:inherit}
h2{font-size:13px;font-weight:600;color:#1f3a5f;margin:16px 0 6px;display:flex;align-items:center;gap:8px}h2 small{font-size:10px;color:#5d6b80;font-weight:400}.g{display:inline-block;min-width:34px;text-align:center;border-radius:8px;padding:2px 8px;font-size:13px}
table{width:100%;border-collapse:collapse;font-size:10.5px}thead{display:table-header-group}tr{break-inside:avoid}th{background:#1f3a5f;color:#fff;font-weight:500;padding:5px 6px;text-align:right}td{padding:5px 6px;border-bottom:1px solid #eef1f5}tbody tr:nth-child(even) td{background:#f8fafc}
.c{text-align:center}.nm{font-weight:500}.nm small{color:#8a96a8;font-size:9px;font-weight:400;margin-right:6px}.tot{font-weight:600}.man{color:#8f5c14;font-size:9.5px}.grp{break-inside:auto}.ft{margin-top:14px;color:#8a96a8;font-size:9.5px;border-top:1px solid #e3e8ef;padding-top:6px}</style></head><body>
<div class="hd"><div><h1>التقييم السنوي ${year}</h1><div class="sub">Group A · ${n} موظف · الترتيب بالمجموع السنوي (الانضباط + الإنجاز)</div></div><div class="dt">تاريخ الإصدار<br><b>${today}</b></div></div>
<div class="kp">${AP_GRADES.map(g=>`<div style="--c:${COL[g]}"><span><bdi dir="ltr">${g}</bdi></span><b>${got[g]}</b><small>${g==='M'?'100 وتحت + الباقي':`الحد ${cnt[g]} · ${+cfg.quota[g]||0}%`}</small></div>`).join('')}</div>
<div class="card"><svg viewBox="0 0 660 26" width="100%">${bar}</svg></div>
${AP_GRADES.map(grp).join('')}
<div class="ft">S / E+ / E للي فوق 100 بالكوتا كحد أقصى · 100 وتحت = M (Meets the requirements) · «يدوي» = درجة عدّلها الأدمن · Shift Manager</div>
<script>document.fonts&&document.fonts.ready?document.fonts.ready.then(()=>setTimeout(()=>print(),250)):window.onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}
{const s=document.createElement('style');s.textContent=`
#appraisalReportPanel .ap-filters{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0 12px}
#apQuota{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ap-q{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line,#e3e8ef);border-radius:10px;padding:3px 8px}
.ap-q input{width:52px;text-align:center;border:0;background:transparent;font:inherit}
.ap-g{display:inline-block;min-width:30px;text-align:center;border-radius:8px;padding:1px 7px;font-weight:600}
.ap-g.s{background:#e3f3ea;color:#2f7d55}.ap-g.ep{background:#e2eef6;color:#2f6f96}.ap-g.e{background:#eef1f5;color:#5d6b80}.ap-g.m{background:#f8ecdd;color:#a8621f}
.ap-warn{color:#b3263a;font-size:12px}.ap-note{color:#8f5c14;background:#fbf1dc;border-radius:10px;padding:6px 10px;margin:8px 0;font-size:12px}
.ap-sum{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:10px}
.ap-sum-i{border:1px solid var(--line,#e3e8ef);border-radius:12px;padding:8px 10px}.ap-sum-i b{display:block;font-size:22px;font-weight:600}.ap-sum-i small{color:var(--t3,#8a96a8);font-size:11px}
.ap-table .c{text-align:center}.ap-table tr.ap-brk td{border-top:2px solid #1f3a5f}.ap-man{display:block;color:#8f5c14;font-size:10px}
.ap-sel{padding:2px 6px;border-radius:8px;font:inherit;font-size:12px}
@media(max-width:700px){.ap-sum{grid-template-columns:repeat(2,1fr)}}`;document.head.appendChild(s)}
document.addEventListener('DOMContentLoaded',()=>{const _s=window.selectReportType;if(_s)window.selectReportType=function(type,btn){_s(type,btn);if(type==='appraisal')renderAppraisal()}});
