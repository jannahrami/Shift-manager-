-- =========================================================
-- خطة الإجازة — المرحلة 10: أقل عدد شفتات حسب مجموع الرصيد (كل أشهر السنة)
--   مجموع الرصيد = الباقي له من السنة الحالية كامل (بدون حد) + 30 لكل سنة جاية.
--   مجموع 35 يوم أو أكثر → أقل شي 3 شفتات.  أقل من 35 → أقل شي شفتين.
--   الحد الأعلى ما تغيّر (lp_max_shifts)، وشرط آخر السنة (ما يبقى أكثر من 9) باقي.
-- شغّله بعد annual_leave_plan_8_balance_shifts.sql — آمن لإعادة التشغيل
-- =========================================================

create or replace function public.lp_total_balance(p_year int, p_emp text)
returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_bal numeric;
  v_cur int := extract(year from public.lp_today())::int;
begin
  select coalesce(nullif(e->>'leaveBalance','')::numeric, 0) into v_bal
    from public.shift_manager_state s, jsonb_array_elements(coalesce(s.data->'employees','[]'::jsonb)) e
   where s.id = 'main' and e->>'id' = p_emp limit 1;
  if v_bal is null then return null; end if;
  if p_year > v_cur then return greatest(v_bal, 0) + 30 * (p_year - v_cur); end if;
  return v_bal;
end $$;
revoke all on function public.lp_total_balance(int, text) from public, anon, authenticated;

create or replace function public.lp_required_shifts(p_year int, p_emp text, m int)
returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select case when coalesce(public.lp_total_balance(p_year, p_emp), 0) >= 35 then 3 else 2 end
$$;
revoke all on function public.lp_required_shifts(int, text, int) from public, anon, authenticated;
