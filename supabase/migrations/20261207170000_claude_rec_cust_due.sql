-- «باقي عند الكفيل»: مبلغ متبقٍّ على العميل يظهر في كل المراحل، ويُذكَّر به عند الوصول للمكتب والتسليم
alter table public.rec_orders
  add column if not exists cust_due numeric(12,2) not null default 0 check (cust_due >= 0),
  add column if not exists cust_due_note text check (char_length(cust_due_note) <= 200),
  add column if not exists cust_due_at timestamptz,
  add column if not exists cust_due_by text;

create or replace function public.rec_set_due(p_id uuid, p_amount numeric, p_note text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $f$
declare o public.rec_orders; who text; a numeric := round(coalesce(p_amount, 0), 2);
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null then raise exception 'الطلب غير موجود'; end if;
  if not (private.is_manager() or private.can_stage_nat('rec_pay', o.nat) or private.can_stage_nat('rec_adj', o.nat)) then
    raise exception 'no_perm' using hint = 'تعديل «باقي عند الكفيل» لمن لديه صلاحية السداد أو تعديل المبلغ';
  end if;
  if a < 0 or a > 100000 then raise exception 'المبلغ غير صحيح'; end if;
  select name into who from public.staff where id = auth.uid();
  update public.rec_orders set cust_due = a, cust_due_note = nullif(left(trim(coalesce(p_note, '')), 200), ''),
    cust_due_at = now(), cust_due_by = who, updated_at = now() where id = p_id;
  perform private.audit('تعديل', 'الحجز والسداد', 'باقي عند الكفيل · طلب #' || o.ref || ' · ' || o.cust_name,
    o.cust_due::text, a::text);
  return jsonb_build_object('ok', true, 'cust_due', a);
end $f$;
revoke all on function public.rec_set_due(uuid, numeric, text) from public, anon;
grant execute on function public.rec_set_due(uuid, numeric, text) to authenticated;
