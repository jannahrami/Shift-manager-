-- =========================================================
-- رابط السوبرفايزر لصفحة Employees highlight (عرض + تصدير فقط)
-- يحتاج: رمز الرابط (sm_share_links بنطاق 'highlight') + كلمة سر.
-- كلمة السر تنحفظ مشفّرة (bcrypt) في sm_share_secrets، وما تنكتب في الكود.
-- البيانات اللي ترجع: اسم الموظف ورقم الباج، والملاحظات والإنجازات (النوع/التاريخ/التفاصيل). بس.
-- آمن لإعادة التشغيل
-- =========================================================
alter table public.sm_share_links drop constraint if exists sm_share_links_scope_chk;
alter table public.sm_share_links add constraint sm_share_links_scope_chk check (scope = any (array['insights','leaveplan','highlight']));

create table if not exists public.sm_share_secrets (key text primary key, hash text not null, updated_at timestamptz not null default now());
alter table public.sm_share_secrets enable row level security;
revoke all on public.sm_share_secrets from anon, authenticated;

-- الأدمن يغيّر كلمة السر: select public.sm_set_share_password('highlight','...');
create or replace function public.sm_set_share_password(p_scope text, p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.lp_is_admin() then raise exception 'not allowed'; end if;
  if coalesce(length(p_password),0) < 6 then raise exception 'password too short'; end if;
  insert into public.sm_share_secrets(key,hash,updated_at) values (p_scope, crypt(p_password, gen_salt('bf')), now())
  on conflict (key) do update set hash = excluded.hash, updated_at = now();
  return true;
end $$;
revoke all on function public.sm_set_share_password(text,text) from public, anon;
grant execute on function public.sm_set_share_password(text,text) to authenticated;

create or replace function public.sm_highlight_view(p_token uuid, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_link public.sm_share_links; v_hash text; v_data jsonb;
begin
  select * into v_link from public.sm_share_links where token = p_token and not revoked and scope = 'highlight';
  if not found then return jsonb_build_object('ok', false, 'error', 'invalid_link'); end if;
  select hash into v_hash from public.sm_share_secrets where key = 'highlight';
  if v_hash is null or p_password is null or crypt(p_password, v_hash) <> v_hash then
    perform pg_sleep(1);
    return jsonb_build_object('ok', false, 'error', 'wrong_password');
  end if;
  update public.sm_share_links set last_seen = now() where token = p_token;
  select data into v_data from public.shift_manager_state where id = 'main';
  return jsonb_build_object('ok', true,
    'employees', coalesce((select jsonb_agg(jsonb_build_object('id',e->>'id','name',e->>'name','nameAr',e->>'nameAr','empId',e->>'empId')) from jsonb_array_elements(coalesce(v_data->'employees','[]'::jsonb)) e), '[]'::jsonb),
    'records', coalesce((select jsonb_agg(jsonb_build_object('employeeId',r->>'employeeId','type',r->>'type','date',r->>'date','note',r->>'note')) from jsonb_array_elements(coalesce(v_data->'records','[]'::jsonb)) r), '[]'::jsonb),
    'achievements', coalesce((select jsonb_agg(jsonb_build_object('employeeId',a->>'employeeId','type',a->>'type','date',a->>'date','note',a->>'note')) from jsonb_array_elements(coalesce(v_data->'achievements','[]'::jsonb)) a), '[]'::jsonb));
end $$;
revoke all on function public.sm_highlight_view(uuid,text) from public;
grant execute on function public.sm_highlight_view(uuid,text) to anon, authenticated;
