-- «العقود الملغاة» (طلب المالك 14/12/2026): إلغاء عقد من «متابعة الاستقدام» بسبب مكتوب.
-- يخرج الطلب من المتابعة والحسابات (status = cancelled)، ويُسجَّل المبلغ المسترد للعميل، وترجع العاملة ضمن المرشحات،
-- ويبقى العميل وبياناته وسبب الإلغاء ومن ألغاه في السجل. لا حذف نهائي لأي طلب.
-- الصلاحية كما هي في recorder_guard: قبل العقد «rec_pay»، وبعد العقد في مساند المدير فقط.

create table if not exists public.rec_cancels (
  order_id uuid primary key references public.rec_orders(id) on delete restrict,
  reason text not null check (char_length(reason) between 3 and 500),
  stage smallint not null,
  paid numeric not null default 0 check (paid >= 0),
  refund numeric not null default 0 check (refund >= 0),
  worker_back boolean not null default false,
  by_id uuid, by_name text not null default '',
  at timestamptz not null default now()
);
alter table public.rec_cancels enable row level security;
revoke all on public.rec_cancels from public, anon, authenticated;

create or replace function public.staff_rec_cancel(p_id uuid, p_reason text, p_refund numeric default null, p_back boolean default true)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare o public.rec_orders; who text; why text := btrim(coalesce(p_reason, '')); pd numeric; rf numeric; v_pp text; back boolean := coalesce(p_back, true);
begin
  if not private.is_staff() then raise exception 'للموظفين فقط'; end if;
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if not private.can_stage_nat('rec_pay', o.nat) then raise exception 'ليس لديك صلاحية إلغاء العقد'; end if;
  if (o.contract_at is not null or o.stage >= 2) and not private.is_manager() then raise exception 'إلغاء الطلب بعد العقد في مساند للمدير فقط'; end if;
  if o.status = 'cancelled' then raise exception 'هذا العقد ملغي من قبل'; end if;
  if o.status <> 'paid' then raise exception 'هذا الطلب لم يُسدَّد · ألغه من «الحجز والسداد»'; end if;
  if o.stage >= 9 then raise exception 'تم تسليم العاملة للعميل · لا يمكن إلغاء العقد'; end if;
  if char_length(why) < 3 then raise exception 'اكتب سبب الإلغاء'; end if;
  if char_length(why) > 500 then raise exception 'السبب طويل · اختصره إلى 500 حرف'; end if;
  -- المبلغ معروف في الطلبات الجديدة فيُسترد المدفوع كاملًا، وفي الطلبات المنقولة (بلا مبلغ) يكتبه الموظف
  if coalesce(o.total, 0) > 0 then pd := greatest(o.total - coalesce(o.cust_due, 0), 0); rf := pd;
  else
    rf := round(coalesce(p_refund, 0), 2); pd := rf;
    if rf < 0 or rf > 1000000 then raise exception 'المبلغ المسترد غير صحيح'; end if;
  end if;
  select s.name into who from public.staff s where s.id = auth.uid();

  update public.rec_orders set status = 'cancelled', updated_at = now() where id = o.id;

  v_pp := nullif(upper(regexp_replace(coalesce(o.worker_passport, ''), '\s', '', 'g')), '');
  if back and coalesce(btrim(o.worker_name), '') <> '' and coalesce(btrim(o.nat), '') <> '' then
    delete from public.removed_workers r where r.order_id = o.id and r.worker = o.worker_name and r.nat = o.nat;
    if not exists (select 1 from public.cvs c where (v_pp is not null and upper(regexp_replace(coalesce(c.pp, ''), '\s', '', 'g')) = v_pp) or (c.n = o.worker_name and c.co = o.nat)) then
      insert into public.cvs (n, co, pp, rel, ag, age)
      values (left(o.worker_name, 80), o.nat, v_pp, case when o.religion in ('مسلمة', 'مسيحية', 'غير مسلمة') then o.religion end, nullif(btrim(coalesce(o.agent_name, '')), ''),
        case when o.worker_dob is not null then extract(year from age(o.worker_dob))::int end);
    end if;
  else back := false; end if;

  insert into public.rec_cancels (order_id, reason, stage, paid, refund, worker_back, by_id, by_name)
  values (o.id, why, o.stage, pd, rf, back, auth.uid(), coalesce(who, ''))
  on conflict (order_id) do update set reason = excluded.reason, stage = excluded.stage, paid = excluded.paid, refund = excluded.refund,
    worker_back = excluded.worker_back, by_id = excluded.by_id, by_name = excluded.by_name, at = now();
  perform private.audit('إلغاء عقد', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name, '') || ' · ' || coalesce(o.worker_name, '') || ' · السبب: ' || why
    || case when rf > 0 then ' · المسترد للعميل ' || rf::text || ' ر.س' else '' end, private.stage_name(o.stage), 'ملغي');
  return jsonb_build_object('ok', true, 'refund', rf, 'back', back);
end $$;

create or replace function public.staff_rec_cancels() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.can_stage('rec_pay') then raise exception 'ليس لديك صلاحية «العقود الملغاة»'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'cust', coalesce(o.cust_name, ''), 'phone', coalesce(o.cust_phone, ''),
      'nid', coalesce((select c.nid from public.cust_accounts c where c.ph = o.cust_phone or o.cust_phone = any(c.linked_phones) order by (c.ph = o.cust_phone) desc limit 1), ''),
      'visa', coalesce(o.visa, ''), 'musaned', coalesce(o.musaned_no, ''), 'city', coalesce(o.destination, ''), 'worker', coalesce(o.worker_name, ''), 'passport', coalesce(o.worker_passport, ''),
      'nat', coalesce(o.nat, ''), 'agent', coalesce(o.agent_name, ''), 'stage', private.stage_name(x.stage), 'reason', x.reason, 'refund', x.refund, 'back', x.worker_back, 'by', x.by_name,
      'at', to_char(x.at at time zone 'Asia/Riyadh', 'YYYY/MM/DD HH24:MI')) order by x.at desc), '[]')
    from public.rec_cancels x join public.rec_orders o on o.id = x.order_id
    where o.status = 'cancelled' and private.can_stage_nat('rec_pay', o.nat));
end $$;

revoke all on function public.staff_rec_cancel(uuid, text, numeric, boolean), public.staff_rec_cancels() from public, anon;
grant execute on function public.staff_rec_cancel(uuid, text, numeric, boolean), public.staff_rec_cancels() to authenticated;
