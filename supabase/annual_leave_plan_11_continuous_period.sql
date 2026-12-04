-- =========================================================
-- خطة الإجازة — المرحلة 11 (2026-12-04): قاعدة اختيار التواريخ للموظف
--   فترة وحدة متواصلة بس (الفترتين للأدمن من "تعديل التواريخ").
--   شفتين كاملة على الأقل كل أيامها داخل الشهر المعتمد.
--   أيام إضافية مسموحة قبل أو بعد (أي طول)، ما تعوّض شفت: العدد المطلوب يتحسب بالشفتات الكاملة.
--   باقي الفحوص مثل ما هي: الحد الأعلى للشفتات، رصيد آخر السنة، الشفت الممتلئ، المواعيد.
-- آمن لإعادة التشغيل
-- =========================================================
create or replace function public.lp_submit_dates(p_token uuid, p_periods jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_link public.leave_plan_links; v_plan public.leave_plans;
  v_min int; v_maxs int; v_total int := 0; v_inmonth int := 0; v_days int := 0; v_bal numeric;
  v_s date; v_e date; v_mstart date; v_mend date; v_full record;
begin
  select * into v_link from public.leave_plan_links where token = p_token;
  if not found then return jsonb_build_object('ok', false, 'error', 'invalid_link'); end if;
  perform pg_advisory_xact_lock(hashtext('leave_plan'), v_link.year);

  select * into v_plan from public.leave_plans where year = v_link.year and employee_id = v_link.employee_id;
  if v_plan.employee_id is null or v_plan.status <> 'approved' then return jsonb_build_object('ok', false, 'error', 'not_approved'); end if;
  if v_plan.dates_status = 'approved' then return jsonb_build_object('ok', false, 'error', 'already_approved'); end if;
  if coalesce(v_plan.dates_status,'') <> 'rejected' and exists (
       select 1 from public.leave_plan_settings s where s.year = v_link.year and s.dates_deadline is not null and public.lp_today() > s.dates_deadline) then
    return jsonb_build_object('ok', false, 'error', 'dates_closed');
  end if;

  if jsonb_typeof(p_periods) <> 'array' or jsonb_array_length(p_periods) < 1 then return jsonb_build_object('ok', false, 'error', 'bad_periods'); end if;
  if jsonb_array_length(p_periods) > 1 then return jsonb_build_object('ok', false, 'error', 'one_period'); end if;
  if coalesce(p_periods->0->>'start','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_periods->0->>'end','') !~ '^\d{4}-\d{2}-\d{2}$' then
    return jsonb_build_object('ok', false, 'error', 'bad_periods');
  end if;
  begin v_s := (p_periods->0->>'start')::date; v_e := (p_periods->0->>'end')::date;
  exception when others then return jsonb_build_object('ok', false, 'error', 'bad_periods'); end;
  if v_e < v_s or v_e - v_s > 70 then return jsonb_build_object('ok', false, 'error', 'bad_periods'); end if;

  v_min := public.lp_required_shifts(v_link.year, v_link.employee_id::text, v_plan.assigned_month);
  v_maxs := public.lp_max_shifts(v_plan.assigned_month);
  v_mstart := make_date(v_link.year, v_plan.assigned_month, 1);
  v_mend := (v_mstart + interval '1 month' - interval '1 day')::date;

  -- الشفتات الكاملة داخل الفترة (بداية الشفت = مؤشر 0 أو 9 أو 18، و7 أيام كلها داخل الفترة)
  select count(*), count(*) filter (where g::date >= v_mstart and g::date + 6 <= v_mend)
    into v_total, v_inmonth
    from generate_series(v_s, v_e - 6, interval '1 day') g
   where public.lp_shift_idx(g::date) in (0, 9, 18);
  v_days := v_e - v_s + 1;

  if v_inmonth < 2 then return jsonb_build_object('ok', false, 'error', 'month_shifts'); end if;
  if v_total < v_min or v_total > v_maxs then
    return jsonb_build_object('ok', false, 'error', 'wrong_count', 'required', v_min, 'max', v_maxs, 'got', v_total);
  end if;
  if public.lp_is_year_end(v_plan.assigned_month) then
    v_bal := public.lp_projected_balance(v_link.year, v_link.employee_id, v_plan.leave_ids);
    if v_bal is not null and v_bal - v_days > 9 then
      return jsonb_build_object('ok', false, 'error', 'balance_left', 'balance', v_bal, 'min_days', v_bal - 9, 'got_days', v_days);
    end if;
  end if;

  select l.day, l.n, public.lp_day_cap(l.day) as cap into v_full
    from public.lp_day_load(v_link.year, v_link.employee_id, v_s, v_e) l
   where public.lp_day_cap(l.day) is not null and l.n >= public.lp_day_cap(l.day) and l.day between v_s and v_e
   order by l.day limit 1;
  if v_full.day is not null then return jsonb_build_object('ok', false, 'error', 'shift_full', 'date', v_full.day::text, 'cap', v_full.cap); end if;

  update public.leave_plans
     set periods = jsonb_build_array(jsonb_build_object('start', v_s::text, 'end', v_e::text)), dates_status = 'submitted', dates_note = '', dates_submitted_at = now(), updated_at = now()
   where year = v_link.year and employee_id = v_link.employee_id;
  return jsonb_build_object('ok', true, 'periods', jsonb_build_array(jsonb_build_object('start', v_s::text, 'end', v_e::text)));
end $function$;
