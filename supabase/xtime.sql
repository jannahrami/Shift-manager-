-- =========================================================
-- استئذان X-Time: الأدمن ينشئ طلب لموظف → رابط خاص (8 ساعات) →
-- الموظف يعبّي الساعات والسبب ويوقّع من الجوال → ينحفظ للأدمن → الأدمن يوقّع الاعتماد.
-- الجدول للأدمن فقط. الموظف يوصل بس عن طريق الدالتين (بالرمز). آمن لإعادة التشغيل.
-- =========================================================
create table if not exists public.sm_xtime(
  token uuid primary key default gen_random_uuid(),
  employee_id text not null,
  employee_name text not null default '',
  badge text not null default '',
  form_date date not null default current_date,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '8 hours',
  status text not null default 'sent' check (status in ('sent','signed','approved','cancelled')),
  fields jsonb not null default '{}'::jsonb,
  emp_sig text,
  signed_at timestamptz,
  admin_sig text,
  approved_at timestamptz,
  recorded boolean not null default false
);
alter table public.sm_xtime enable row level security;
drop policy if exists sm_xtime_admin on public.sm_xtime;
create policy sm_xtime_admin on public.sm_xtime for all to authenticated using (public.lp_is_admin()) with check (public.lp_is_admin());
revoke all on public.sm_xtime from anon;
grant select, insert, update, delete on public.sm_xtime to authenticated;

-- الموظف يفتح الرابط: بياناته + حالة الطلب + الشعار. ما يرجع أي شي ثاني.
create or replace function public.sm_xtime_get(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_xtime; v_logo text;
begin
  select * into r from public.sm_xtime where token = p_token;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  select data->>'img' into v_logo from public.sm_reference where id = 'xtime_logo';
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed','logo',v_logo); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired','logo',v_logo); end if;
  return jsonb_build_object('ok',true,'name',r.employee_name,'badge',r.badge,'date',r.form_date,'expires_at',r.expires_at,'logo',v_logo);
end $$;

-- الموظف يرسل: الساعات/السبب/الملاحظات + التوقيع. مرة وحدة وقبل انتهاء الـ 8 ساعات.
create or replace function public.sm_xtime_submit(p_token uuid, p_fields jsonb, p_sig text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_xtime;
begin
  select * into r from public.sm_xtime where token = p_token for update;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed'); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired'); end if;
  if p_sig is null or p_sig !~ '^data:image/png;base64,' or length(p_sig) > 400000 then return jsonb_build_object('ok',false,'error','bad_signature'); end if;
  if jsonb_typeof(p_fields) <> 'object' or length(p_fields::text) > 4000 then return jsonb_build_object('ok',false,'error','bad_fields'); end if;
  update public.sm_xtime set fields = p_fields, emp_sig = p_sig, signed_at = now(), status = 'signed' where token = p_token;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.sm_xtime_get(uuid) from public;
revoke all on function public.sm_xtime_submit(uuid,jsonb,text) from public;
grant execute on function public.sm_xtime_get(uuid) to anon, authenticated;
grant execute on function public.sm_xtime_submit(uuid,jsonb,text) to anon, authenticated;
