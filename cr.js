/* cr.js · «سجل العملاء» في لوحة الإدارة (#/Customers) يعرض حسابات العملاء الحقيقية.
   يقرأ من الدالة staff_cust_list (للموظفين فقط) بجلسة الموظف.
   ثلاثة تبويبات: العملاء النشطون · المحظورون · المحذوفون.
   الحظر والحذف والاسترجاع عبر staff_cust_set (للمدير أو لمن يملك صلاحية cust_admin)؛ الحذف ناعم ويمكن استرجاعه.
   z28 كان يُفرغ هذه الصفحة لأنها كانت تعرض أسماء تجريبية؛ نضع علامته .z28e مخفية حتى لا يُفرغها مرة ثانية.
   البحث والتصفية والتصدير (نسخ · Excel · طباعة) تعمل بنفس أدوات جداول البرنامج (data-search · data-chip · data-exp). */
(function () {
  'use strict';
  if (window.XP_CR) return; window.XP_CR = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var TID = 'xtcr', TTL = 60000;
  var S = { rows: null, can: false, at: 0, busy: false, err: '', view: 'act' };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-cr' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else { var d = document.createElement('div'); d.className = 'crx-toast'; d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); } }
  function errText(e) { var m = (e && e.message) || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول · سجّل دخولك من جديد' : (/[؀-ۿ]/.test(m) ? m : 'تعذّر تنفيذ العملية · حاول مرة ثانية'); }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    var cl = client();
    Promise.all([cl.rpc('staff_cust_list'), cl.rpc('staff_cust_can')]).then(function (rs) {
      S.busy = false;
      var r = rs[0];
      if (r.error) { S.err = /JWT|jwt|expired|للموظفين/.test(r.error.message || '') ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : 'تعذّر جلب العملاء · حدّث الصفحة وحاول مرة ثانية'; }
      else { S.rows = r.data || []; S.at = Date.now(); }
      S.can = !rs[1].error && rs[1].data === true;
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }

  /* ---------- الحظر والحذف ---------- */
  var ACT = {
    block: { t: 'حظر العميل', b: 'حظر', tone: 'red', reason: 1, d: 'لن يستطيع الدخول أو استعادة كلمة المرور أو التسجيل من جديد بنفس الجوال أو الهوية، وتُغلق جلسته المفتوحة. طلباته تبقى كما هي، ويمكنك رفع الحظر في أي وقت من تبويب «المحظورون».', ok: 'تم حظر العميل' },
    unblock: { t: 'رفع الحظر', b: 'رفع الحظر', tone: 'blue', d: 'يرجع العميل يدخل حسابه بشكل طبيعي.', ok: 'تم رفع الحظر' },
    'delete': { t: 'حذف العميل', b: 'حذف', tone: 'red', reason: 1, d: 'يختفي العميل من القائمة ولا يستطيع الدخول، وتُغلق جلسته المفتوحة. طلباته لا تُحذف، ويمكنك استرجاع الحساب في أي وقت من تبويب «المحذوفون».', ok: 'تم حذف العميل · تجده في «المحذوفون»' },
    restore: { t: 'استرجاع العميل', b: 'استرجاع', tone: 'blue', d: 'يرجع الحساب لقائمة العملاء ويقدر العميل يدخل من جديد (إلا إذا كان محظورًا).', ok: 'تم استرجاع العميل' }
  };
  function find(ph) { return (S.rows || []).filter(function (c) { return c.ph === ph; })[0]; }
  function ask(act, ph) {
    var a = ACT[act], c = find(ph); if (!a || !c) return;
    var dl = document.createElement('div'); dl.className = 'crx-dlg'; dl.setAttribute('role', 'dialog'); dl.setAttribute('aria-modal', 'true'); dl.setAttribute('aria-labelledby', 'crxdt');
    dl.innerHTML = '<div class="crx-box"><h2 id="crxdt">' + a.t + '</h2><p class="crx-who"><b>' + esc(c.name) + '</b> · <span dir="ltr">' + esc(c.ph) + '</span></p><p>' + a.d + '</p>' +
      (a.reason ? '<label class="crx-lbl">السبب (اختياري)<input id="crxrs" maxlength="200" placeholder="مثال: لم يلتزم بالسداد"></label>' : '') +
      '<p class="crx-err" id="crxer" hidden></p><div class="crx-btns"><button type="button" class="xbt crx-go ' + a.tone + '" id="crxgo">' + a.b + '</button><button type="button" class="xbt ghost" id="crxno">إلغاء</button></div></div>';
    document.body.appendChild(dl);
    var prev = document.activeElement;
    function close() { dl.remove(); document.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    dl.addEventListener('click', function (e) { if (e.target === dl) close(); });
    dl.querySelector('#crxno').onclick = close;
    var go = dl.querySelector('#crxgo');
    go.onclick = function () {
      var rs = dl.querySelector('#crxrs'), er = dl.querySelector('#crxer');
      go.disabled = true; go.textContent = 'جارٍ التنفيذ…';
      client().rpc('staff_cust_set', { p_ph: ph, p_action: act, p_reason: rs ? rs.value : null }).then(function (r) {
        if (r.error) { er.textContent = errText(r.error); er.hidden = false; go.disabled = false; go.textContent = a.b; return; }
        close(); toast(a.ok); S.at = 0; load();
      }, function () { er.textContent = 'تعذّر الاتصال · حاول مرة ثانية'; er.hidden = false; go.disabled = false; go.textContent = a.b; });
    };
    (dl.querySelector('#crxrs') || go).focus();
  }

  /* ---------- ربط جوال إضافي: عميل له عقود على أكثر من جوال يرى كل عاملاته في «طلبي» ---------- */
  function askLink(ph, extra, unlink) {
    var c = find(ph); if (!c) return;
    var t = unlink ? 'فك ربط الجوال' : 'ربط جوال إضافي', b = unlink ? 'فك الربط' : 'ربط';
    var dsc = unlink
      ? 'تختفي من حساب العميل طلبات الاستقدام المسجّلة على الجوال <b dir="ltr">' + esc(extra) + '</b>. الطلبات نفسها لا تتغير.'
      : 'تظهر للعميل في صفحة «طلبي» كل طلبات الاستقدام المسجّلة على هذا الجوال، مع طلبات جواله الأساسي. تأكد أن الجوال يخص نفس العميل.';
    var dl = document.createElement('div'); dl.className = 'crx-dlg'; dl.setAttribute('role', 'dialog'); dl.setAttribute('aria-modal', 'true'); dl.setAttribute('aria-labelledby', 'crxdt');
    dl.innerHTML = '<div class="crx-box"><h2 id="crxdt">' + t + '</h2><p class="crx-who"><b>' + esc(c.name) + '</b> · <span dir="ltr">' + esc(c.ph) + '</span></p><p>' + dsc + '</p>' +
      (unlink ? '' : '<label class="crx-lbl">الجوال الإضافي<input id="crxph" inputmode="numeric" dir="ltr" maxlength="14" placeholder="05xxxxxxxx" value="' + esc(extra || '') + '"></label>') +
      '<p class="crx-err" id="crxer" hidden></p><div class="crx-btns"><button type="button" class="xbt crx-go ' + (unlink ? 'red' : 'blue') + '" id="crxgo">' + b + '</button><button type="button" class="xbt ghost" id="crxno">إلغاء</button></div></div>';
    document.body.appendChild(dl);
    var prev = document.activeElement;
    function close() { dl.remove(); document.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    dl.addEventListener('click', function (e) { if (e.target === dl) close(); });
    dl.querySelector('#crxno').onclick = close;
    var go = dl.querySelector('#crxgo'), inp = dl.querySelector('#crxph');
    function run() {
      var er = dl.querySelector('#crxer'), x = unlink ? extra : (inp ? inp.value : '');
      go.disabled = true; go.textContent = 'جارٍ التنفيذ…';
      client().rpc('staff_cust_link', { p_ph: ph, p_extra: x, p_action: unlink ? 'unlink' : 'link' }).then(function (r) {
        if (r.error) { er.textContent = errText(r.error); er.hidden = false; go.disabled = false; go.textContent = b; return; }
        close(); toast(unlink ? 'تم فك ربط الجوال' : 'تم ربط الجوال · تظهر طلباته للعميل في «طلبي»'); S.at = 0; load();
      }, function () { er.textContent = 'تعذّر الاتصال · حاول مرة ثانية'; er.hidden = false; go.disabled = false; go.textContent = b; });
    }
    go.onclick = run;
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    (inp || go).focus();
  }
  function phones(c) {
    var L = c.linked || [];
    return d(c.ph) + L.map(function (p) {
      return '<span class="crx-lk" title="جوال مربوط بالحساب"><span dir="ltr">' + esc(p) + '</span>' +
        (S.can ? '<button type="button" class="crx-x" data-crunlink="' + esc(p) + '" data-ph="' + esc(c.ph) + '" aria-label="فك ربط الجوال ' + esc(p) + '">×</button>' : '') + '</span>';
    }).join('');
  }
  function suggestBox(R) {
    var L = [];
    R.forEach(function (c) { (c.suggest || []).forEach(function (s) { L.push({ c: c, s: s }); }); });
    if (!L.length) return '';
    return '<section class="crx-sg" aria-label="اقتراحات ربط"><h2>اقتراحات ربط <b>' + L.length + '</b></h2>' +
      '<p>عملاء لهم طلبات استقدام على جوال آخر بنفس الاسم الكامل. راجع أن الجوال يخص نفس العميل قبل الربط، فالنظام لا يربط بنفسه.</p><ul>' +
      L.map(function (x) {
        return '<li><span><b>' + esc(x.c.name) + '</b> · حسابه <span dir="ltr">' + esc(x.c.ph) + '</span></span>' +
          '<span>طلبات على الجوال <b dir="ltr">' + esc(x.s.ph) + '</b>: ' + (x.s.refs || []).map(function (r, i) { return '#' + esc(r) + ' ' + esc((x.s.workers || [])[i] || ''); }).join(' · ') + '</span>' +
          (S.can ? '<button type="button" class="crx-ab blue" data-crlink="' + esc(x.s.ph) + '" data-ph="' + esc(x.c.ph) + '">ربط بالحساب</button>' : '') + '</li>';
      }).join('') + '</ul></section>';
  }

  function tag(c) { return '|' + (c.orders > 0 ? 'o' : 'n') + '|' + (c.legacy ? 'l' : 's') + '|' + (c.wa ? 'w' : '') + '|'; }
  function chip(v, l, n, on) { return '<button type="button" class="xfc' + (on ? ' on' : '') + '" data-chip="' + TID + '" data-v="' + v + '">' + l + ' <b>' + n + '</b></button>'; }
  function kpi(l, v, s, tone) { return '<div class="xkc' + (tone ? ' k-' + tone : '') + '"><span>' + l + '</span><strong class="v">' + v + '</strong><small>' + s + '</small></div>'; }
  function abtn(act, ph, cls) { return '<button type="button" class="crx-ab ' + cls + '" data-cract="' + act + '" data-ph="' + esc(ph) + '">' + ACT[act].b + '</button>'; }
  function d(v) { return '<span dir="ltr">' + esc(v || '—') + '</span>'; }

  function body() {
    if (S.err) return '<section class="xcd crx-msg"><p>' + esc(S.err) + '</p></section>';
    if (!S.rows) return '<section class="xcd crx-msg"><p>جارٍ جلب العملاء…</p></section>';
    var ALL = S.rows;
    var act = ALL.filter(function (c) { return !c.deleted && !c.blocked; });
    var blk = ALL.filter(function (c) { return !c.deleted && c.blocked; });
    var del = ALL.filter(function (c) { return c.deleted; });
    var V = S.view, R = V === 'blk' ? blk : V === 'del' ? del : act, n = R.length;

    var tabs = '<div class="crx-tabs" role="tablist" aria-label="حالة العملاء">' +
      [['act', 'العملاء النشطون', act.length], ['blk', 'المحظورون', blk.length], ['del', 'المحذوفون', del.length]].map(function (x) {
        return '<button type="button" role="tab" class="crx-tab' + (V === x[0] ? ' on' : '') + '" aria-selected="' + (V === x[0]) + '" data-crview="' + x[0] + '">' + x[1] + ' <b>' + x[2] + '</b></button>';
      }).join('') + '</div>';

    var k = '', chips = '';
    if (V === 'act') {
      var withO = R.filter(function (c) { return c.orders > 0; }).length;
      var legacy = R.filter(function (c) { return c.legacy; }).length;
      var wa = R.filter(function (c) { return c.wa; }).length;
      k = '<section class="xk">' +
        kpi('العملاء النشطون', n, 'غير محظورين ولا محذوفين') +
        kpi('لهم طلبات استقدام', withO, 'طلب واحد أو أكثر', 'g') +
        kpi('سجّلوا من الموقع', n - legacy, 'حسابات جديدة') +
        kpi('موافقون على عروض واتساب', wa, 'يمكن مراسلتهم بالعروض') + '</section>';
      chips = '<div class="xf" role="group" aria-label="تصفية">' + chip('', 'الكل', n, true) + chip('|o|', 'لهم طلبات', withO) + chip('|n|', 'بدون طلبات', n - withO) +
        chip('|l|', 'من الطلبات القديمة', legacy) + chip('|s|', 'سجّلوا من الموقع', n - legacy) + chip('|w|', 'موافقون على الواتساب', wa) + '</div>';
    } else {
      k = '<p class="crx-note">' + (V === 'blk'
        ? 'المحظور لا يستطيع الدخول أو استعادة كلمة المرور أو التسجيل من جديد بنفس الجوال أو الهوية. طلباته تبقى كما هي.'
        : 'المحذوف مخفي من قائمة العملاء ولا يستطيع الدخول. لم يُحذف أي طلب، ويمكن استرجاع الحساب.') + '</p>';
    }

    var tools = '<div class="xtb"><label class="xse"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
      '<input type="search" placeholder="ابحث بالاسم أو الجوال أو الهوية…" data-search="' + TID + '" aria-label="بحث في العملاء"></label><span class="xcount" id="' + TID + 'c">عرض ' + n + ' من ' + n + '</span>' +
      '<div class="xex" role="group" aria-label="تصدير"><button type="button" data-exp="copy" data-t="' + TID + '" title="نسخ الجدول">نسخ</button><button type="button" data-exp="xls" data-t="' + TID + '" title="تنزيل ملف Excel">Excel</button><button type="button" data-exp="print" data-t="' + TID + '" title="طباعة">طباعة</button></div></div>';

    var cols = ['#', 'الاسم', 'الجوال', 'رقم الهوية / الإقامة'];
    if (V === 'act') cols = cols.concat(['تاريخ الميلاد', 'تاريخ التسجيل', 'المصدر', 'الطلبات', 'آخر مرحلة', 'عروض واتساب']);
    if (V === 'blk') cols = cols.concat(['الطلبات', 'تاريخ الحظر', 'السبب', 'بواسطة']);
    if (V === 'del') cols = cols.concat(['الطلبات', 'تاريخ الحذف', 'بواسطة', 'الحالة قبل الحذف']);
    var acts = S.can;
    var th = '<thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + (acts ? '<th data-noexp="1">إجراءات</th>' : '') + '</tr></thead>';

    var tb = '<tbody>' + R.map(function (c, i) {
      var ord = c.orders > 0 ? '<b>' + c.orders + '</b>' + (c.last_ref ? ' <small class="crx-ref" dir="ltr">' + esc(c.last_ref) + '</small>' : '') : '<span class="crx-mut">—</span>';
      var td = [i + 1, esc(c.name || '—'), phones(c), d(c.nid)];
      var b = '';
      if (V === 'act') {
        td = td.concat([d(c.dob), d(c.at), c.legacy ? '<span class="crx-tag old">طلبات قديمة</span>' : '<span class="crx-tag new">الموقع</span>', ord,
          c.last_stage ? esc(c.last_stage) : '<span class="crx-mut">—</span>', c.wa ? 'نعم' : 'لا']);
        b = '<button type="button" class="crx-ab blue" data-crlink="" data-ph="' + esc(c.ph) + '">ربط جوال</button>' + abtn('block', c.ph, 'warn') + abtn('delete', c.ph, 'red');
      } else if (V === 'blk') {
        td = td.concat([ord, d(c.blocked_at), c.blocked_reason ? esc(c.blocked_reason) : '<span class="crx-mut">—</span>', esc(c.blocked_by || '—')]);
        b = abtn('unblock', c.ph, 'blue') + abtn('delete', c.ph, 'red');
      } else {
        td = td.concat([ord, d(c.deleted_at), esc(c.deleted_by || '—'), c.blocked ? '<span class="crx-tag blk">محظور</span>' : 'نشط']);
        b = abtn('restore', c.ph, 'blue');
      }
      var cls = V === 'act' && c.locked ? ' class="crx-lock" title="الحساب مقفل مؤقتًا بسبب محاولات دخول خاطئة"' : '';
      return '<tr data-tag="' + tag(c) + '"' + cls + '>' + td.map(function (v, j) { return '<td data-l="' + cols[j] + '">' + v + '</td>'; }).join('') +
        (acts ? '<td data-l="إجراءات" data-noexp="1"><div class="crx-acts">' + b + '</div></td>' : '') + '</tr>';
    }).join('') + '</tbody>';
    var empty = V === 'blk' ? 'لا يوجد عملاء محظورون' : V === 'del' ? 'لا يوجد عملاء محذوفون' : 'لا يوجد عملاء';
    var table = n ? '<div class="xtw"><table class="xt" id="' + TID + '" data-title="سجل العملاء · ' + (V === 'blk' ? 'المحظورون' : V === 'del' ? 'المحذوفون' : 'النشطون') + '">' + th + tb + '</table><p class="xempty" hidden>لا توجد نتائج مطابقة</p></div>'
      : '<section class="xcd crx-msg"><p>' + empty + '</p></section>';
    return tabs + k + (V === 'act' ? suggestBox(R) : '') + chips + (n ? tools : '') + table;
  }

  function paint(force) {
    if (route() !== 'Customers' || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    var box = m.querySelector('.crx');
    if (box && !force) return;
    var q = '', on = '';
    if (box) { var qi = box.querySelector('[data-search]'); q = qi ? qi.value : ''; var ch = box.querySelector('.xfc.on'); on = ch ? ch.dataset.v : ''; }
    var html = '<div class="crx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>سجل العملاء</h1><p>كل حسابات العملاء المسجلة في البرنامج · الجديدة تظهر هنا تلقائيًا' + (S.rows && !S.can ? ' · الحظر والحذف للمدير أو لمن يمنحه الصلاحية' : '') + '</p></div><div class="xha"><button type="button" class="xbt ghost" id="crxre">تحديث</button></div></header>' +
      body() + '</div>';
    m.innerHTML = html;
    var nb = m.querySelector('.crx');
    var re = nb.querySelector('#crxre'); if (re) re.onclick = function () { S.at = 0; load(); };
    /* تبويبات · تصفية · بحث · إجراءات: خاصة بهذه الصفحة حتى تعمل أيًّا كانت الواجهة الحاضنة */
    nb.addEventListener('click', function (e) {
      var v = e.target.closest('[data-crview]');
      if (v) { if (S.view !== v.dataset.crview) { S.view = v.dataset.crview; paint(true); var t = main() && main().querySelector('[data-crview="' + S.view + '"]'); if (t) t.focus(); } return; }
      var a = e.target.closest('[data-cract]');
      if (a) { e.preventDefault(); e.stopPropagation(); ask(a.dataset.cract, a.dataset.ph); return; }
      var lk = e.target.closest('[data-crlink]');
      if (lk) { e.preventDefault(); e.stopPropagation(); askLink(lk.dataset.ph, lk.dataset.crlink, false); return; }
      var ul = e.target.closest('[data-crunlink]');
      if (ul) { e.preventDefault(); e.stopPropagation(); askLink(ul.dataset.ph, ul.dataset.crunlink, true); return; }
      var c = e.target.closest('.xfc[data-chip="' + TID + '"]'); if (!c) return;
      nb.querySelectorAll('.xfc[data-chip="' + TID + '"]').forEach(function (b) { b.classList.toggle('on', b === c); });
      filt(nb);
    });
    nb.addEventListener('input', function (e) { if (e.target.dataset.search === TID) filt(nb); });
    if (on || q) {
      nb.querySelectorAll('.xfc').forEach(function (b) { b.classList.toggle('on', b.dataset.v === on); });
      var qi2 = nb.querySelector('[data-search]'); if (qi2) qi2.value = q;
      filt(nb);
    }
  }

  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }); }
  function filt(nb) {
    var t = nb.querySelector('#' + TID); if (!t) return;
    var qi = nb.querySelector('[data-search="' + TID + '"]'), q = digits(qi ? qi.value.trim() : '');
    var ch = nb.querySelector('.xfc.on[data-chip="' + TID + '"]'), tg = ch ? ch.dataset.v : '';
    var rows = t.querySelectorAll('tbody tr'), shown = 0;
    rows.forEach(function (tr) { var ok = (!q || tr.textContent.indexOf(q) >= 0) && (!tg || (tr.dataset.tag || '').indexOf(tg) >= 0); tr.style.display = ok ? '' : 'none'; if (ok) shown++; });
    var c = nb.querySelector('#' + TID + 'c'); if (c) c.textContent = 'عرض ' + shown + ' من ' + rows.length;
    var em = t.parentNode.querySelector('.xempty'); if (em) em.hidden = shown > 0;
  }

  function tick() {
    if (route() !== 'Customers' || !staffIn()) return;
    if (!S.rows || Date.now() - S.at > TTL) load();
    paint(false);
  }

  var st = document.createElement('style');
  st.textContent = '.crx-msg p{margin:0;padding:18px;text-align:center}.crx-tag{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.crx-tag.old{background:#FFF4DC;color:#8A5A00}.crx-tag.new{background:#E6F0FF;color:#1D4F9A}.crx-tag.blk{background:#FDE7E7;color:#A12626}.crx-ref{color:#6B7A90}.crx-mut{color:#9AA6B6}.crx-lock td{background:#FFF1F1}' +
    '.crx-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 14px;padding:4px;border-radius:14px;background:rgba(127,140,160,.14);width:max-content;max-width:100%}' +
    '.crx-tab{border:0;background:transparent;color:inherit;font:inherit;font-weight:700;padding:9px 16px;border-radius:10px;cursor:pointer;opacity:.75}' +
    '.crx-tab b{display:inline-block;min-width:22px;padding:0 6px;margin-inline-start:4px;border-radius:999px;background:rgba(127,140,160,.25);font-size:12px}' +
    '.crx-tab.on{background:#1D5FA8;color:#fff;opacity:1}.crx-tab.on b{background:rgba(255,255,255,.25)}.crx-tab:focus-visible,.crx-ab:focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}' +
    '.crx-note{margin:0 0 12px;padding:10px 14px;border-radius:12px;background:rgba(127,140,160,.12);font-size:14px}' +
    '.crx-acts{display:flex;gap:6px;flex-wrap:nowrap}.crx-ab{border:1px solid currentColor;background:transparent;font:inherit;font-size:13px;font-weight:700;padding:5px 12px;border-radius:9px;cursor:pointer;white-space:nowrap}' +
    '.crx-ab.warn{color:#B26A00}.crx-ab.red{color:#C62828}.crx-ab.blue{color:#1D5FA8}.crx-ab:hover{background:rgba(127,140,160,.14)}' +
    '.crx-dlg{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(7,27,51,.55)}' +
    '.crx-box{width:min(440px,100%);background:#fff;color:#0B1F3A;border-radius:18px;padding:22px;box-shadow:0 24px 60px -20px rgba(0,0,0,.5);direction:rtl;text-align:start}' +
    '.crx-box h2{margin:0 0 6px;font-size:20px}.crx-box p{margin:0 0 12px;line-height:1.8;color:#3D4B60}.crx-who{color:#0B1F3A!important}' +
    '.crx-lbl{display:flex;flex-direction:column;gap:6px;font-weight:700;font-size:14px;margin-bottom:12px}.crx-lbl input{height:44px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit}' +
    '.crx-err{color:#C62828!important;font-weight:700}.crx-btns{display:flex;gap:8px;justify-content:flex-start}.crx-go.red{background:#C62828;color:#fff}.crx-go.blue{background:#1D5FA8;color:#fff}' +
    '.crx-lk{display:inline-flex;align-items:center;gap:4px;margin-inline-start:6px;padding:1px 4px 1px 8px;border-radius:999px;background:#E6F0FF;color:#1D4F9A;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.crx-x{border:0;background:transparent;color:#C62828;font:inherit;font-size:15px;line-height:1;padding:0 4px;cursor:pointer;border-radius:999px}.crx-x:hover{background:#FDE7E7}.crx-x:focus-visible{outline:2px solid #3D8BFF}' +
    '.crx-sg{margin:0 0 14px;padding:14px 16px;border-radius:14px;border:1px solid #F0C36A;background:#FFF8E8;color:#4A3500}' +
    '.crx-sg h2{margin:0 0 4px;font-size:16px;color:#4A3500}.crx-sg h2 b{display:inline-block;min-width:22px;padding:0 7px;border-radius:999px;background:#F0C36A;color:#4A3500;font-size:12px;text-align:center}' +
    '.crx-sg p{margin:0 0 10px;font-size:14px}.crx-sg ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}' +
    '.crx-sg li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:10px 12px;border-radius:10px;background:#fff;color:#2B2200;font-size:14px}.crx-sg li .crx-ab{margin-inline-start:auto}' +
    '.crx-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;background:#0E2747;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
