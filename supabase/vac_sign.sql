-- =========================================================
-- توقيع الموافقة على الإجازة السنوية: الأدمن ينشئ رابط لكل موظف (يوم واحد) →
-- الموظف يشوف شهر إجازته ويوقّع → التوقيع يرجع للأدمن ويتصدّر في إكسل Vacation Plan.
-- الجدول للأدمن فقط. الموظف يوصل بس عن طريق الدالتين (بالرمز). آمن لإعادة التشغيل.
-- =========================================================
create table if not exists public.sm_vac_sign(
  token uuid primary key default gen_random_uuid(),
  year int not null,
  employee_id text not null,
  employee_name text not null default '',
  badge text not null default '',
  month int not null check (month between 1 and 12),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 day',
  status text not null default 'sent' check (status in ('sent','signed','cancelled')),
  sig text,
  signed_at timestamptz
);
create index if not exists sm_vac_sign_year on public.sm_vac_sign(year, employee_id);
alter table public.sm_vac_sign enable row level security;
drop policy if exists sm_vac_sign_admin on public.sm_vac_sign;
create policy sm_vac_sign_admin on public.sm_vac_sign for all to authenticated using (public.lp_is_admin()) with check (public.lp_is_admin());
revoke all on public.sm_vac_sign from anon;
grant select, insert, update, delete on public.sm_vac_sign to authenticated;

create or replace function public.sm_vac_get(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_vac_sign; v_logo text;
begin
  select * into r from public.sm_vac_sign where token = p_token;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  select data->>'img' into v_logo from public.sm_reference where id = 'xtime_logo';
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed','logo',v_logo); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired','logo',v_logo); end if;
  return jsonb_build_object('ok',true,'name',r.employee_name,'badge',r.badge,'year',r.year,'month',r.month,'expires_at',r.expires_at,'logo',v_logo);
end $$;

create or replace function public.sm_vac_submit(p_token uuid, p_sig text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.sm_vac_sign;
begin
  select * into r from public.sm_vac_sign where token = p_token for update;
  if not found or r.status = 'cancelled' then return jsonb_build_object('ok',false,'error','invalid_link'); end if;
  if r.status <> 'sent' then return jsonb_build_object('ok',false,'error','already_signed'); end if;
  if r.expires_at < now() then return jsonb_build_object('ok',false,'error','expired'); end if;
  if p_sig is null or p_sig !~ '^data:image/png;base64,' or length(p_sig) > 400000 then return jsonb_build_object('ok',false,'error','bad_signature'); end if;
  update public.sm_vac_sign set sig = p_sig, signed_at = now(), status = 'signed' where token = p_token;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.sm_vac_get(uuid) from public;
revoke all on function public.sm_vac_submit(uuid,text) from public;
grant execute on function public.sm_vac_get(uuid) to anon, authenticated;
grant execute on function public.sm_vac_submit(uuid,text) to anon, authenticated;
