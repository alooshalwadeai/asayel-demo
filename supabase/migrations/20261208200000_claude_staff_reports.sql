-- «التقارير والطباعة» من بيانات البرنامج الحقيقية (طلب علي).
-- دالة واحدة للقراءة فقط، لمن يملك صلاحية فتح صفحة التقارير (pg_reports) أو المدير.
-- تقرير الإيواء لا يُرسل إلا لمن يملك صلاحية عرض الإيواء (private.sh_can('view')).

create or replace function public.staff_reports()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare sh boolean := private.sh_can('view');
begin
  if not private.can_stage('pg_reports') then raise exception 'التقارير لمن يمنحه المدير صلاحية صفحة التقارير'; end if;
  return jsonb_build_object(
    'at', to_char(now() at time zone 'Asia/Riyadh', 'YYYY-MM-DD HH24:MI'),
    'shelter_ok', sh,
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'ref', o.ref, 'cust', o.cust_name, 'ph', o.cust_phone, 'worker', o.worker_name, 'nat', o.nat,
        'stage', o.stage, 'stage_name', private.stage_name(o.stage),
        'stage_at', (o.stage_at at time zone 'Asia/Riyadh')::date,
        'created', (o.created_at at time zone 'Asia/Riyadh')::date,
        'arrival', o.arrival_date, 'visa', o.visa, 'musaned', o.musaned_no,
        'due', o.cust_due, 'due_note', o.cust_due_note, 'due_at', (o.cust_due_at at time zone 'Asia/Riyadh')::date
      ) order by o.stage_at desc nulls last, o.ref desc)
      from public.rec_orders o where o.status <> 'cancelled'), '[]'::jsonb),
    'customers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', a.name, 'ph', a.ph, 'at', (a.created_at at time zone 'Asia/Riyadh')::date,
        'legacy', coalesce(a.profile->>'legacy', '') in ('true', '1'),
        'wa', coalesce(a.profile->>'wa', '') in ('true', '1'),
        'blocked', a.blocked_at is not null,
        'orders', (select count(*) from public.rec_orders r where (r.cust_phone = a.ph or r.cust_phone = any(a.linked_phones)) and r.status <> 'cancelled')
      ) order by a.created_at desc)
      from public.cust_accounts a where a.deleted_at is null), '[]'::jsonb),
    'shelter', case when sh then coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', s.record->>'name', 'nat', s.record->>'nationality', 'pp', s.record->>'passport',
        'sponsor', s.record->>'sponsor', 'office', s.record->>'office', 'reason', s.record->>'reason',
        'status', s.record->>'status', 'since', nullif(s.record->>'shelter', ''),
        'archived', (s.archived_at at time zone 'Asia/Riyadh')::date, 'kind', s.archive_kind
      ) order by s.archived_at desc nulls first, s.record->>'shelter' desc)
      from public.shelter_residents s where s.deleted_at is null), '[]'::jsonb) else '[]'::jsonb end
  );
end $$;
revoke all on function public.staff_reports() from public, anon;
grant execute on function public.staff_reports() to authenticated;
