// ==================== تعديل بطاقات الصلاحيات (Information Office / ECC Room / PRC Patrols) ====================
// التعديلات تنحفظ في state.accessGroups مع باقي البيانات (أول تعديل ينسخ القائمة من جدول الإعدادات).
// إذا state.accessGroups موجودة، البرنامج يقراها بدل جدول الإعدادات. الأدمن يعدّل، وGuest يشوف بس.
function agApply(){if(Array.isArray(state.accessGroups))ACCESS_GROUPS=state.accessGroups}
function agEditable(){if(!Array.isArray(state.accessGroups))state.accessGroups=JSON.parse(JSON.stringify(ACCESS_GROUPS||[]));ACCESS_GROUPS=state.accessGroups}
function agGroup(id){return ACCESS_GROUPS.find(g=>g.id===id)}
function agIsTags(g){return g.id==='patrols'}
function agRefreshCount(g){if(agIsTags(g))g.countLabel=`${g.badges.length} رقم تاج للدوريات`;else delete g.countLabel}
function agCommit(id){const g=agGroup(id);if(g)agRefreshCount(g);save();renderAccessCards();openAccessGroup(id)}
{
  const _render=window.renderAccessCards;window.renderAccessCards=function(){agApply();return _render.apply(this,arguments)};
  const _open=window.openAccessGroup;
  window.openAccessGroup=function(id){
    agApply();_open(id);if(!isAdmin())return;
    const g=agGroup(id),box=document.getElementById('accessGroupMembers');if(!g||!box)return;
    const tags=agIsTags(g),stop='event.stopPropagation();';
    // أزرار لكل عضو
    box.querySelectorAll('.access-member').forEach((row,i)=>{const badge=g.badges[i];if(badge==null)return;
      const acts=document.createElement('span');acts.className='ag-acts';
      acts.innerHTML=(tags?`<button type="button" class="secondary" onclick="${stop}agEditTag('${esc(id)}',${i})">تعديل</button>`:'')+`<button type="button" class="danger" onclick="${stop}agRemove('${esc(id)}',${i})">حذف</button>`;
      row.appendChild(acts)});
    // إضافة
    const add=document.createElement('div');add.className='ag-add';
    if(tags)add.innerHTML=`<button type="button" class="primary" onclick="agAddTag('${esc(id)}')">+ إضافة رقم تاج</button>`;
    else{
      const opts=[...(state.employees||[])].filter(e=>e.empId&&!g.badges.includes(String(e.empId))).sort((a,b)=>String(a.nameAr||a.name).localeCompare(String(b.nameAr||b.name),'ar'))
        .map(e=>`<option value="${esc(e.empId)}">${esc(e.nameAr||e.name)} · #${esc(e.empId)}</option>`).join('');
      add.innerHTML=`<select id="agAddSel"><option value="">اختر موظف من النظام…</option>${opts}</select><button type="button" class="primary" onclick="agAddEmployee('${esc(id)}')">+ إضافة موظف</button>`;
    }
    box.appendChild(add);
  };
}
function agAddEmployee(id){
  if(!isAdmin())return;const badge=document.getElementById('agAddSel')?.value;if(!badge){alert('اختر موظف');return}
  agEditable();const g=agGroup(id),e=state.employees.find(x=>String(x.empId)===badge);if(!g||g.badges.includes(badge))return;
  g.badges.push(badge);g.names=g.names||{};g.names[badge]=e?.name||e?.nameAr||badge;agCommit(id);
}
function agRemove(id,i){
  if(!isAdmin())return;agEditable();const g=agGroup(id);const badge=g?.badges?.[i];if(badge==null)return;
  const e=accessEmployeeByBadge(badge),label=agIsTags(g)?`${badge} · ${g.names?.[badge]||''}`:(e?(e.nameAr||e.name):(g.names?.[badge]||badge));
  if(!confirm(`حذف ${label} من ${g.title}؟`))return;
  g.badges.splice(i,1);if(g.names)delete g.names[badge];agCommit(id);
}
function agEditTag(id,i){
  if(!isAdmin())return;agEditable();const g=agGroup(id);const old=g?.badges?.[i];if(old==null)return;
  const tag=(prompt('رقم التاج',old)??'').trim();if(!tag)return;
  if(tag!==old&&g.badges.includes(tag)){alert('رقم التاج موجود');return}
  const name=(prompt('اسم الدورية / الوصف',g.names?.[old]||'')??'').trim();
  g.names=g.names||{};delete g.names[old];g.badges[i]=tag;g.names[tag]=name;agCommit(id);
}
function agAddTag(id){
  if(!isAdmin())return;const tag=(prompt('رقم التاج الجديد (مثال: PRC-340)')||'').trim();if(!tag)return;
  agEditable();const g=agGroup(id);if(g.badges.includes(tag)){alert('رقم التاج موجود');return}
  const name=(prompt('اسم الدورية / الوصف (مثال: Patrol-014)')||'').trim();
  g.badges.push(tag);g.names=g.names||{};g.names[tag]=name;agCommit(id);
}
