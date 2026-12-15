-- «الخزنة»: مقدم نقل (طلب المالك 15/12/2026) · بعد 20261214200000.
-- لكل حركة نوع: bal = رصيد العاملة (وهو الأصل لكل ما سبق)، adv = مقدم نقل. لكل نوع باقٍ مستقل، والتسليم من أحدهما لا ينقص الآخر.
-- سبب الإضافة صار اختياريًا، وسبب التسليم والإلغاء باقٍ مطلوبًا.
alter table public.safe_moves add column if not exists box text not null default 'bal' check (box in ('bal', 'adv'));

create or replace function private.safe_bal(p_worker uuid, p_way text, p_box text) returns numeric language sql stable security definer set search_path to '' as $$
  select coalesce(sum(case when m.kind = 'in' then m.amount else -m.amount end), 0)
  from public.safe_moves m where m.worker_id = p_worker and m.way = p_way and m.box = p_box and m.void_at is null $$;

create or replace function public.staff_safe() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.safe_guard();
  return jsonb_build_object(
    'today', (now() at time zone 'Asia/Riyadh')::date,
    'workers', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'passport', w.passport, 'sponsor', w.sponsor,
        'cash', private.safe_bal(w.id, 'cash', 'bal'), 'bank', private.safe_bal(w.id, 'bank', 'bal'),
        'adv_cash', private.safe_bal(w.id, 'cash', 'adv'), 'adv_bank', private.safe_bal(w.id, 'bank', 'adv')) order by w.created_at desc), '[]') from public.safe_workers w),
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'w', m.worker_id, 'kind', m.kind, 'box', m.box, 'way', m.way, 'amount', m.amount, 'note', m.note,
        'by', m.by_name, 'at', to_char(m.created_at at time zone 'Asia/Riyadh', 'YYYY/MM/DD HH24:MI'),
        'void', m.void_at is not null, 'void_by', m.void_by, 'void_note', m.void_note) order by m.id), '[]') from public.safe_moves m));
end $$;

drop function if exists public.staff_safe_in(uuid, text, text, text, numeric, text, text);
create or replace function public.staff_safe_in(p_op uuid, p_name text, p_passport text, p_sponsor text, p_amount numeric, p_way text, p_note text, p_box text default 'bal')
returns uuid language plpgsql security definer set search_path to '' as $$
declare k text := private.safe_pass(p_passport); w public.safe_workers; a numeric := round(p_amount, 2); nt text := left(btrim(coalesce(p_note, '')), 300); m public.safe_moves;
begin
  perform private.safe_guard();
  if p_op is null then raise exception 'حدّث الصفحة وحاول مرة ثانية'; end if;
  select * into m from public.safe_moves where op = p_op; if found then return m.worker_id; end if;
  if k !~ '^[A-Z0-9]{5,15}$' then raise exception 'اكتب رقم الجواز صحيحًا (حروف إنجليزية وأرقام)'; end if;
  if a is null or a <= 0 or a > 1000000 then raise exception 'المبلغ غير صحيح'; end if;
  if p_way is null or p_way not in ('cash', 'bank') then raise exception 'اختر كاش أو تحويل'; end if;
  if p_box is null or p_box not in ('bal', 'adv') then raise exception 'اختر نوع المبلغ'; end if;
  select * into w from public.safe_workers where passport = k for update;
  if not found then
    if btrim(coalesce(p_name, '')) = '' then raise exception 'اكتب اسم العاملة'; end if;
    if btrim(coalesce(p_sponsor, '')) = '' then raise exception 'اكتب اسم الكفيل'; end if;
    insert into public.safe_workers(name, passport, sponsor) values (left(btrim(p_name), 120), k, left(btrim(p_sponsor), 120))
      on conflict (passport) do update set passport = excluded.passport returning * into w;
  end if;
  insert into public.safe_moves(op, worker_id, kind, box, way, amount, note, by_id, by_name)
    values (p_op, w.id, 'in', p_box, p_way, a, nt, auth.uid(), (select s.name from public.staff s where s.id = auth.uid()));
  perform private.audit('إضافة مبلغ', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || case p_box when 'adv' then 'مقدم نقل · ' else '' end || a::text || ' ر.س ' || case p_way when 'cash' then 'كاش' else 'تحويل' end || case when nt = '' then '' else ' · ' || nt end, null, null);
  return w.id;
end $$;

drop function if exists public.staff_safe_out(uuid, uuid, numeric, text, text);
create or replace function public.staff_safe_out(p_op uuid, p_worker uuid, p_amount numeric, p_way text, p_note text, p_box text default 'bal')
returns void language plpgsql security definer set search_path to '' as $$
declare w public.safe_workers; a numeric := round(p_amount, 2); b numeric; nt text := left(btrim(coalesce(p_note, '')), 300);
begin
  perform private.safe_guard();
  if p_op is null then raise exception 'حدّث الصفحة وحاول مرة ثانية'; end if;
  if a is null or a <= 0 then raise exception 'المبلغ غير صحيح'; end if;
  if p_way is null or p_way not in ('cash', 'bank') then raise exception 'اختر كاش أو تحويل'; end if;
  if p_box is null or p_box not in ('bal', 'adv') then raise exception 'اختر نوع المبلغ'; end if;
  if nt = '' then raise exception 'اكتب السبب'; end if;
  select * into w from public.safe_workers where id = p_worker for update;
  if not found then raise exception 'العاملة غير موجودة في الخزنة'; end if;
  perform 1 from public.safe_moves where op = p_op; if found then return; end if;
  b := private.safe_bal(w.id, p_way, p_box);
  if a > b then raise exception 'المبلغ أكبر من % % (%)', case p_box when 'adv' then 'باقي مقدم النقل' else 'رصيدها' end, case p_way when 'cash' then 'الكاش' else 'التحويل' end, b::text || ' ر.س'; end if;
  insert into public.safe_moves(op, worker_id, kind, box, way, amount, note, by_id, by_name)
    values (p_op, w.id, 'out', p_box, p_way, a, nt, auth.uid(), (select s.name from public.staff s where s.id = auth.uid()));
  perform private.audit('تسليم مبلغ', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || case p_box when 'adv' then 'مقدم نقل · ' else '' end || a::text || ' ر.س ' || case p_way when 'cash' then 'كاش' else 'تحويل' end || ' · ' || nt, b::text, (b - a)::text);
end $$;

create or replace function public.staff_safe_void(p_id bigint, p_note text)
returns void language plpgsql security definer set search_path to '' as $$
declare m public.safe_moves; w public.safe_workers; nt text := left(btrim(coalesce(p_note, '')), 300);
begin
  perform private.safe_guard();
  if nt = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  select x.* into w from public.safe_workers x join public.safe_moves y on y.worker_id = x.id where y.id = p_id for update of x;
  if not found then raise exception 'الحركة غير موجودة'; end if;
  select * into m from public.safe_moves where id = p_id;
  if m.void_at is not null then raise exception 'هذه الحركة ملغاة من قبل'; end if;
  if m.kind = 'in' and private.safe_bal(w.id, m.way, m.box) < m.amount then raise exception 'لا يمكن إلغاء هذا المبلغ لأنه سُلِّم منه · ألغِ التسليم أولًا'; end if;
  update public.safe_moves set void_at = now(), void_note = nt, void_by = (select s.name from public.staff s where s.id = auth.uid()) where id = p_id;
  perform private.audit('إلغاء حركة', 'الخزنة', w.name || ' · ' || w.passport || ' · ' || case m.box when 'adv' then 'مقدم نقل · ' else '' end || case m.kind when 'in' then 'إضافة ' else 'تسليم ' end || m.amount::text || ' ر.س · السبب: ' || nt, m.amount::text, null);
end $$;

drop function if exists private.safe_bal(uuid, text);
revoke all on function private.safe_bal(uuid, text, text) from public, anon, authenticated;
revoke all on function public.staff_safe_in(uuid, text, text, text, numeric, text, text, text), public.staff_safe_out(uuid, uuid, numeric, text, text, text) from public, anon;
grant execute on function public.staff_safe_in(uuid, text, text, text, numeric, text, text, text), public.staff_safe_out(uuid, uuid, numeric, text, text, text) to authenticated;
