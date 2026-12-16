-- صفحة «الإعلانات والعروض ومن نحن» (طلب المالك 16/12/2026)
-- العروض · موظفو التواصل · معلومات الشركة (site_settings: co_cfg). الجداول مقفلة: الوصول من الدوال فقط. تعتمد على 20261216150000.

create table if not exists public.co_offers (
  id bigint generated always as identity primary key, t text not null, b text not null default '', from_d date not null, to_d date not null,
  nat text, pct numeric(5,2), img text, places text[] not null, btn text not null check (btn in ('rec', 'cv', 'wa')), "on" boolean not null default false,
  ord bigint not null default 0, seen int not null default 0, clicks int not null default 0, created_at timestamptz not null default now(), check (to_d >= from_d));
create table if not exists public.co_staff (
  id bigint generated always as identity primary key, name text not null, ph text not null unique, spec text not null, wa boolean not null default true, call boolean not null default true,
  "on" boolean not null default true, ord bigint not null default 0, check (wa or call));
alter table public.co_offers enable row level security;
alter table public.co_staff enable row level security;
revoke all on public.co_offers, public.co_staff from public, anon, authenticated;

create or replace function private.co_today() returns date language sql stable set search_path to '' as $$ select (now() at time zone 'Asia/Riyadh')::date $$;
create or replace function private.co_can() returns boolean language sql stable security definer set search_path to '' as $$ select private.nt_staff() and private.can_stage('marketing') $$;
create or replace function private.co_phone(p text) returns text language sql immutable set search_path to '' as $$
  select regexp_replace(regexp_replace(regexp_replace(translate(coalesce(p, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '\D', '', 'g'), '^(00966|966)', '0'), '^0*5', '05') $$;
create or replace function private.co_price(p_nat text) returns numeric language sql stable security definer set search_path to '' as $$
  select (e->>'price')::numeric from public.site_settings s, jsonb_array_elements(s.value->'nats') e where s.key = 'rec_prices' and e->>'nat' = p_nat and coalesce((e->>'price')::numeric, 0) > 0 limit 1 $$;
revoke all on function private.co_today(), private.co_can(), private.co_phone(text), private.co_price(text) from public, anon, authenticated;
grant execute on function private.co_can() to authenticated;

-- ===== العميل (بدون دخول): الساري والظاهر فقط =====
create or replace function public.co_public() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('cfg', coalesce((select value from public.site_settings where key = 'co_cfg'), '{}'),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 't', o.t, 'b', o.b, 'from', o.from_d, 'to', o.to_d, 'nat', o.nat, 'pct', o.pct, 'price', private.co_price(o.nat), 'img', o.img, 'places', o.places, 'btn', o.btn) order by o.ord, o.id)
      from public.co_offers o where o."on" and private.co_today() between o.from_d and o.to_d), '[]'),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('name', s.name, 'ph', s.ph, 'spec', s.spec, 'wa', s.wa, 'call', s.call) order by s.ord, s.id) from public.co_staff s where s."on"), '[]')) $$;
create or replace function public.co_hit(p_id bigint, p_click boolean) returns void language sql security definer set search_path to '' as $$
  update public.co_offers set seen = seen + case when p_click then 0 else 1 end, clicks = clicks + case when p_click then 1 else 0 end
  where id = p_id and "on" and private.co_today() between from_d and to_d $$;

-- ===== الموظف =====
create or replace function public.co_page() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.bot_guard();
  return jsonb_build_object('today', private.co_today(), 'cfg', coalesce((select value from public.site_settings where key = 'co_cfg'), '{}'),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 't', o.t, 'b', o.b, 'from', o.from_d, 'to', o.to_d, 'nat', o.nat, 'pct', o.pct, 'price', private.co_price(o.nat), 'img', o.img, 'places', o.places, 'btn', o.btn, 'on', o."on", 'seen', o.seen, 'clicks', o.clicks) order by o.ord, o.id) from public.co_offers o), '[]'),
    'staff', coalesce((select jsonb_agg(to_jsonb(s) order by s.ord, s.id) from public.co_staff s), '[]'),
    'nats', coalesce((select jsonb_agg(jsonb_build_object('nat', e->>'nat', 'price', (e->>'price')::numeric) order by i) from public.site_settings s, jsonb_array_elements(s.value->'nats') with ordinality x(e, i) where s.key = 'rec_prices' and coalesce((e->>'price')::numeric, 0) > 0), '[]'));
end $$;

create or replace function public.co_offer_save(p_id bigint, p jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare o public.co_offers; was public.co_offers; pl text[];
begin
  perform private.bot_guard();
  if p_id is not null then
    select * into was from public.co_offers where id = p_id for update;
    if was.id is null then raise exception 'حُذف هذا العرض · حدّث الصفحة'; end if;
  elsif (select count(*) from public.co_offers) >= 100 then raise exception 'وصلت الحد الأعلى للعروض (100) · احذف القديم'; end if;
  o.t := left(btrim(coalesce(p->>'t', '')), 80); o.b := left(btrim(coalesce(p->>'b', '')), 300);
  if o.t = '' then raise exception 'اكتب عنوان العرض'; end if;
  if coalesce(p->>'from', '') !~ '^\d{4}-\d\d-\d\d$' or coalesce(p->>'to', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'حدّد بداية العرض ونهايته'; end if;
  o.from_d := (p->>'from')::date; o.to_d := (p->>'to')::date;
  if o.to_d < o.from_d then raise exception 'نهاية العرض قبل بدايته'; end if;
  o."on" := coalesce((p->>'on')::boolean, false);
  if o."on" and o.to_d < private.co_today() then raise exception 'تاريخ نهاية العرض مضى · اختر تاريخًا قادمًا'; end if;
  o.nat := nullif(btrim(coalesce(p->>'nat', '')), ''); o.pct := nullif(p->>'pct', '')::numeric;
  if o.pct is not null and (o.pct <= 0 or o.pct > 90) then raise exception 'الخصم من 1 إلى 90'; end if;
  if (o.nat is null) <> (o.pct is null) then raise exception 'اختر الجنسية واكتب نسبة الخصم معًا، أو اتركهما فارغين'; end if;
  if o.nat is not null and private.co_price(o.nat) is null then raise exception 'لا يوجد سعر مسجّل لهذه الجنسية في «أسعار الاستقدام»'; end if;
  o.img := nullif(p->>'img', ''); if o.img is not null and o.img !~ '^offers/[0-9a-f-]{36}\.(jpg|webp|png)$' then raise exception 'الصورة غير صحيحة'; end if;
  select array_agg(x order by x) into pl from (select distinct e x from jsonb_array_elements_text(coalesce(p->'places', '[]')) e where e in ('pop', 'bar', 'sec')) q;
  if pl is null then raise exception 'اختر مكان ظهور العرض'; end if;
  o.btn := p->>'btn'; if o.btn is null or o.btn not in ('rec', 'cv', 'wa') then raise exception 'اختر ما يفتحه زر العرض'; end if;
  if p_id is null then
    insert into public.co_offers(t, b, from_d, to_d, nat, pct, img, places, btn, "on", ord)
      values (o.t, o.b, o.from_d, o.to_d, o.nat, o.pct, o.img, pl, o.btn, o."on", coalesce((select min(ord) from public.co_offers), 0) - 1);
  else
    update public.co_offers set t = o.t, b = o.b, from_d = o.from_d, to_d = o.to_d, nat = o.nat, pct = o.pct, img = o.img, places = pl, btn = o.btn, "on" = o."on" where id = p_id;
  end if;
  perform private.audit(case when p_id is null then 'إضافة' else 'تعديل' end, 'الإعلانات والعروض', 'عرض · ' || o.t, case when p_id is null then null else to_jsonb(was)::text end, p::text);
end $$;
create or replace function public.co_offer_on(p_id bigint, p_on boolean) returns void language plpgsql security definer set search_path to '' as $$
declare o public.co_offers;
begin
  perform private.bot_guard();
  select * into o from public.co_offers where id = p_id for update;
  if o.id is null then raise exception 'حُذف هذا العرض · حدّث الصفحة'; end if;
  if p_on and o.to_d < private.co_today() then raise exception 'انتهى تاريخ العرض · عدّل تاريخ نهايته أولًا'; end if;
  update public.co_offers set "on" = p_on where id = p_id;
  perform private.audit(case when p_on then 'تشغيل' else 'إيقاف' end, 'الإعلانات والعروض', 'عرض · ' || o.t, null, null);
end $$;
create or replace function public.co_offer_del(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
declare o public.co_offers;
begin
  perform private.bot_guard();
  delete from public.co_offers where id = p_id returning * into o;
  if o.id is null then raise exception 'حُذف هذا العرض من قبل'; end if;
  perform private.audit('حذف', 'الإعلانات والعروض', 'عرض · ' || o.t, to_jsonb(o)::text, null);
end $$;

create or replace function public.co_staff_save(p_id bigint, p_name text, p_ph text, p_spec text, p_wa boolean, p_call boolean) returns void language plpgsql security definer set search_path to '' as $$
declare n text := left(btrim(coalesce(p_name, '')), 60); s text := left(btrim(coalesce(p_spec, '')), 60); ph0 text := private.co_phone(p_ph); was public.co_staff;
begin
  perform private.bot_guard();
  if n = '' then raise exception 'اكتب اسم الموظف'; end if;
  if ph0 !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام'; end if;
  if s = '' then raise exception 'اكتب تخصص الموظف'; end if;
  if not (coalesce(p_wa, false) or coalesce(p_call, false)) then raise exception 'اختر واتساب أو اتصال'; end if;
  if exists (select 1 from public.co_staff where ph = ph0 and id is distinct from p_id) then raise exception 'هذا الرقم مضاف لموظف آخر'; end if;
  if p_id is null then
    if (select count(*) from public.co_staff) >= 50 then raise exception 'وصلت الحد الأعلى (50 موظفًا)'; end if;
    insert into public.co_staff(name, ph, spec, wa, call, ord) values (n, ph0, s, coalesce(p_wa, false), coalesce(p_call, false), coalesce((select max(ord) from public.co_staff), 0) + 1);
  else
    select * into was from public.co_staff where id = p_id for update;
    if was.id is null then raise exception 'حُذف هذا الموظف · حدّث الصفحة'; end if;
    update public.co_staff set name = n, ph = ph0, spec = s, wa = coalesce(p_wa, false), call = coalesce(p_call, false) where id = p_id;
  end if;
  perform private.audit(case when p_id is null then 'إضافة' else 'تعديل' end, 'الإعلانات والعروض', 'موظف التواصل · ' || n, case when p_id is null then null else was.name || ' · ' || was.ph || ' · ' || was.spec end, n || ' · ' || ph0 || ' · ' || s);
end $$;
create or replace function public.co_staff_on(p_id bigint, p_on boolean) returns void language plpgsql security definer set search_path to '' as $$
declare s public.co_staff;
begin
  perform private.bot_guard();
  update public.co_staff set "on" = p_on where id = p_id returning * into s;
  if s.id is null then raise exception 'حُذف هذا الموظف · حدّث الصفحة'; end if;
  perform private.audit(case when p_on then 'إظهار' else 'إخفاء' end, 'الإعلانات والعروض', 'موظف التواصل · ' || s.name, null, null);
end $$;
create or replace function public.co_staff_del(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
declare s public.co_staff;
begin
  perform private.bot_guard();
  delete from public.co_staff where id = p_id returning * into s;
  if s.id is null then raise exception 'حُذف هذا الموظف من قبل'; end if;
  perform private.audit('حذف', 'الإعلانات والعروض', 'موظف التواصل · ' || s.name, s.ph || ' · ' || s.spec, null);
end $$;

-- الترتيب: خطوة لأعلى (-1) أو لأسفل (1)
create or replace function public.co_move(p_kind text, p_id bigint, p_dir int) returns void language plpgsql security definer set search_path to '' as $$
declare tb text := case p_kind when 'offer' then 'co_offers' when 'staff' then 'co_staff' end;
begin
  perform private.bot_guard();
  if tb is null or p_dir not in (-1, 1) then raise exception 'طلب غير صحيح'; end if;
  perform pg_advisory_xact_lock(4, hashtext(tb));
  execute format('with a as (select id, row_number() over (order by ord, id) r from public.%1$I), b as (select a.id, case when a.r = m.r then a.r + $2 when a.r = m.r + $2 then m.r else a.r end r from a, (select r from a where id = $1) m)
    update public.%1$I t set ord = b.r from b where t.id = b.id', tb) using p_id, p_dir;
end $$;

-- معلومات الشركة: كل قسم وحده، والفارغ يعني النص الأصلي
create or replace function public.co_cfg_save(p_sec text, p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; v jsonb; k text; x text; lim int; keys text[];
begin
  perform private.bot_guard();
  keys := case p_sec when 'wa' then array['ph'] when 'info' then array['am', 'pm', 'dur', 'addr', 'map'] when 'about' then array['h', 't', 'p', 's1', 's2'] when 'alert' then array['t', 'from', 'to'] end;
  if keys is null then raise exception 'قسم غير معروف'; end if;
  v := '{}';
  foreach k in array keys loop
    x := btrim(coalesce(p->>k, ''), E' \n\r\t');
    lim := case when k in ('t', 's1', 's2') and p_sec = 'about' then 8000 when k = 'p' then 1500 when k in ('h', 'addr', 'map', 't') then 300 else 40 end;
    if length(x) > lim then raise exception 'النص طويل · الحد % حرف', lim; end if;
    if x <> '' then v := v || jsonb_build_object(k, x); end if;
  end loop;
  if p_sec = 'wa' and v ? 'ph' then
    v := jsonb_build_object('ph', private.co_phone(v->>'ph'));
    if v->>'ph' !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال لازم يبدأ بـ 05 ويكون 10 أرقام'; end if;
  end if;
  if p_sec = 'info' and v ? 'map' and v->>'map' !~* '^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|(www\.|maps\.)?google\.com(\.sa)?/maps|maps\.google\.com(\.sa)?/)' then raise exception 'انسخ الرابط من خرائط جوجل'; end if;
  if p_sec = 'alert' then
    if not v ? 't' then v := '{}';
    elsif coalesce(v->>'from', '') !~ '^\d{4}-\d\d-\d\d$' or coalesce(v->>'to', '') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'حدّد بداية التنبيه ونهايته';
    elsif v->>'to' < v->>'from' then raise exception 'نهاية التنبيه قبل بدايته'; end if;
  end if;
  insert into public.site_settings(key, value) values ('co_cfg', '{}') on conflict (key) do nothing;
  select value into c from public.site_settings where key = 'co_cfg' for update;
  perform private.audit('تعديل', 'الإعلانات والعروض', case p_sec when 'wa' then 'الرقم الرئيسي' when 'info' then 'الدوام والموقع' when 'about' then 'من نحن وقصتنا' else 'تنبيه مؤقت' end, (c->p_sec)::text, v::text);
  c := case when v = '{}' then c - p_sec else c || jsonb_build_object(p_sec, v) end;
  update public.site_settings set value = c, updated_at = now() where key = 'co_cfg';
  return c;
end $$;

-- قوالب الواتساب: كلمة {رقم الاستفسار} = الرقم الرئيسي
create or replace function public.wa_tpl_save(p_kind text, p_text text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c jsonb; v text := btrim(coalesce(p_text, ''), E' \n\r\t'); bad text;
begin
  perform private.bot_guard();
  if p_kind not in ('ticket', 'swap', 'arrive', 'deliver') then raise exception 'قالب غير معروف'; end if;
  if length(v) > 1500 then raise exception 'الرسالة طويلة · الحد 1500 حرف'; end if;
  select m[1] into bad from regexp_matches(v, '\{([^}]*)\}', 'g') m where m[1] not in ('اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المبلغ', 'رابط البرنامج', 'المطار', 'طريقة الاستلام', 'رقم الاستفسار') limit 1;
  if bad is not null then raise exception 'الكلمة {%} غير معروفة · استخدم الأزرار', bad; end if;
  insert into public.site_settings(key, value) values ('wa_tpl', '{}') on conflict (key) do nothing;
  select value into c from public.site_settings where key = 'wa_tpl' for update;
  perform private.audit('تعديل', 'الواتساب الذكي وجيجي', 'قالب رسالة · ' || p_kind, c->>p_kind, nullif(v, ''));
  c := case when v = '' then c - p_kind else c || jsonb_build_object(p_kind, v) end;
  update public.site_settings set value = c, updated_at = now() where key = 'wa_tpl';
  return c;
end $$;

-- صور العروض في التخزين العام (brand/offers)
drop policy if exists co_img_add on storage.objects;
create policy co_img_add on storage.objects for insert to authenticated with check (bucket_id = 'brand' and name ~ '^offers/[0-9a-f-]{36}\.(jpg|webp|png)$' and (select private.co_can()));

revoke all on function public.co_public(), public.co_hit(bigint, boolean), public.co_page(), public.co_offer_save(bigint, jsonb), public.co_offer_on(bigint, boolean), public.co_offer_del(bigint),
  public.co_staff_save(bigint, text, text, text, boolean, boolean), public.co_staff_on(bigint, boolean), public.co_staff_del(bigint), public.co_move(text, bigint, int), public.co_cfg_save(text, jsonb) from public, anon, authenticated;
grant execute on function public.co_public(), public.co_hit(bigint, boolean) to anon, authenticated;
grant execute on function public.co_page(), public.co_offer_save(bigint, jsonb), public.co_offer_on(bigint, boolean), public.co_offer_del(bigint),
  public.co_staff_save(bigint, text, text, text, boolean, boolean), public.co_staff_on(bigint, boolean), public.co_staff_del(bigint), public.co_move(text, bigint, int), public.co_cfg_save(text, jsonb) to authenticated;
