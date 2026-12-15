-- تغيير العاملة بعد الفحص الطبي (طلب المالك 15/12/2026) · بعد 20261117190000.
-- 1) العميل المسجّل يختار البديلة من حسابه (برمز دخوله) حتى لو كان طلبه من «قبل البرنامج» وليس له حجز.
-- 2) إذا اختار العميل بنفسه يصل تنويه في الجرس 🔔 للمدير ولمن لديه صلاحية استبدال العاملة لنفس الجنسية.

-- الاختيار نفسه: يُستدعى من الدالتين بعد التحقق من صاحب الطلب
create or replace function private.med_pick(p_id uuid, p_cv uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare o public.rec_orders; cv public.cvs; pp text; nid bigint;
begin
  select * into o from public.rec_orders where id = p_id for update;
  if o.id is null or o.med_fail_at is null or o.status <> 'paid' or o.stage not in (2, 3) then raise exception 'لا يوجد طلب استبدال على هذا الحجز'; end if;
  if not exists (select 1 from jsonb_array_elements(private.med_options(o)) e where (e->>'id')::uuid = p_cv) then raise exception 'هذه العاملة لم تعد متاحة · اختر غيرها'; end if;
  select * into cv from public.cvs where id = p_cv;
  pp := nullif(upper(trim(coalesce(cv.pp, ''))), '');
  perform pg_advisory_xact_lock(2, hashtext(cv.n || '/' || cv.co));
  if not exists (select 1 from jsonb_array_elements(private.med_options(o)) e where (e->>'id')::uuid = p_cv) then raise exception 'هذه العاملة لم تعد متاحة · اختر غيرها'; end if;
  if o.worker_passport is not null then insert into asayel_booking.rejected values (o.id, o.worker_passport, o.worker_name, o.nat) on conflict do nothing; end if;
  perform set_config('asayel.medswap', '1', true);
  update public.rec_orders set worker_name = cv.n, worker_passport = pp, med_fail_at = null, updated_at = now(),
    replaced = replaced || jsonb_build_array(jsonb_build_object('from', o.worker_name, 'to', cv.n, 'pp', pp, 'reason', coalesce(o.med_fail_reason, 'لم تجتز الفحص الطبي'), 'by', 'اختيار العميل', 'at', now()))
  where id = p_id;
  perform set_config('asayel.medswap', '', true);
  update asayel_booking.holds set worker = cv.n where id = p_id::text;
  insert into public.audit_log(actor, action, section, details, before, after)
  values ('العميل', 'تغيير العاملة', 'متابعة الاستقدام', 'طلب #' || o.ref || ' · ' || coalesce(o.cust_name, '') || ' · اختار العميل البديلة بعد الفحص الطبي', o.worker_name || ' · ' || o.nat, cv.n || ' · ' || cv.co || coalesce(' · جواز ' || pp, ''));
  insert into public.notices(sender, sender_name, body) values ('00000000-0000-0000-0000-000000000000', 'حساب العميل',
    left('🔁 اختار العميل ' || coalesce(o.cust_name, '') || ' عاملة بديلة من البرنامج.' || E'\n' || 'الطلب: #' || o.ref || coalesce(' · الجوال: ' || o.cust_phone, '') || E'\n'
      || 'العاملة السابقة: ' || coalesce(o.worker_name, '') || ' (لم تجتز الفحص الطبي)' || E'\n' || 'العاملة الجديدة: ' || cv.n || ' · ' || cv.co || coalesce(' · جواز ' || pp, '') || E'\n'
      || 'الخطوة التالية: الفحص الطبي للعاملة الجديدة من «متابعة الاستقدام».', 3000)) returning id into nid;
  insert into public.notice_recipients(notice_id, staff_id) select nid, s.id from public.staff s
    where s.active and (s.is_manager or 'all' = any(s.perms) or ('med_swap' = any(s.perms) and (cardinality(s.countries) = 0 or exists (select 1 from unnest(s.countries) c where private.nat_norm(c) = private.nat_norm(o.nat)))));
  return jsonb_build_object('ok', true, 'worker', cv.n);
end $$;
revoke all on function private.med_pick(uuid, uuid) from public, anon, authenticated;

-- العميل الذي حجز من البرنامج (بمفتاح حجزه): كما كان، ومعه التنويه
create or replace function public.cust_medical_pick(p_id uuid, p_key uuid, p_cv uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from asayel_booking.holds h where h.id = p_id::text and h.owner_digest = sha256(uuid_send(p_key))) then raise exception 'تعذّر الوصول إلى الحجز'; end if;
  return private.med_pick(p_id, p_cv);
end $$;

-- هل الطلب لصاحب رمز الدخول؟ (نفس شرط cust_my_orders)
create or replace function private.cust_owns(p_token text, p_phone text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from private.cust_sessions s join public.cust_accounts a on a.ph = s.ph
    where s.token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and s.expires_at > now() and (p_phone = s.ph or p_phone = any(coalesce(a.linked_phones, '{}')))) $$;
revoke all on function private.cust_owns(text, text) from public, anon, authenticated;

-- طلبات العميل التي تنتظر اختيار بديلة، ومعها العاملات المتاحات
create or replace function public.cust_medical_mine(p_token text) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'ref', o.ref, 'old', o.worker_name, 'nat', o.nat, 'options', private.med_options(o)) order by o.med_fail_at), '[]'::jsonb)
  from public.rec_orders o where o.med_fail_at is not null and o.status = 'paid' and o.stage in (2, 3) and private.cust_owns(p_token, o.cust_phone) $$;

create or replace function public.cust_medical_pick_mine(p_token text, p_id uuid, p_cv uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from public.rec_orders o where o.id = p_id and private.cust_owns(p_token, o.cust_phone)) then raise exception 'سجّل دخولك من جديد ثم حاول مرة أخرى'; end if;
  return private.med_pick(p_id, p_cv);
end $$;
revoke all on function public.cust_medical_mine(text), public.cust_medical_pick_mine(text, uuid, uuid) from public;
grant execute on function public.cust_medical_mine(text), public.cust_medical_pick_mine(text, uuid, uuid) to anon, authenticated;
