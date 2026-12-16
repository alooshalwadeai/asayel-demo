-- آراء العملاء: موافقة قبل الظهور، ورد الشركة، ومتابعة التقييم المنخفض، وطلب الرأي بعد التسليم (طلب المالك 16/12/2026). تعتمد على 20261216150000 و20261216210000.

alter table public.reviews add column if not exists r_deal smallint check (r_deal between 1 and 5), add column if not exists r_speed smallint check (r_speed between 1 and 5), add column if not exists r_worker smallint check (r_worker between 1 and 5),
  add column if not exists ok_at timestamptz, add column if not exists ok_by text, add column if not exists hide_why text, add column if not exists pin boolean not null default false,
  add column if not exists reply text, add column if not exists reply_by text, add column if not exists fu_by text, add column if not exists fu_note text, add column if not exists fu_done_at timestamptz;
update public.reviews set ok_at = updated_at where ok_at is null and not hidden; -- الآراء الظاهرة قبل هذا الترحيل تبقى ظاهرة
alter table public.wa_log drop constraint if exists wa_log_kind_check;
alter table public.wa_log add constraint wa_log_kind_check check (kind in ('ticket', 'swap', 'arrive', 'deliver', 'review'));

create or replace function private.rv_guard() returns void language plpgsql stable security definer set search_path to '' as $$
begin if not (private.is_manager() or private.can_stage('marketing') or private.can_stage('reviews_admin')) then raise exception 'ليس لديك صلاحية «آراء العملاء»'; end if; end $$;
-- جوالات صاحب الحساب: الأساسي والمرتبطة به
create or replace function private.rv_phones(p_ph text) returns text[] language sql stable security definer set search_path to '' as $$
  select array[p_ph] || coalesce((select a.linked_phones from public.cust_accounts a where a.ph = p_ph), '{}') $$;
-- هل استلم عاملته فعلًا
create or replace function private.rv_got(p_ph text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.rec_orders o where o.status = 'paid' and o.stage >= 9 and o.cust_phone = any(private.rv_phones(p_ph))) $$;
create or replace function private.rv_who(p_token text) returns text language sql stable security definer set search_path to '' as $$
  select a.ph from private.cust_sessions s join public.cust_accounts a on a.ph = s.ph where s.token_hash = extensions.digest(coalesce(p_token, ''), 'sha256') and s.expires_at > now() and a.deleted_at is null $$;
revoke all on function private.rv_guard(), private.rv_phones(text), private.rv_got(text), private.rv_who(text) from public, anon, authenticated;

-- ===== الزائر والعميل =====
create or replace function public.reviews_public() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('avg', (select round(avg(rating)::numeric, 1) from public.reviews where not hidden and ok_at is not null), 'n', (select count(*) from public.reviews where not hidden and ok_at is not null),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', split_part(btrim(q.name), ' ', 1), 'rating', q.rating, 'comment', q.comment, 'at', q.updated_at, 'got', private.rv_got(q.phone), 'reply', q.reply, 'pin', q.pin) order by q.pin desc, q.updated_at desc), '[]')
      from (select * from public.reviews where not hidden and ok_at is not null order by pin desc, updated_at desc limit 30) q)) $$;

create or replace function public.rv_mine(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v text := private.rv_who(p_token);
begin
  if v is null then return jsonb_build_object('error', 'session'); end if;
  return jsonb_build_object('got', private.rv_got(v), 'mine', (select jsonb_build_object('rating', r.rating, 'deal', r.r_deal, 'speed', r.r_speed, 'worker', r.r_worker, 'comment', r.comment, 'shown', not r.hidden and r.ok_at is not null) from public.reviews r where r.phone = v));
end $$;

create or replace function public.rv_post(p_token text, p_rating int, p_comment text, p_deal int, p_speed int, p_worker int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v text := private.rv_who(p_token); nm text; c text := left(btrim(coalesce(p_comment, '')), 500); r public.reviews; nid bigint; got boolean;
begin
  if v is null then raise exception 'سجّل الدخول بحسابك أولًا لكتابة رأيك'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'اختر عدد النجوم'; end if;
  if char_length(c) < 3 then raise exception 'اكتب تعليقك'; end if;
  select left(coalesce(nullif(btrim(a.name), ''), 'عميل'), 60) into nm from public.cust_accounts a where a.ph = v;
  perform pg_advisory_xact_lock(4, hashtext(v));
  select * into r from public.reviews where phone = v;
  if r.id is not null and r.updated_at > now() - interval '2 minutes' then raise exception 'انتظر قليلًا قبل تعديل رأيك'; end if;
  if (select count(*) from public.reviews where updated_at > now() - interval '1 hour') > 60 then raise exception 'حاول لاحقًا'; end if;
  got := private.rv_got(v);
  -- كل رأي جديد أو معدّل ينتظر الموافقة
  insert into public.reviews (phone, name, rating, comment, r_deal, r_speed, r_worker) values (v, nm, p_rating, c, p_deal, p_speed, case when got then p_worker end)
  on conflict (phone) do update set name = excluded.name, rating = excluded.rating, comment = excluded.comment, r_deal = excluded.r_deal, r_speed = excluded.r_speed, r_worker = excluded.r_worker, updated_at = now(),
    ok_at = null, ok_by = null, hidden = false, hidden_by = null, hide_why = null, pin = false, reply = null, reply_by = null, fu_by = null, fu_note = null, fu_done_at = null;
  insert into public.notices(sender, sender_name, body) values ('00000000-0000-0000-0000-000000000000', 'آراء العملاء',
    left('⭐ رأي ' || case when r.id is null then 'جديد' else 'معدّل' end || ' من ' || nm || ' · التقييم ' || p_rating || ' من 5' || E'\n' || c || E'\n' || case when p_rating <= 2 then 'يحتاج متابعة مع العميل.' else 'ينتظر موافقتك قبل الظهور.' end || ' افتح صفحة «آراء العملاء».', 3000)) returning id into nid;
  insert into public.notice_recipients(notice_id, staff_id) select nid, s.id from public.staff s where s.active and (s.is_manager or 'all' = any(s.perms) or 'marketing' = any(s.perms) or 'reviews_admin' = any(s.perms));
  return jsonb_build_object('ok', true);
end $$;
-- النموذج القديم يمر بنفس الموافقة
create or replace function public.review_post(p_token text, p_rating integer, p_comment text) returns jsonb language sql security definer set search_path to '' as $$ select public.rv_post(p_token, p_rating, p_comment, null, null, null) $$;

-- ===== الموظف =====
create or replace function public.rv_page() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.rv_guard();
  return jsonb_build_object('me', (select s.name from public.staff s where s.id = auth.uid()), 'mgr', private.is_manager(),
    'tpl', coalesce((select value from public.site_settings where key = 'wa_tpl'), '{}'),
    'rows', (select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object('got', private.rv_got(r.phone)) order by r.updated_at desc), '[]') from public.reviews r),
    'asks', (select coalesce(jsonb_agg(to_jsonb(x) order by x.stage_at desc nulls last), '[]') from (
      select distinct on (o.cust_phone) o.id, o.ref, o.cust_name, o.cust_phone, o.worker_name, o.stage_at, l.staff_name as by, l.at
      from public.rec_orders o left join lateral (select w.staff_name, w.at from public.wa_log w join public.rec_orders o2 on o2.id = w.order_id where w.kind = 'review' and o2.cust_phone = o.cust_phone order by w.at desc limit 1) l on true
      where o.status = 'paid' and o.stage >= 9 and o.stage_at > now() - interval '120 days' and not exists (select 1 from public.reviews r where o.cust_phone = any(private.rv_phones(r.phone)))
      order by o.cust_phone, o.stage_at desc) x),
    'sent', (select count(distinct o.cust_phone) from public.wa_log w join public.rec_orders o on o.id = w.order_id where w.kind = 'review'),
    'back', (select count(distinct o.cust_phone) from public.wa_log w join public.rec_orders o on o.id = w.order_id join public.reviews r on o.cust_phone = any(private.rv_phones(r.phone)) where w.kind = 'review' and r.updated_at > w.at));
end $$;

-- show نشر (مع رد اختياري) · hide إخفاء بسبب · reply رد · pin/unpin تثبيت · take/note/done متابعة
create or replace function public.rv_act(p_id uuid, p_act text, p_text text, p_at timestamptz) returns void language plpgsql security definer set search_path to '' as $$
declare r public.reviews; me text; t text := nullif(left(btrim(coalesce(p_text, '')), 500), ''); was text; n text;
begin
  perform private.rv_guard();
  select * into r from public.reviews where id = p_id for update;
  if r.id is null then raise exception 'حُذف هذا الرأي · حدّث الصفحة'; end if;
  if r.updated_at is distinct from p_at then raise exception 'عدّل العميل رأيه الآن · اقرأ الرأي الجديد أولًا'; end if;
  select s.name into me from public.staff s where s.id = auth.uid();
  if p_act = 'show' then
    update public.reviews set ok_at = now(), ok_by = me, hidden = false, hidden_by = null, hide_why = null, reply = coalesce(t, reply), reply_by = case when t is null then reply_by else me end where id = p_id; n := 'نشر';
  elsif p_act = 'hide' then
    if t is null then raise exception 'اكتب سبب الإخفاء'; end if;
    update public.reviews set hidden = true, hidden_by = me, hide_why = t, pin = false where id = p_id; n := 'إخفاء';
  elsif p_act = 'reply' then
    was := r.reply; update public.reviews set reply = t, reply_by = case when t is null then null else me end where id = p_id; n := 'رد الشركة';
  elsif p_act in ('pin', 'unpin') then
    if p_act = 'pin' and (r.hidden or r.ok_at is null) then raise exception 'انشر الرأي أولًا'; end if;
    if p_act = 'pin' and (select count(*) from public.reviews where pin and id <> p_id) >= 3 then raise exception 'يمكن تثبيت 3 آراء فقط · ألغِ تثبيت واحد أولًا'; end if;
    update public.reviews set pin = (p_act = 'pin') where id = p_id; n := case when p_act = 'pin' then 'تثبيت' else 'إلغاء التثبيت' end;
  elsif p_act = 'take' then
    if r.fu_by is not null then raise exception 'استلمها قبلك: %', r.fu_by; end if;
    update public.reviews set fu_by = me where id = p_id; n := 'استلام المتابعة';
  elsif p_act in ('note', 'done') then
    if t is null then raise exception 'اكتب ما تم مع العميل'; end if;
    was := r.fu_note; update public.reviews set fu_by = coalesce(fu_by, me), fu_note = t, fu_done_at = case when p_act = 'done' then now() end where id = p_id; n := case when p_act = 'done' then 'انتهت المتابعة' else 'ملاحظة المتابعة' end;
  else raise exception 'إجراء غير معروف'; end if;
  perform private.audit('تعديل', 'آراء العملاء', n || ' · رأي ' || r.name || ' (' || r.rating || ' من 5)', was, t);
end $$;
-- الزر القديم: الإظهار موافقة، والإخفاء بلا سبب مكتوب
create or replace function public.review_hide(p_id uuid, p_hide boolean) returns void language plpgsql security definer set search_path to '' as $$
begin perform public.rv_act(p_id, case when p_hide then 'hide' else 'show' end, case when p_hide then 'لم يُكتب السبب' end, (select updated_at from public.reviews where id = p_id)); end $$;

-- قالب رسالة طلب الرأي
create or replace function public.wa_tpl_save(p_kind text, p_text text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; v text := btrim(coalesce(p_text, ''), E' \n\r\t'); bad text;
begin
  perform private.bot_guard();
  if p_kind not in ('ticket', 'swap', 'arrive', 'deliver', 'review') then raise exception 'قالب غير معروف'; end if;
  if length(v) > 1500 then raise exception 'الرسالة طويلة · الحد 1500 حرف'; end if;
  select m[1] into bad from regexp_matches(v, '\{([^}]*)\}', 'g') m where m[1] not in ('اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المبلغ', 'رابط البرنامج', 'المطار', 'طريقة الاستلام', 'رقم الاستفسار', 'رابط التقييم') limit 1;
  if bad is not null then raise exception 'الكلمة {%} غير معروفة · استخدم الأزرار', bad; end if;
  insert into public.site_settings(key, value) values ('wa_tpl', '{}') on conflict (key) do nothing;
  select value into c from public.site_settings where key = 'wa_tpl' for update;
  perform private.audit('تعديل', 'الواتساب الذكي وجيجي', 'قالب رسالة · ' || p_kind, c->>p_kind, nullif(v, ''));
  c := case when v = '' then c - p_kind else c || jsonb_build_object(p_kind, v) end;
  update public.site_settings set value = c, updated_at = now() where key = 'wa_tpl';
  return c;
end $$;

revoke all on function public.rv_mine(text), public.rv_post(text, int, text, int, int, int), public.rv_page(), public.rv_act(uuid, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.rv_mine(text), public.rv_post(text, int, text, int, int, int) to anon, authenticated;
grant execute on function public.rv_page(), public.rv_act(uuid, text, text, timestamptz) to authenticated;
