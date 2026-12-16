-- العروض: صورة أو فيديو قصير (10 ثوانٍ) وخيار إظهاره بدون كتابة (طلب المالك 16/12/2026). تعتمد على 20261216210000.
-- الصورة تبقى في brand/offers، ومع الفيديو تكون لقطة منه تظهر قبل تشغيله. الفيديو في مخزن عام مستقل (promo) بحد 25 ميجابايت.

alter table public.co_offers add column if not exists vid text, add column if not exists solo boolean not null default false;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('promo', 'promo', true, 26214400, array['video/mp4', 'video/webm', 'video/quicktime']) on conflict (id) do nothing;
drop policy if exists co_vid_add on storage.objects;
create policy co_vid_add on storage.objects for insert to authenticated with check (bucket_id = 'promo' and name ~ '^offers/[0-9a-f-]{36}\.(mp4|webm|mov)$' and (select private.co_can()));

create or replace function private.co_offer_json(o public.co_offers) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', o.id, 't', o.t, 'b', o.b, 'from', o.from_d, 'to', o.to_d, 'nat', o.nat, 'pct', o.pct, 'price', private.co_price(o.nat), 'img', o.img, 'vid', o.vid, 'solo', o.solo, 'places', o.places, 'btn', o.btn) $$;
revoke all on function private.co_offer_json(public.co_offers) from public, anon, authenticated;

create or replace function public.co_public() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('cfg', coalesce((select value from public.site_settings where key = 'co_cfg'), '{}'),
    'offers', coalesce((select jsonb_agg(private.co_offer_json(o) order by o.ord, o.id) from public.co_offers o where o."on" and private.co_today() between o.from_d and o.to_d), '[]'),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('name', s.name, 'ph', s.ph, 'spec', s.spec, 'wa', s.wa, 'call', s.call) order by s.ord, s.id) from public.co_staff s where s."on"), '[]')) $$;

create or replace function public.co_page() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  perform private.bot_guard();
  return jsonb_build_object('today', private.co_today(), 'cfg', coalesce((select value from public.site_settings where key = 'co_cfg'), '{}'),
    'offers', coalesce((select jsonb_agg(private.co_offer_json(o) || jsonb_build_object('on', o."on", 'seen', o.seen, 'clicks', o.clicks) order by o.ord, o.id) from public.co_offers o), '[]'),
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
  o.vid := nullif(p->>'vid', ''); if o.vid is not null and o.vid !~ '^offers/[0-9a-f-]{36}\.(mp4|webm|mov)$' then raise exception 'الفيديو غير صحيح'; end if;
  o.solo := coalesce((p->>'solo')::boolean, false) and (o.img is not null or o.vid is not null);
  select array_agg(x order by x) into pl from (select distinct e x from jsonb_array_elements_text(coalesce(p->'places', '[]')) e where e in ('pop', 'bar', 'sec')) q;
  if pl is null then raise exception 'اختر مكان ظهور العرض'; end if;
  o.btn := p->>'btn'; if o.btn is null or o.btn not in ('rec', 'cv', 'wa') then raise exception 'اختر ما يفتحه زر العرض'; end if;
  if p_id is null then
    insert into public.co_offers(t, b, from_d, to_d, nat, pct, img, vid, solo, places, btn, "on", ord)
      values (o.t, o.b, o.from_d, o.to_d, o.nat, o.pct, o.img, o.vid, o.solo, pl, o.btn, o."on", coalesce((select min(ord) from public.co_offers), 0) - 1);
  else
    update public.co_offers set t = o.t, b = o.b, from_d = o.from_d, to_d = o.to_d, nat = o.nat, pct = o.pct, img = o.img, vid = o.vid, solo = o.solo, places = pl, btn = o.btn, "on" = o."on" where id = p_id;
  end if;
  perform private.audit(case when p_id is null then 'إضافة' else 'تعديل' end, 'الإعلانات والعروض', 'عرض · ' || o.t, case when p_id is null then null else to_jsonb(was)::text end, p::text);
end $$;
