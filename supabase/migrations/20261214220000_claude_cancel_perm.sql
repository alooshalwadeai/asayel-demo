-- صلاحية «إلغاء العقد» (rec_cancel) ضمن «مراحل الاستقدام» (طلب المالك 14/12/2026): يمنحها المدير لمن يريد، وتتبع جنسيات الموظف.
-- من يملكها يلغي العقد قبل مساند وبعده من زر ✕، ويرى «العقود الملغاة». تُطبَّق بعد 20261214210000.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('private.perm_keys()'::regprocedure);
  if d not like '%|rec_cancel%' then
    n := replace(d, ')$''', '|rec_cancel)$''');
    if n = d then raise exception 'perm_keys: لم يُعثر على مكان الإضافة'; end if;
    execute n;
  end if;

  -- الحارس: الإلغاء عبر staff_rec_cancel تحققت منه الدالة نفسها، وغيره يبقى كما كان
  d := pg_get_functiondef('private.recorder_guard()'::regprocedure);
  if d not like '%asayel.cancel%' then
    n := replace(d, 'if new.status is distinct from old.status then' || chr(10) || '    if not private.can_stage_nat(''rec_pay'', new.nat)',
      'if new.status is distinct from old.status and not (new.status = ''cancelled'' and coalesce(current_setting(''asayel.cancel'', true), '''') = ''1'') then' || chr(10) || '    if not private.can_stage_nat(''rec_pay'', new.nat)');
    if n = d then raise exception 'recorder_guard: لم يُعثر على مكان التعديل'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.staff_rec_cancel(uuid,text,numeric,boolean)'::regprocedure);
  if d not like '%rec_cancel''%' then
    n := replace(d, 'can_stage_nat(''rec_pay'', o.nat)', 'can_stage_nat(''rec_cancel'', o.nat)');
    if n = d then raise exception 'staff_rec_cancel: الصلاحية'; end if; d := n;
    n := regexp_replace(d, '\n  if \(o\.contract_at is not null[^\n]*', '');
    if n = d then raise exception 'staff_rec_cancel: شرط المدير'; end if; d := n;
    n := replace(d, '  update public.rec_orders set status = ''cancelled'', updated_at = now() where id = o.id;',
      '  perform set_config(''asayel.cancel'', ''1'', true);' || chr(10) || '  update public.rec_orders set status = ''cancelled'', updated_at = now() where id = o.id;' || chr(10) || '  perform set_config(''asayel.cancel'', '''', true);');
    if n = d then raise exception 'staff_rec_cancel: التحديث'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.staff_rec_cancels()'::regprocedure);
  execute replace(d, '''rec_pay''', '''rec_cancel''');
end $$;
