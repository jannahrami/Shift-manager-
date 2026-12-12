// ==================== نموذج X-Time (مشترك بين صفحة الموظف والبرنامج) ====================
// xtPaper(d,{edit}) يرسم النموذج بنفس شكل الورقة. edit=true → خانات للموظف يعبّيها.
const XT_REASONS=[['personal','Personal/Family circumstances'],['appointment','Appointment'],['other','Other']];
function xtEsc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function xtDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]} / ${m[2]} / ${m[1]}`:''}
function xtT12(t){const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return '';let h=+m[1];h=h%12||12;return `${h}:${m[2]}`}
/* مجموع الساعات من الفترتين (صباح/مساء)؛ لو النهاية قبل البداية تنحسب لليوم اللي بعده */
function xtTotal(f){let mins=0;for(const [a,b] of [[f.am_from,f.am_to],[f.pm_from,f.pm_to]]){const p=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);return m?(+m[1])*60+(+m[2]):null};const x=p(a),y=p(b);if(x==null||y==null)continue;let d=y-x;if(d<0)d+=1440;mins+=d}return mins?Math.round(mins/6)/10:0}
function xtPaper(d,o={}){
  const f=d.fields||{},e=!!o.edit,v=k=>xtEsc(f[k]||'');
  const time=(k,ph)=>e?`<input type="time" class="xt-in xt-time" data-k="${k}" value="${v(k)}" aria-label="${ph}">`:`<span class="xt-line">${xtT12(f[k])||'&nbsp;'}</span>`;
  const total=f.total||xtTotal(f)||'';
  return `<div class="xt-paper" dir="ltr">
  <div class="xt-head">${d.logo?`<img class="xt-logo" src="${xtEsc(d.logo)}" alt="Petro Rabigh">`:''}<div class="xt-dept">Security &amp; Government Affairs Department (SGD)</div></div>
  <div class="xt-row">Date: <span class="xt-line">${xtDate(d.date)||'&nbsp;'}</span></div>
  <div class="xt-row">Permission for (X) Time Leave</div>
  <div class="xt-row">Name: <span class="xt-line xt-wide">${xtEsc(d.name)}</span></div>
  <div class="xt-row">Badge No: <span class="xt-line">${xtEsc(d.badge)}</span></div>
  <div class="xt-row">Please allow me the following hours of X time:</div>
  <div class="xt-row">${e?`<input type="number" min="0.5" max="24" step="0.5" inputmode="decimal" class="xt-in xt-num" data-k="hours" value="${v('hours')}">`:`<span class="xt-line">${v('hours')||'&nbsp;'}</span>`} Hour(s) <b>X-Time</b></div>
  <div class="xt-row xt-times">From ${time('am_from','AM from')} am, to ${time('am_to','AM to')} am</div>
  <div class="xt-row xt-times">From ${time('pm_from','PM from')} pm, to ${time('pm_to','PM to')} pm</div>
  <div class="xt-row">Total <span class="xt-line" id="xtTotal">${xtEsc(total)||'&nbsp;'}</span> Hour(s)</div>
  <div class="xt-row">Due to the following reason:</div>
  <div class="xt-reasons">${XT_REASONS.map(([k,l])=>e?`<label><input type="radio" name="xtReason" value="${k}" ${f.reason===k?'checked':''}> ${l}</label>`:`<div>( ${f.reason===k?'<b>✓</b>':'&nbsp;&nbsp;'} ) ${l}</div>`).join('')}</div>
  <div class="xt-row"><b><u>Remarks:</u></b></div>
  ${e?`<textarea class="xt-in xt-rem" data-k="remarks" rows="2" maxlength="300">${v('remarks')}</textarea>`:`<div class="xt-remv">${v('remarks')||'&nbsp;'}</div>`}
  <div class="xt-signs">
    <div><div>Employee Sign</div>${o.empSigSlot||(d.emp_sig?`<img class="xt-sig" src="${xtEsc(d.emp_sig)}" alt="">`:'<div class="xt-sig-empty"></div>')}<div class="xt-sigline"></div></div>
    <div><div><b><u>Approval</u>:</b></div>${d.admin_sig?`<img class="xt-sig" src="${xtEsc(d.admin_sig)}" alt="">`:'<div class="xt-sig-empty"></div>'}<div class="xt-sigline"></div></div>
  </div>
  <div class="xt-cc">Cc: <u>Time Keeper</u></div>
</div>`}
/* يقرأ اللي عبّاه الموظف */
function xtReadFields(root){const f={};root.querySelectorAll('.xt-in[data-k]').forEach(i=>{if(i.value)f[i.dataset.k]=i.value.trim()});const r=root.querySelector('input[name=xtReason]:checked');if(r)f.reason=r.value;const t=xtTotal(f);if(t)f.total=String(t);return f}
/* لوحة توقيع بالإصبع/الماوس → PNG */
function xtSignPad(canvas){
  const ctx=canvas.getContext('2d');let drawing=false,dirty=false,last=null;
  const fit=()=>{const r=canvas.getBoundingClientRect(),s=window.devicePixelRatio||1;canvas.width=r.width*s;canvas.height=r.height*s;ctx.setTransform(s,0,0,s,0,0);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#0b2a6f';dirty=false};
  const pt=ev=>{const r=canvas.getBoundingClientRect();return {x:ev.clientX-r.left,y:ev.clientY-r.top}};
  canvas.addEventListener('pointerdown',ev=>{drawing=true;last=pt(ev);canvas.setPointerCapture(ev.pointerId);ev.preventDefault()});
  canvas.addEventListener('pointermove',ev=>{if(!drawing)return;const p=pt(ev);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;dirty=true;ev.preventDefault()});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>canvas.addEventListener(t,()=>drawing=false));
  fit();
  return {clear:fit,isEmpty:()=>!dirty,toPNG:()=>canvas.toDataURL('image/png')};
}
const XT_CSS=`.xt-paper,.xt-paper *{box-sizing:border-box}.xt-paper{background:#fff;color:#111;border:2px solid #222;padding:22px 22px 16px;max-width:620px;margin:0 auto;font:15px/1.5 "Times New Roman",Georgia,serif;display:grid;gap:9px;text-align:left}
.xt-head{display:grid;justify-items:center;gap:4px;margin-bottom:6px;position:relative;min-height:40px}.xt-logo{height:46px;justify-self:end}
.xt-dept{color:#2a2aa8;font:700 15.5px/1.3 Georgia,serif;text-align:center}
.xt-line{display:inline-block;min-width:70px;border-bottom:1px solid #333;padding:0 4px;text-align:center}.xt-wide{min-width:220px;text-align:left}
.xt-in{font:inherit;border:0;border-bottom:1.5px solid #2a2aa8;background:#f4f6ff;border-radius:4px 4px 0 0;padding:3px 6px;color:#111}
.xt-num{width:74px;text-align:center}.xt-time{width:118px}.xt-times{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.xt-reasons{display:grid;gap:6px;padding-inline-start:4px}.xt-reasons label{display:flex;gap:8px;align-items:center}.xt-reasons input{width:20px;height:20px}
.xt-rem{width:100%;resize:vertical;border:1px solid #c9cdf0}.xt-remv{border-bottom:1px solid #333;min-height:24px;padding:0 4px}
.xt-signs{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:10px;align-items:end}.xt-sig{display:block;height:70px;max-width:100%;object-fit:contain}.xt-sig-empty{height:70px}.xt-sigline{border-bottom:1px solid #333}
.xt-cc{font-size:12.5px;margin-top:8px}
@media(max-width:480px){.xt-paper{padding:16px 12px;font-size:14px}.xt-time{width:96px;padding:3px 2px}.xt-times{gap:4px}.xt-logo{height:38px}}
@media print{.xt-paper{border:2px solid #000;max-width:none}}`;
