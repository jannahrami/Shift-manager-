-- =========================================================
-- قسم "مرجع": حالات العمليات الأمنية وإجراءاتها (بالعربي).
-- المحتوى في قاعدة البيانات مو في الكود (الوثيقة ملك الشركة والموقع عام).
-- القراءة للأدمن فقط، وما فيه تعديل من الموقع (ثابت). آمن لإعادة التشغيل.
-- =========================================================
create table if not exists public.sm_reference(
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.sm_reference enable row level security;
drop policy if exists sm_reference_read on public.sm_reference;
create policy sm_reference_read on public.sm_reference for select to authenticated using (public.lp_is_admin());
revoke all on public.sm_reference from anon;
revoke insert, update, delete on public.sm_reference from authenticated;
grant select on public.sm_reference to authenticated;
