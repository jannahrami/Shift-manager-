// ==================== الموقع الثابت للموظف (من ملف الموظف) ====================
// يحفظ في state.rosterSecurityConfig.fixedPosts[employeeId] = 'group|post'. التوزيع التلقائي يحطه فيه بكل جدول.
// "بدون" = يلغي الثبات. للأدمن بس.
{
  const _render=window.renderEmployeeProfile;
  window.renderEmployeeProfile=function(){
    _render.apply(this,arguments);
    const head=document.getElementById('employeeProfileHeader'),e=state.employees.find(x=>x.id===selectedEmployeeId);
    if(!head||!e||!isAdmin())return;
    const cur=(state.rosterSecurityConfig?.fixedPosts||{})[e.id]||'';
    const opts=MONTHLY_ROSTER_GROUPS.map(g=>`<optgroup label="${esc(g.name==='Monthly Schedule'?'القيادة والمهام':g.name)}">${g.posts.map(p=>{const k=rosterPostKey(g.key,p);return `<option value="${esc(k)}" ${k===cur?'selected':''}>${esc(rosterPostLabel(p))}</option>`}).join('')}</optgroup>`).join('');
    const box=document.createElement('div');box.className='fx-row';
    box.innerHTML=`<label>الموقع الثابت في الجدول</label><select onchange="setEmployeeFixedPost('${esc(e.id)}',this.value)"><option value="">بدون (مو ثابت)</option>${opts}</select><small>${cur?'التوزيع التلقائي يحطه في هذا الموقع بكل جدول. تقدر تنقله يدوياً في جدول معيّن.':'التوزيع التلقائي يوزّعه عادي.'}</small>`;
    const facts=head.querySelector('.pf-facts');
    if(facts){const sp=document.createElement('span');sp.className='pf-fx';sp.title=box.querySelector('small')?.textContent||'';sp.innerHTML='الموقع الثابت ';sp.appendChild(box.querySelector('select'));facts.appendChild(sp);return}
    head.appendChild(box);
  };
}
function setEmployeeFixedPost(id,key){
  if(!isAdmin())return;const e=state.employees.find(x=>x.id===id);
  const label=key?rosterPostLabel(key.split('|').slice(1).join('|')):'';
  if(!confirm(key?`تثبيت ${e?rosterEmployeeName(e):''} في ${label} لكل الجداول الجاية؟`:`إلغاء ثبات ${e?rosterEmployeeName(e):''}؟`)){renderEmployeeProfile();return}
  if(!state.rosterSecurityConfig)state.rosterSecurityConfig={};
  const fp={...(state.rosterSecurityConfig.fixedPosts||{})};if(key)fp[id]=key;else delete fp[id];
  state.rosterSecurityConfig.fixedPosts=fp;loadRuntimeRosterConfig();save();renderEmployeeProfile();
}
