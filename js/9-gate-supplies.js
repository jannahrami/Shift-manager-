// ==================== مستلزمات البوابات ====================
// تنحفظ في state.gateSupplies مع باقي البيانات: [{id,name,items:[{id,name,qty,status,note}]}]
// الحالة: ok سليم · bad غير متوفر · warn يحتاج متابعة · '' بدون حالة. الأدمن يعدّل، وGuest يشوف بس.
const GS_STATUS={ok:['✔️','سليم','gs-ok'],bad:['❌','غير متوفر','gs-bad'],warn:['⚠️','يحتاج متابعة','gs-warn'],'':['—','بدون حالة','gs-none']};
const GS_STD=['هواتف /خط ساخن','حقيبة الاسعاف الاولية','جهاز كشف المتفجرات','جهاز كمبيوتر مع الملحقات','مرايا التفتيش','ثلاجة /برادة','طفاية حريق','وحدة تكييف','ساعة حائط','سترات ٦','جهاز لاسلكي مع الشاحن','مقياس التظليل','كاشف المعادن','الكشاف اليدوي'];
/* "سترات ٦" → الاسم "سترات" والعدد 6 */
function gsSplit(raw){const t=String(raw).trim(),m=t.match(/^(.*?)\s+([0-9٠-٩]+)$/);if(!m)return {name:t,qty:''};return {name:m[1].trim(),qty:String(Number(m[2].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))))}}
function gsSeed(){
  let n=0;const it=(raw,status='',note='')=>({id:'gi'+(++n),...gsSplit(raw),status,note});
  const std=(over={})=>GS_STD.map(x=>it(x,...(over[x]||['ok'])));
  const gate=(name,items)=>({id:'g'+(++n),name,items});
  return [
    gate('STN#1',[...std(),it('الشاشة مع جهاز الباركود','ok')]),
    gate('STN#16A',std()),
    gate('STN#5',[...std({'وحدة تكييف':['warn','المكيف الداخلي للبوابه Trip ، ومكيف الاكسريه واحد مو شغال']}),it('جهاز اليدوي للبطائق ٣','ok'),it('مفاتيح البوابه','ok')]),
    gsStn6(it,gate),
    gsStn10(it,gate),
    gate('STN#17',['هواتف /خط ساخن','حقيبة الاسعاف الاولية','جهاز كمبيوتر مع الملحقات','مرايا التفتيش','ثلاجة /برادة','طفاية حريق','وحدة تكييف','ساعة حائط','سترات 1','جهاز لاسلكي مع الشاحن'].map(x=>it(x,'ok'))),
    gate('STN#7',[it('عصا الكهربائية','ok'),it('بطارية اساسية','warn','تحتاج الى شحن'),it('بطارية اضافية','warn','شحنها النص'),it('هواتف /خط ساخن','ok'),it('حقيبة الإسعاف الأولية','ok'),it('جهاز كشف المتفجرات','bad'),it('جهاز كمبيوتر مع الملحقات','ok'),it('مرايا التفتيش','ok'),it('ثلاجة /برادة','ok'),it('طفاية حريق','ok'),it('وحدة تكييف / ريموت كونترول','ok'),it('ساعة حائط','ok'),it('سترات 3','ok'),it('البرافو / الشاحن','ok'),it('مقياس التظليل','bad'),it('كاشف المعادن','ok'),it('الكشاف اليدوي','ok')]),
    gate('STN#4',[it('خط ساخن 1','ok'),it('حقيبة الاسعاف الاولية 2','ok'),it('جهاز كشف المتفجرات','bad'),it('جهاز كمبيوتر مع الملحقات 2','ok'),it('مرايا التفتيش 3','ok'),it('ثلاجة /برادة 1','ok'),it('طفاية حريق 4','ok'),it('وحدة تكييف','warn','غرفة التفتيش واحد مايشتغل'),it('سترات عاكسه صفراء 5'),it('ساعة حائط','bad'),it('سترات ٦','ok'),it('جهاز لاسلكي مع الشاحن','ok'),it('مقياس التظليل','bad'),it('كاشف المعادن 4','ok'),it('الكشاف اليدوي','ok'),it('جهاز اليدوي للبطائق 1','ok'),it('مفاتيح البوابه','ok'),it('راوتر','ok'),it('مصيدة ذباب','bad','لاتعمل'),it('جهاز اختبار الغاز 1'),it('مكرويف 1'),it('سخان ماء 1'),it('جهاز تلفون 2'),it('شاشة كاميرا 1')])
  ];
}
/* STN#6 (أضيفت 2026-12-03) */
function gsStn6(it,gate){return gate('STN#6',['هواتف /خط ساخن','حقيبة الاسعاف الاولية','جهاز كمبيوتر مع الملحقات','مرايا التفتيش','ثلاجة /برادة','طفاية حريق','وحدة تكييف','ساعة حائط','سترات 1','جهاز لاسلكي مع الشاحن','كاشف المعادن','الكشاف'].map(x=>it(x,'ok')))}
/* STN#10 (أضيفت 2026-12-03) */
function gsStn10(it,gate){return gate('STN#10',[it('جهاز التظليل 1','warn','يحتاج بطارية'),it('كشاف 1','ok'),it('كاشف المعادن 1','warn','يحتاج بطارية'),it('إسعافات أولية 1','ok'),it('الستر ضد 5','ok'),it('ستر عاكسة 1','ok'),it('خوذة 3','ok'),it('مصدات يدوية 3','ok'),it('أقماع 2','ok'),it('كراسي 6','warn','ثلاث منها تحتاج صيانة'),it('جهاز كمبيوتر 2','ok')])}
function gsId(p){return (crypto.randomUUID?crypto.randomUUID():p+Date.now()+Math.random().toString(16).slice(2))}
/* أول مرة يفتح الأدمن الصفحة: تنعبّى بالبيانات الأولية */
function ensureGateSupplies(){
  if(!isAdmin())return;
  if(!Array.isArray(state.gateSupplies)){state.gateSupplies=gsSeed();state.gateSuppliesAdded=['stn6','stn10'];save();return}
  /* إضافات لمرة وحدة لمن عبّى البيانات قبل (ما ترجع لو انحذفت بعدين) */
  const done=Array.isArray(state.gateSuppliesAdded)?state.gateSuppliesAdded:[];let changed=false;
  [['stn6','STN#6',gsStn6],['stn10','STN#10',gsStn10]].forEach(([key,name,make])=>{
    if(done.includes(key))return;
    if(!state.gateSupplies.some(g=>String(g.name).replace(/\s/g,'').toUpperCase()===name)){
      let n=0;const it=(raw,status='',note='')=>({id:gsId('gi')+(++n),...gsSplit(raw),status,note});
      state.gateSupplies.push(make(it,(nm,items)=>({id:gsId('g'),name:nm,items})));
    }
    done.push(key);changed=true;
  });
  if(changed){state.gateSuppliesAdded=[...done];save()}
}
function gsGates(){return Array.isArray(state.gateSupplies)?state.gateSupplies:[]}
/* ترتيب العرض والتصدير حسب رقم البوابة: STN#1، 4، 5، 6، 7، 16، 16A، 17 (البيانات المحفوظة ما يتغيّر ترتيبها) */
function gsGateKey(name){const m=String(name).match(/(\d+)\s*([A-Za-z]*)/);return m?[Number(m[1]),m[2].toUpperCase()]:[Infinity,String(name)]}
function gsSorted(list){return [...list].sort((a,b)=>{const x=gsGateKey(a.name),y=gsGateKey(b.name);return x[0]-y[0]||String(x[1]).localeCompare(String(y[1]))})}
function gsGate(id){return gsGates().find(g=>g.id===id)}
function gsNorm(v){return String(v??'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim()}
function gsShortOnly(){return !!document.getElementById('gsShortOnly')?.checked}
function gsVisibleItems(g){
  const q=gsNorm(document.getElementById('gsSearch')?.value||''),short=gsShortOnly(),gateHit=q&&gsNorm(g.name).includes(q);
  return (g.items||[]).filter(i=>(!short||i.status==='bad'||i.status==='warn')&&(!q||gateHit||gsNorm(i.name).includes(q)||gsNorm(i.note).includes(q)));
}
function renderGateSupplies(){
  const box=document.getElementById('gsList');if(!box)return;const admin=isAdmin();
  document.querySelectorAll('.gs-admin').forEach(el=>el.style.display=admin?'':'none');
  const q=document.getElementById('gsSearch')?.value||'',filtering=!!q.trim()||gsShortOnly();
  const cards=gsSorted(gsGates()).map(g=>{
    const items=gsVisibleItems(g);if(filtering&&!items.length)return '';
    const notes=(g.items||[]).filter(i=>String(i.note||'').trim()).length,id=esc(g.id);
    const rows=items.map(i=>{const [ic,lb,cls]=GS_STATUS[i.status||'']||GS_STATUS[''],iid=esc(i.id);
      const st=admin?`<select class="gs-status ${cls}" aria-label="الحالة" onchange="gsSetStatus('${id}','${iid}',this.value)">${Object.entries(GS_STATUS).map(([k,[a,b]])=>`<option value="${k}" ${k===(i.status||'')?'selected':''}>${a} ${b}</option>`).join('')}</select>`:`<span class="gs-badge ${cls}">${ic} ${lb}</span>`;
      return `<div class="gs-row ${cls}"><div class="gs-item"><b>${esc(i.name)}</b>${i.qty!==''&&i.qty!=null?`<span class="gs-qty">×${esc(i.qty)}</span>`:''}${i.note?`<small>${esc(i.note)}</small>`:''}</div><div class="gs-row-side">${st}${admin?`<button type="button" class="secondary" onclick="openGsItemModal('${id}','${iid}')">تعديل</button><button type="button" class="danger" onclick="gsDeleteItem('${id}','${iid}')">حذف</button>`:''}</div></div>`}).join('');
    return `<div class="gs-card"><div class="gs-card-head"><div><h3>${esc(g.name)}</h3><span class="chip">${(g.items||[]).length} بند</span> <span class="chip ${notes?'gs-chip-note':''}">${notes} ملاحظة</span></div>
      <div class="gs-card-acts"><button type="button" class="secondary" onclick="gsExport('${id}')">تصدير هذه البوابة</button>${admin?`<button type="button" class="secondary" onclick="gsRenameGate('${id}')">إعادة تسمية</button><button type="button" class="danger" onclick="gsDeleteGate('${id}')">حذف</button>`:''}</div></div>
      <div class="gs-rows">${rows||'<div class="small-note" style="padding:8px">لا توجد بنود</div>'}</div>
      ${admin?`<button type="button" class="secondary gs-add-item" onclick="openGsItemModal('${id}')">+ إضافة مستلزم</button>`:''}</div>`}).join('');
  box.innerHTML=cards||`<div class="empty">${filtering?'ما فيه شي يطابق البحث':'لا توجد بوابات بعد'}</div>`;
}
function gsCommit(){save();renderGateSupplies()}
function gsSetStatus(gid,iid,status){if(!isAdmin())return;const i=gsGate(gid)?.items?.find(x=>x.id===iid);if(!i||!(status in GS_STATUS))return;i.status=status;gsCommit()}
function gsAddGate(){
  if(!isAdmin())return;const name=(prompt('اسم البوابة الجديدة (مثال: STN#10)')||'').trim();if(!name)return;
  if(!Array.isArray(state.gateSupplies))state.gateSupplies=[];
  state.gateSupplies.push({id:gsId('g'),name,items:[]});gsCommit();
}
function gsRenameGate(gid){
  if(!isAdmin())return;const g=gsGate(gid);if(!g)return;const name=(prompt('الاسم الجديد للبوابة',g.name)||'').trim();if(!name||name===g.name)return;g.name=name;gsCommit();
}
function gsDeleteGate(gid){
  if(!isAdmin())return;const g=gsGate(gid);if(!g)return;
  if(!confirm(`حذف ${g.name} وكل بنودها (${(g.items||[]).length} بند)؟`))return;
  state.gateSupplies=gsGates().filter(x=>x.id!==gid);gsCommit();
}
let gsEditing={gid:null,iid:null};
function openGsItemModal(gid,iid=''){
  if(!isAdmin())return;const g=gsGate(gid);if(!g)return;const i=iid?g.items.find(x=>x.id===iid):null;gsEditing={gid,iid:iid||null};
  document.getElementById('gsItemTitle').textContent=`${i?'تعديل مستلزم':'إضافة مستلزم'} · ${g.name}`;
  document.getElementById('gsItemName').value=i?.name||'';
  document.getElementById('gsItemQty').value=i?.qty??'';
  document.getElementById('gsItemStatus').innerHTML=Object.entries(GS_STATUS).map(([k,[a,b]])=>`<option value="${k}" ${k===(i?.status??'ok')?'selected':''}>${a} ${b}</option>`).join('');
  document.getElementById('gsItemNote').value=i?.note||'';
  document.getElementById('gsItemModal').classList.add('show');
}
function saveGsItem(){
  if(!isAdmin())return;const g=gsGate(gsEditing.gid);if(!g)return;
  const name=document.getElementById('gsItemName').value.trim();if(!name){alert('اكتب اسم المستلزم');return}
  const qtyRaw=document.getElementById('gsItemQty').value.trim(),qty=qtyRaw===''?'':String(Math.max(0,Math.round(Number(qtyRaw))||0));
  const item={name,qty,status:document.getElementById('gsItemStatus').value,note:document.getElementById('gsItemNote').value.trim()};
  if(!Array.isArray(g.items))g.items=[];
  if(gsEditing.iid){const i=g.items.find(x=>x.id===gsEditing.iid);if(i)Object.assign(i,item)}else g.items.push({id:gsId('gi'),...item});
  closeModal('gsItemModal');gsCommit();
}
function gsDeleteItem(gid,iid){
  if(!isAdmin())return;const g=gsGate(gid),i=g?.items?.find(x=>x.id===iid);if(!i)return;
  if(!confirm(`حذف "${i.name}" من ${g.name}؟`))return;g.items=g.items.filter(x=>x.id!==iid);gsCommit();
}
/* Excel: المحطة (مدموجة) · البند · العدد · الحالة · ملاحظات — من اليمين لليسار، والحالة ملوّنة */
function gsExport(gid){
  const gates=gid?[gsGate(gid)].filter(Boolean):gsSorted(gsGates());if(!gates.length){alert('ما فيه بيانات للتصدير');return}
  const today=todayISO(),E=(v,s)=>({v,s}),SS={ok:'approved',bad:'rejected',warn:'submitted','':'bodyC'};
  const rows=[{height:30,cells:[E('مستلزمات البوابات','title'),E('','title'),E('','title'),E('','title'),E('','title')]},
    {height:20,cells:[E(`تاريخ التصدير: ${today}`,'sub'),E('','sub'),E('','sub'),E('','sub'),E('','sub')]},
    {height:24,cells:['المحطة','البند','العدد','الحالة','ملاحظات'].map(h=>E(h,'head'))}];
  const merges=['A1:E1','A2:E2'];
  gates.forEach(g=>{
    const items=g.items?.length?g.items:[{name:'—',qty:'',status:'',note:''}],start=rows.length+1;
    items.forEach((i,k)=>rows.push({height:22,cells:[E(k?'':g.name,'num'),E(i.name,'wrap'),E(i.qty===''||i.qty==null?'':Number(i.qty),'bodyC'),E(i.status?GS_STATUS[i.status][1]:'—',SS[i.status||'']),E(i.note||'','wrap')]}));
    if(items.length>1)merges.push(`A${start}:A${start+items.length-1}`);
  });
  lpxDownload(lpxWorkbook([{name:'مستلزمات البوابات',cols:[16,34,9,18,46],rows,merges,freeze:3,portrait:true}]),`Gate-Supplies-${today}.xlsx`);
}
/* فتح الصفحة: تعبئة أول مرة + عرض (بدون تعديل showView الأصلية) */
{const _showView=window.showView;window.showView=function(id,btn){_showView(id,btn);if(id==='gateSuppliesView'){ensureGateSupplies();renderGateSupplies()}}}
