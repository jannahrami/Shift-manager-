-- =========================================================
-- حسابات القراءة فقط (لكل موظف حسابه) — بدل حساب Guest المشترك
-- المرحلة 1 (إضافة فقط، ما تغيّر شي موجود): جدول sm_viewers + دالة sm_is_viewer
-- الحسابات تنشأ من صفحة «حسابات القراءة» عن طريق Edge Function sm-viewers (الأدمن فقط)
-- آمن لإعادة التشغيل
-- =========================================================
create table if not exists public.sm_viewers(
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.sm_viewers enable row level security;
revoke all on public.sm_viewers from anon;
drop policy if exists sm_viewers_admin on public.sm_viewers;
drop policy if exists sm_viewers_self on public.sm_viewers;
create policy sm_viewers_admin on public.sm_viewers for select to authenticated using (public.lp_is_admin());
create policy sm_viewers_self  on public.sm_viewers for select to authenticated using (user_id = auth.uid());

create or replace function public.sm_is_viewer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.sm_viewers where user_id = auth.uid() and active)
$$;
revoke all on function public.sm_is_viewer() from public, anon;
grant execute on function public.sm_is_viewer() to authenticated;

-- =========================================================
-- المرحلة 2 (بعد الموافقة): القراءة للأدمن + حسابات القراءة المفعّلة، وإلغاء حساب Guest المشترك
-- =========================================================
-- drop policy if exists sm_state_read on public.shift_manager_state;
-- create policy sm_state_read on public.shift_manager_state for select to authenticated using (public.lp_is_admin() or public.sm_is_viewer());
-- drop policy if exists smc_read on public.shift_manager_config;
-- create policy smc_read on public.shift_manager_config for select to authenticated using (public.lp_is_admin() or public.sm_is_viewer());
