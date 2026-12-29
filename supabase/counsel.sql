-- =========================================================
-- نموذج Counseling Session (تأخير / استئذان): الأدمن ينشئ النموذج لموظف → رابط خاص (8 ساعات) →
-- الموظف يقرأ ويوقّع من الجوال → يرجع للأدمن → الأدمن يوقّع → طباعة / PDF.
-- الجدول للأدمن فقط. الموظف يوصل بس عن طريق الدالتين (بالرمز). آمن لإعادة التشغيل.
-- =========================================================
create table if not exists public.sm_counsel(
  token uuid primary key default gen_random_uuid(),
  employee_id text not null,
  employee_name text not null default '',
  badge text not null default '',
  kind text not null check (kind in ('late','excuse')),
  form_date date not null default current_date,
  items jsonb not null default '[]'::jsonb,
  total text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '8 hours',
  status text not null default 'sent' check (status in ('sent','signed','approved','cancelled')),
  emp_sig text,
  signed_at timestamptz,
  admin_sig text,
  approved_at timestamptz,
  recorded boolean not null default false
);
alter table public.sm_counsel enable row level security;
drop policy if exists sm_counsel_admin on public.sm_counsel;
create policy sm_counsel_admin on public.sm_counsel for all to authenticated using (public.lp_is_admin()) with check (public.lp_is_admin());
revoke all on public.sm_counsel from anon;
grant select, insert, update, delete on public.sm_counsel to authenticated;

create or replace function public.sm_counsel_get(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_counsel; v_logo text;
begin
  select * into r from public.sm_counsel where token = p_token;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  select data->>'img' into v_logo from public.sm_reference where id = 'xtime_logo';
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed','logo',v_logo); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired','logo',v_logo); end if;
  return jsonb_build_object('ok',true,'name',r.employee_name,'badge',r.badge,'kind',r.kind,'date',r.form_date,'items',r.items,'total',r.total,'expires_at',r.expires_at,'logo',v_logo);
end $$;

create or replace function public.sm_counsel_submit(p_token uuid, p_sig text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_counsel;
begin
  select * into r from public.sm_counsel where token = p_token for update;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed'); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired'); end if;
  if p_sig is null or p_sig !~ '^data:image/png;base64,' or length(p_sig) > 400000 then return jsonb_build_object('ok',false,'error','bad_signature'); end if;
  update public.sm_counsel set emp_sig = p_sig, signed_at = now(), status = 'signed' where token = p_token;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.sm_counsel_get(uuid) from public;
revoke all on function public.sm_counsel_submit(uuid,text) from public;
grant execute on function public.sm_counsel_get(uuid) to anon, authenticated;
grant execute on function public.sm_counsel_submit(uuid,text) to anon, authenticated;
