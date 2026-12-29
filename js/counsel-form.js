// ==================== نموذج Counseling Session (مشترك بين صفحة الموظف والبرنامج) ====================
// csPaper(d,{empSigSlot}) يرسم النموذج بنفس شكل ورقة الشركة. d: name, badge, kind (late|excuse), date, items[], total, logo, emp_sig, admin_sig
const CS_TEXT={
  late:t=>`It has been observed that you reported late to your duty on several occasions as listed below, which is against the attendance regulations and affects the shift handover and coverage. This counseling session is conducted to remind you of the importance of punctuality. You are required to report to your duty on time; any further late attendance will subject you to disciplinary action starting with a Memo to File.`,
  excuse:t=>`It has been observed that you have frequently requested excuses during your duty hours as listed below, with a total of ( ${t||'—'} ), which affects the shift coverage and work performance. This counseling session is conducted to remind you that excuses should be limited to necessary cases only, with prior approval from your direct supervisor. Any further excessive excuses will subject you to disciplinary action starting with a Memo to File.`
};
const CS_SIGNER=['Rami M Jannah','Shift Chief Assistant'];
function csEsc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function csLongDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):''}
function csShortDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:''}
function csHM(m){m=Math.round(Number(m)||0);if(!m)return '';return m<60?`${m} min`:`${Math.floor(m/60)}h${m%60?` ${m%60}m`:''}`}
function csPaper(d,o={}){
  const late=d.kind==='late',items=Array.isArray(d.items)?d.items:[];
  return `<div class="cs-paper" dir="ltr">
  <div class="cs-head"><div class="cs-co"><div class="cs-co-ar">شركة رابغ للتكرير والبتروكيماويات</div><div>Rabigh Refining &amp; Petrochemical Co.</div></div>${d.logo?`<img class="cs-logo" src="${csEsc(d.logo)}" alt="Petro Rabigh">`:''}</div>
  <div class="cs-date">${csEsc(csLongDate(d.date))}</div>
  <div class="cs-who"><div><b>Name:</b> ${csEsc(d.name)}</div><div><b>Badge No:</b> ${csEsc(d.badge)}</div></div>
  <div class="cs-title"><u>Counseling Session</u><small>${late?'Late Attendance':'Excuses'}</small></div>
  <p class="cs-text">${csEsc(CS_TEXT[late?'late':'excuse'](d.total))}</p>
  ${items.length?`<table class="cs-table"><thead><tr><th>#</th><th>Date</th><th>Shift</th><th>${late?'Arrival Time':'Time (From – To)'}</th><th>${late?'Late Duration':'Duration'}</th></tr></thead><tbody>
    ${items.map((x,i)=>`<tr><td>${i+1}</td><td>${csEsc(csShortDate(x.date))}</td><td>${csEsc(x.shift||'')}</td><td>${csEsc(x.time||'—')}</td><td>${csEsc(csHM(x.mins)||'—')}</td></tr>`).join('')}
    </tbody><tfoot><tr><td colspan="4">Total: ${items.length} time${items.length===1?'':'s'}</td><td>${csEsc(d.total||'—')}</td></tr></tfoot></table>`:''}
  <div class="cs-ack"><div class="cs-ack-t"><u>Employee Acknowledgment</u></div>
    <div><b>Name:</b> ${csEsc(d.name)}</div><div><b>Badge No:</b> ${csEsc(d.badge)}</div>
    <div class="cs-sign"><b>Sign:</b> ${o.empSigSlot||(d.emp_sig?`<img class="cs-sig" src="${csEsc(d.emp_sig)}" alt="">`:'<span class="cs-sig-empty"></span>')}</div></div>
  <div class="cs-boss">${d.admin_sig?`<img class="cs-sig" src="${csEsc(d.admin_sig)}" alt="">`:'<div class="cs-sig-empty"></div>'}<div class="cs-boss-line">${csEsc(CS_SIGNER[0])}<br>${csEsc(CS_SIGNER[1])}</div></div>
</div>`}
const CS_CSS=`.cs-paper,.cs-paper *{box-sizing:border-box}.cs-paper{background:#fff;color:#111;padding:28px 34px 26px;max-width:680px;margin:0 auto;font:15px/1.55 "Times New Roman",Georgia,serif;text-align:left;border:1px solid #ddd}
.cs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:18px}.cs-co{font:700 13px/1.5 Tahoma,Arial,sans-serif;color:#555}.cs-co-ar{font-size:14px}.cs-logo{height:58px;object-fit:contain}
.cs-date{text-align:center;font-weight:700;margin:6px 0 16px}.cs-who{font-weight:400;margin:0 0 12px 30px}
.cs-title{text-align:right;font-weight:700;font-size:16px;margin:4px 0 14px;display:flex;flex-direction:column;align-items:flex-end}.cs-title small{font-weight:400;font-size:12px;color:#555}
.cs-text{text-align:justify;margin:0 0 14px}
.cs-table{width:100%;border-collapse:collapse;font-size:13.5px;margin:0 0 18px}.cs-table th,.cs-table td{border:1px solid #444;padding:4px 6px;text-align:center}.cs-table th{background:#eef1f6}.cs-table tfoot td{font-weight:700;background:#f7f7f7}
.cs-ack{margin:10px 0 0 4px;display:grid;gap:3px}.cs-ack-t{font-weight:700;margin-bottom:4px}.cs-sign{display:flex;align-items:flex-end;gap:8px}
.cs-sig{display:block;height:64px;max-width:240px;object-fit:contain}.cs-sig-empty{display:inline-block;height:56px;width:200px}
.cs-boss{margin:18px 0 0 auto;width:280px;text-align:center}.cs-boss .cs-sig{margin:0 auto}.cs-boss-line{border-top:1px solid #333;padding-top:4px;font-weight:700}
@media(max-width:520px){.cs-paper{padding:18px 14px;font-size:14px}.cs-logo{height:44px}.cs-who{margin-left:0}.cs-boss{width:100%}}
@media print{.cs-paper{border:0;max-width:none;padding:0}}`;
