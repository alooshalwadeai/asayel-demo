/* acc.js · صفحة «الحسابات» في لوحة الإدارة (#/Accounts) · للمدير فقط.
   الإيرادات: سعر كل طلب استقدام جديد تلقائيًا (الطلبات القديمة المنقولة لا تدخل).
   السندات: قبض · صرف · تحصيل من عميل (يُنقص المستحق ولا يُحسب إيرادًا مرة ثانية).
   المساهمون: النسبة ورأس المال ونصيب كل مساهم من صافي ربح الشهر.
   الدوال: staff_accounts · staff_acc_add · staff_acc_del · staff_acc_holder · staff_acc_holder_del.
   z28 كان يُفرغ هذه الصفحة؛ نضع علامته .z28e مخفية حتى لا يُفرغها. */
(function () {
  'use strict';
  if (window.XP_ACC) return; window.XP_ACC = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', START = '2026-12', TTL = 60000;
  var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var CAT = { out: ['وكلاء خارجيون', 'رواتب', 'إيجار ومصاريف المكتب', 'رسوم حكومية', 'تسويق', 'أخرى'], in: ['تأجير عمالة', 'إيراد آخر'] };
  var KIND = { in: 'قبض', out: 'صرف', coll: 'تحصيل' };
  var S = { d: null, at: 0, busy: false, err: '', tab: 'sum', m: '', pay: null, hed: null, saving: false };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-acc' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else { var d = document.createElement('div'); d.className = 'acx-toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); } }
  function digits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/[٫]/g, '.').replace(/[,،٬\s]/g, ''); }
  function num(n) { n = +n || 0; return n.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function sar(n) { return num(n) + ' ر.س'; }
  function sgn(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n)); }
  function day(v) { return v ? String(v).slice(0, 10).replace(/-/g, '/') : ''; }
  function today() { var d = new Date(Date.now() + 3 * 36e5); return d.toISOString().slice(0, 10); }
  function curM() { return today().slice(0, 7); }
  function mName(m) { var p = String(m).split('-'); return MN[(+p[1] || 1) - 1] + ' ' + p[0]; }
  function months() { var L = [], m = START, c = curM(); if (c < START) c = START; while (m <= c) { L.push(m); var y = +m.slice(0, 4), n = +m.slice(5) + 1; if (n > 12) { n = 1; y++; } m = y + '-' + (n < 10 ? '0' : '') + n; } return L.reverse(); }
  function errMsg(r) {
    var m = (r && r.error && r.error.message) || '';
    if (/JWT|jwt|expired/.test(m)) return 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة';
    return /[؀-ۿ]/.test(m) ? m : 'تعذّر الحفظ · حاول مرة ثانية';
  }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    if (!S.m) S.m = months()[0];
    client().rpc('staff_accounts', { p_month: S.m }).then(function (r) {
      S.busy = false;
      if (r.error) S.err = /JWT|jwt|expired/.test(r.error.message || '') ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : (/للمدير/.test(r.error.message || '') ? 'صفحة الحسابات للمدير فقط' : 'تعذّر جلب الحسابات · حدّث الصفحة وحاول مرة ثانية');
      else { S.d = r.data; S.at = Date.now(); }
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }
  function call(fn, args, ok) {
    if (S.saving) return; S.saving = true;
    client().rpc(fn, args).then(function (r) {
      S.saving = false;
      if (r.error) return toast(errMsg(r));
      toast(ok); S.pay = null; S.hed = null; S.at = 0; load();
    }, function () { S.saving = false; toast('تعذّر الاتصال · تأكد من الإنترنت'); });
  }

  /* ---------- الحسابات المشتقة ---------- */
  function income(d) { return (+d.inc_orders || 0) + (+d.inc_other || 0); }
  function byCat(d, kind) { var o = {}; d.entries.forEach(function (e) { if (e.kind === kind) { var k = e.cat || (kind === 'out' ? 'أخرى' : 'إيراد آخر'); o[k] = (o[k] || 0) + (+e.amount || 0); } }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (k) { return [k, o[k]]; }); }
  function pctSum(d) { return d.holders.reduce(function (s, h) { return s + (+h.pct || 0); }, 0); }
  function share(d, h) { return Math.round((+d.net || 0) * (+h.pct || 0)) / 100; }

  /* ---------- التبويبات ---------- */
  function kpis(d) {
    var n = +d.net || 0;
    return '<div class="acx-k">' +
      '<div class="acx-kc"><span>إيرادات الشهر</span><strong class="b">' + num(income(d)) + '</strong><small>' + d.orders.length + ' طلب جديد' + ((+d.inc_other || 0) ? ' · وسندات قبض ' + num(d.inc_other) : '') + '</small></div>' +
      '<div class="acx-kc"><span>المصروفات</span><strong class="r">' + num(d.expense) + '</strong><small>سندات الصرف هذا الشهر</small></div>' +
      '<div class="acx-kc"><span>صافي الربح</span><strong class="' + (n < 0 ? 'r' : 'g') + '"><bdi dir="ltr">' + (n < 0 ? '−' : '') + num(Math.abs(n)) + '</bdi></strong><small>' + (n < 0 ? 'خسارة · المصروفات أكبر من الإيرادات' : 'الإيرادات ناقص المصروفات') + '</small></div>' +
      '<div class="acx-kc"><span>مستحق على العملاء</span><strong>' + num(d.due) + '</strong><small>' + d.dues.length + ' طلب لم يُحصَّل كاملًا</small></div></div>';
  }
  function tSum(d) {
    var rows = '<tr><td>طلبات استقدام جديدة (' + d.orders.length + ')</td><td>' + tag('in') + '</td><td class="n g">' + sgn(+d.inc_orders || 0) + '</td></tr>' +
      byCat(d, 'in').map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td>' + tag('in') + '</td><td class="n g">' + sgn(c[1]) + '</td></tr>'; }).join('') +
      byCat(d, 'out').map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td>' + tag('out') + '</td><td class="n r">' + sgn(-c[1]) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td>صافي الربح</td><td></td><td class="n ' + ((+d.net || 0) < 0 ? 'r' : 'g') + '">' + sgn(+d.net || 0) + '</td></tr>';
    var M = d.months.filter(function (x) { return x.m >= START; }), mx = 1;
    M.forEach(function (x) { mx = Math.max(mx, +x.inc || 0, +x.out || 0); });
    var bars = M.length > 1 ? '<section class="acx-p"><h2>الإيرادات والمصروفات لكل شهر</h2><p class="s">منذ بداية الحسابات · بالريال</p><div class="acx-lg"><span><i class="in"></i>إيرادات</span><span><i class="out"></i>مصروفات</span></div><div class="acx-bars">' +
      M.map(function (x) { var n = (+x.inc || 0) - (+x.out || 0); return '<div class="acx-br"><span>' + mName(x.m).split(' ')[0] + '</span><span class="acx-tr"><i class="in" style="width:' + Math.max(1, x.inc / mx * 100) + '%"></i><i class="out" style="width:' + Math.max(1, x.out / mx * 100) + '%"></i></span><b class="' + (n < 0 ? 'r' : 'g') + '">' + sgn(n) + '</b></div>'; }).join('') + '</div></section>' : '';
    return kpis(d) + '<div class="acx-grid"><section class="acx-p"><h2>تفصيل ' + mName(d.month) + '</h2><p class="s">من أين جاء الدخل وأين صُرف · بالريال</p>' +
      '<div class="acx-tw"><table class="acx-t"><thead><tr><th>البند</th><th>النوع</th><th>المبلغ</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      ((+d.collected || 0) ? '<p class="note">حُصِّل من العملاء هذا الشهر ' + sar(d.collected) + ' · لا يُحسب إيرادًا مرة ثانية لأن سعر الطلب محسوب</p>' : '') + '</section>' +
      holdersShare(d) + '</div>' + bars;
  }
  function holdersShare(d) {
    var H = d.holders;
    if (!H.length) return '<section class="acx-p"><h2>نصيب المساهمين</h2><p class="s">صافي الربح × نسبة كل مساهم</p><div class="acx-empty">لم تُضف المساهمين بعد<br><button type="button" class="acx-btn" data-atab="hold">إضافة المساهمين</button></div></section>';
    var tc = 0, ts = 0;
    var b = H.map(function (h) { var s = share(d, h); tc += +h.capital || 0; ts += s; return '<tr><td>' + esc(h.name) + '</td><td class="n">' + num(h.pct) + '%</td><td class="n">' + num(h.capital) + '</td><td class="n ' + (s < 0 ? 'r' : 'g') + '">' + sgn(s) + '</td></tr>'; }).join('');
    var p = pctSum(d);
    return '<section class="acx-p"><h2>نصيب المساهمين من ربح ' + mName(d.month).split(' ')[0] + '</h2><p class="s">صافي الربح <bdi dir="ltr">' + num(d.net) + '</bdi> ر.س × نسبة كل مساهم</p>' +
      '<div class="acx-tw"><table class="acx-t"><thead><tr><th>المساهم</th><th>النسبة</th><th>رأس المال</th><th>نصيبه</th></tr></thead><tbody>' + b +
      '<tr class="tot"><td>الإجمالي</td><td class="n">' + num(p) + '%</td><td class="n">' + num(tc) + '</td><td class="n">' + sgn(Math.round(ts * 100) / 100) + '</td></tr></tbody></table></div>' +
      (p < 100 ? '<p class="note warn">النسب مجموعها ' + num(p) + '% · المتبقي ' + num(100 - p) + '% غير موزّع</p>' : '') + '</section>';
  }
  function tag(k) { return '<span class="acx-tag ' + k + '">' + (k === 'in' ? 'إيراد' : k === 'out' ? 'مصروف' : 'تحصيل') + '</span>'; }

  function tBook(d) {
    var open = curM() === d.month;
    var form = '<form class="acx-add" id="acxadd"><div class="acx-seg" role="radiogroup" aria-label="نوع السند">' +
      '<label><input type="radio" name="k" value="in"> سند قبض</label><label><input type="radio" name="k" value="out" checked> سند صرف</label></div>' +
      '<label>التاريخ<input type="date" name="at" value="' + (open ? today() : d.month + '-01') + '" min="' + START + '-01" max="' + today() + '" required></label>' +
      '<label>المبلغ (ر.س)<input name="amount" inputmode="decimal" autocomplete="off" required placeholder="0"></label>' +
      '<label>التصنيف<select name="cat">' + CAT.out.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
      '<label class="acx-q">البيان<input name="note" maxlength="200" placeholder="مثال: حوالة وكيل أثيوبيا"></label>' +
      '<button type="submit" class="acx-btn pr">حفظ السند</button></form>';
    var rows = d.orders.map(function (o) { return { auto: 1, at: o.at, kind: 'in', note: 'طلب #' + o.ref + ' · ' + (o.cust || '') + (o.worker ? ' · ' + o.worker : ''), cat: 'استقدام', amount: o.total, by: 'تلقائي' }; })
      .concat(d.entries.map(function (e) { return { id: e.id, at: e.at, kind: e.kind, note: e.kind === 'coll' ? 'تحصيل طلب #' + e.ref + ' · ' + (e.cust || '') + (e.note ? ' · ' + e.note : '') : e.note, cat: e.kind === 'coll' ? 'تحصيل من عميل' : e.cat, amount: e.amount, by: e.by }; }))
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var tb = rows.map(function (r) {
      var v = r.kind === 'out' ? -r.amount : +r.amount;
      return '<tr' + (r.kind === 'coll' ? ' class="muted"' : '') + '><td class="n" data-l="التاريخ">' + day(r.at) + '</td><td data-l="النوع">' + tag(r.kind) + '</td><td data-l="البيان">' + esc(r.note || '-') + '</td><td data-l="التصنيف">' + esc(r.cat || '') + '</td>' +
        '<td class="n ' + (r.kind === 'out' ? 'r' : r.kind === 'coll' ? '' : 'g') + '" data-l="المبلغ">' + (r.kind === 'coll' ? num(r.amount) : sgn(v)) + '</td><td data-l="بواسطة">' + esc(r.by || '') + '</td>' +
        '<td class="x">' + (r.id ? '<button type="button" class="acx-del" data-adel="' + r.id + '" aria-label="حذف السند">حذف</button>' : '') + '</td></tr>';
    }).join('');
    return '<section class="acx-p"><h2>سند جديد</h2><p class="s">إيرادات الطلبات الجديدة تدخل تلقائيًا · سجّل هنا المصروفات وأي دخل آخر</p>' + form + '</section>' +
      '<section class="acx-p"><h2>حركات ' + mName(d.month) + '</h2><p class="s">' + rows.length + ' حركة · التحصيل من العملاء يظهر للمتابعة ولا يدخل في الربح</p>' +
      (rows.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>التاريخ</th><th>النوع</th><th>البيان</th><th>التصنيف</th><th>المبلغ</th><th>بواسطة</th><th></th></tr></thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">لا توجد حركات في هذا الشهر</div>') + '</section>';
  }

  function tDues(d) {
    var L = d.dues;
    var tb = L.map(function (o) {
      var on = S.pay === o.id;
      return '<tr><td data-l="رقم الطلب">' + esc(o.ref) + '</td><td data-l="العميل">' + esc(o.cust) + '</td><td class="n" data-l="الجوال">' + esc(o.phone) + '</td><td data-l="العاملة">' + esc(o.worker || '') + '</td>' +
        '<td class="n" data-l="سعر الطلب">' + num(o.total) + '</td><td class="n r" data-l="المستحق">' + num(o.due) + '</td><td class="x">' + (on ? '' : '<button type="button" class="acx-btn sm" data-apay="' + o.id + '">تسجيل دفعة</button>') + '</td></tr>' +
        (on ? '<tr class="acx-payrow"><td colspan="7"><form class="acx-add" id="acxpay" data-oid="' + o.id + '"><label>المبلغ المستلم (ر.س)<input name="amount" inputmode="decimal" value="' + (+o.due || 0) + '" required></label>' +
          '<label>التاريخ<input type="date" name="at" value="' + today() + '" min="' + START + '-01" max="' + today() + '" required></label><label class="acx-q">ملاحظة<input name="note" maxlength="200" placeholder="مثال: تحويل بنكي"></label>' +
          '<button type="submit" class="acx-btn pr">حفظ الدفعة</button><button type="button" class="acx-btn" data-apay="">إلغاء</button></form></td></tr>' : '');
    }).join('');
    return '<section class="acx-p"><h2>مستحقات العملاء</h2><p class="s">على الطلبات الجديدة فقط · الإجمالي <b>' + sar(d.due) + '</b> على ' + L.length + ' طلب</p>' +
      (L.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الجوال</th><th>العاملة</th><th>سعر الطلب</th><th>المستحق</th><th></th></tr></thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">لا توجد مبالغ مستحقة على العملاء</div>') + '</section>';
  }

  function tHold(d) {
    var H = d.holders, p = pctSum(d), ed = S.hed;
    function f(h) {
      return '<form class="acx-add" id="acxhold" data-hid="' + (h ? h.id : '') + '"><label class="acx-q">اسم المساهم<input name="name" maxlength="80" value="' + esc(h ? h.name : '') + '" required></label>' +
        '<label>النسبة %<input name="pct" inputmode="decimal" value="' + (h ? h.pct : '') + '" required placeholder="' + (h ? '' : num(100 - p)) + '"></label>' +
        '<label>رأس المال (ر.س)<input name="capital" inputmode="decimal" value="' + (h ? h.capital : '') + '" placeholder="0"></label>' +
        '<button type="submit" class="acx-btn pr">' + (h ? 'حفظ التعديل' : 'إضافة المساهم') + '</button>' + (h ? '<button type="button" class="acx-btn" data-ahed="">إلغاء</button>' : '') + '</form>';
    }
    var tb = H.map(function (h) {
      if (ed === h.id) return '<tr class="acx-payrow"><td colspan="6">' + f(h) + '</td></tr>';
      var s = share(d, h);
      return '<tr><td data-l="المساهم">' + esc(h.name) + '</td><td class="n" data-l="النسبة">' + num(h.pct) + '%</td><td class="n" data-l="رأس المال">' + num(h.capital) + '</td><td class="n ' + (s < 0 ? 'r' : 'g') + '" data-l="نصيبه">' + sgn(s) + '</td>' +
        '<td class="x"><button type="button" class="acx-btn sm" data-ahed="' + h.id + '">تعديل</button></td><td class="x"><button type="button" class="acx-del" data-ahdel="' + h.id + '" aria-label="حذف المساهم ' + esc(h.name) + '">حذف</button></td></tr>';
    }).join('');
    return '<section class="acx-p"><h2>المساهمون</h2><p class="s">مجموع النسب ' + num(p) + '% من 100% · النصيب محسوب من صافي ربح ' + mName(d.month) + ' (<bdi dir="ltr">' + num(d.net) + '</bdi> ر.س)</p>' +
      (H.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>المساهم</th><th>النسبة</th><th>رأس المال</th><th>نصيبه</th><th></th><th></th></tr></thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">لا يوجد مساهمون بعد · أضف أول مساهم من النموذج</div>') + '</section>' +
      (p < 100 ? '<section class="acx-p"><h2>مساهم جديد</h2><p class="s">المتبقي ' + num(100 - p) + '%</p>' + f(null) + '</section>' : '');
  }

  var TABS = [['sum', 'الملخص', tSum], ['book', 'القبض والصرف', tBook], ['dues', 'مستحقات العملاء', tDues], ['hold', 'المساهمون', tHold]];
  function body() {
    if (S.err) return '<section class="acx-p acx-msg"><p>' + esc(S.err) + '</p></section>';
    if (!S.d) return '<section class="acx-p acx-msg"><p>جارٍ تجهيز الحسابات…</p></section>';
    var T = TABS.filter(function (t) { return t[0] === S.tab; })[0] || TABS[0];
    return '<div class="acx-tabs" role="tablist" aria-label="أقسام الحسابات">' + TABS.map(function (t) { return '<button type="button" role="tab" class="acx-tab' + (t[0] === S.tab ? ' on' : '') + '" aria-selected="' + (t[0] === S.tab) + '" data-atab="' + t[0] + '">' + t[1] + (t[0] === 'dues' && S.d.dues.length ? ' <b>' + S.d.dues.length + '</b>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="acx-info">الحسابات تبدأ من <b>1 ديسمبر 2026</b> · الطلبات القديمة المنقولة لا تدخل فيها · سعر كل طلب جديد يدخل الإيرادات تلقائيًا</div>' +
      T[2](S.d);
  }

  function paint(force) {
    if (route() !== 'Accounts' || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    if (m.querySelector('.acx') && !force) return;
    var ae = document.activeElement, keep = ae && ae.dataset && (ae.dataset.atab || ae.dataset.apay || ae.dataset.ahed);
    m.innerHTML = '<div class="acx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>الحسابات</h1><p>إيرادات الطلبات والمصروفات وصافي الربح ونصيب كل مساهم</p></div><div class="xha acx-per">' +
      '<label class="acx-sr" for="acxm">الشهر</label><select id="acxm">' + months().map(function (x) { return '<option value="' + x + '"' + (x === S.m ? ' selected' : '') + '>' + mName(x) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="xbt ghost" data-aexp="xls">Excel</button><button type="button" class="xbt" data-aexp="print">طباعة</button></div></header>' +
      body() + '</div>';
    var nb = m.querySelector('.acx');
    if (keep) { var b = nb.querySelector('[data-atab="' + keep + '"],[data-apay="' + keep + '"],[data-ahed="' + keep + '"]'); if (b) b.focus(); }
    var pf = nb.querySelector('#acxpay input[name=amount], #acxhold[data-hid]:not([data-hid=""]) input[name=name]'); if (pf && (S.pay || S.hed)) pf.focus();
    nb.querySelector('#acxm').onchange = function (e) { S.m = e.target.value; S.d = null; S.pay = null; S.hed = null; paint(true); load(); };
    nb.addEventListener('click', onClick);
    nb.addEventListener('change', function (e) {
      if (e.target.name === 'k') { var sel = nb.querySelector('#acxadd select[name=cat]'); if (sel) sel.innerHTML = CAT[e.target.value].map(function (c) { return '<option>' + c + '</option>'; }).join(''); }
    });
    nb.addEventListener('submit', onSubmit);
  }
  function onClick(e) {
    var t = e.target.closest('[data-atab]'); if (t) { S.tab = t.dataset.atab; S.pay = null; S.hed = null; paint(true); return; }
    t = e.target.closest('[data-apay]'); if (t) { S.pay = t.dataset.apay || null; paint(true); return; }
    t = e.target.closest('[data-ahed]'); if (t) { S.hed = t.dataset.ahed || null; paint(true); return; }
    t = e.target.closest('[data-adel]'); if (t) { if (confirm('حذف هذا السند؟ إذا كان تحصيلًا يرجع المبلغ إلى مستحقات العميل.')) call('staff_acc_del', { p_id: t.dataset.adel }, 'تم حذف السند'); return; }
    t = e.target.closest('[data-ahdel]'); if (t) { if (confirm('حذف هذا المساهم من القائمة؟')) call('staff_acc_holder_del', { p_id: t.dataset.ahdel }, 'تم حذف المساهم'); return; }
    t = e.target.closest('[data-aexp]'); if (t) exp(t.dataset.aexp);
  }
  function amt(v) { var n = parseFloat(digits(v)); return isFinite(n) ? n : NaN; }
  function onSubmit(e) {
    e.preventDefault();
    var f = e.target, g = function (n) { var el = f.querySelector('[name="' + n + '"]' + (n === 'k' ? ':checked' : '')); return el ? el.value : ''; };
    if (f.id === 'acxadd') {
      var a = amt(g('amount')); if (!(a > 0)) return toast('اكتب المبلغ بالأرقام');
      call('staff_acc_add', { p_kind: g('k'), p_at: g('at'), p_amount: a, p_cat: g('cat'), p_note: g('note').trim(), p_order: null }, g('k') === 'in' ? 'تم حفظ سند القبض' : 'تم حفظ سند الصرف');
    } else if (f.id === 'acxpay') {
      var p = amt(g('amount')); if (!(p > 0)) return toast('اكتب المبلغ المستلم بالأرقام');
      call('staff_acc_add', { p_kind: 'coll', p_at: g('at'), p_amount: p, p_cat: 'تحصيل من عميل', p_note: g('note').trim(), p_order: f.dataset.oid }, 'تم تسجيل الدفعة');
    } else if (f.id === 'acxhold') {
      var pc = amt(g('pct')), cp = g('capital').trim() ? amt(g('capital')) : 0;
      if (!(pc > 0 && pc <= 100)) return toast('النسبة رقم بين 0 و 100');
      if (!(cp >= 0)) return toast('رأس المال بالأرقام');
      call('staff_acc_holder', { p_id: f.dataset.hid || null, p_name: g('name').trim(), p_pct: pc, p_capital: cp }, f.dataset.hid ? 'تم حفظ التعديل' : 'تمت إضافة المساهم');
    }
  }

  /* ---------- التصدير: Excel لحركات الشهر · طباعة تقرير الشهر ---------- */
  function exp(kind) {
    var d = S.d; if (!d) return;
    var mn = mName(d.month);
    var head = ['التاريخ', 'النوع', 'البيان', 'التصنيف', 'المبلغ', 'بواسطة'];
    var rows = d.orders.map(function (o) { return [day(o.at), 'إيراد', 'طلب #' + o.ref + ' · ' + (o.cust || ''), 'استقدام', num(o.total), 'تلقائي']; })
      .concat(d.entries.map(function (x) { return [day(x.at), KIND[x.kind], x.kind === 'coll' ? 'تحصيل طلب #' + x.ref + ' · ' + (x.cust || '') : x.note, x.kind === 'coll' ? 'تحصيل من عميل' : x.cat, (x.kind === 'out' ? '-' : '') + num(x.amount), x.by]; }))
      .sort(function (a, b) { return b[0].localeCompare(a[0]); });
    function tbl(h, r) { return '<table><thead><tr>' + h.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x) { return '<tr>' + x.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
    var sum = [['إيرادات الطلبات الجديدة', num(d.inc_orders)], ['إيرادات أخرى', num(d.inc_other)], ['المصروفات', num(d.expense)], ['صافي الربح', num(d.net)], ['مستحق على العملاء', num(d.due)]];
    if (kind === 'xls') {
      var html = '<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO) + ' · الحسابات · ' + esc(mn) + '</h3>' + tbl(['البند', 'المبلغ'], sum) + '<br>' + tbl(head, rows) +
        (d.holders.length ? '<br>' + tbl(['المساهم', 'النسبة', 'رأس المال', 'نصيبه'], d.holders.map(function (h) { return [h.name, num(h.pct) + '%', num(h.capital), num(share(d, h))]; })) : '') + '</body></html>';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' }));
      a.download = 'الحسابات ' + d.month + '.xls';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return toast('تم تنزيل ملف Excel');
    }
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    document.body.appendChild(f);
    var doc = f.contentDocument; doc.open();
    doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>الحسابات ' + esc(mn) + '</title><style>' +
      '@page{size:A4;margin:12mm}body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:#0B1F3A;margin:0}' +
      '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0E2747;padding-bottom:8px;margin-bottom:10px}.hd b{font-size:18px}.hd span{font-size:12px;color:#4A5A70}' +
      'h1{font-size:17px;margin:0 0 8px}h2{font-size:14px;margin:14px 0 6px}table{width:100%;border-collapse:collapse;font-size:11.5px}' +
      'th{background:#0E2747;color:#fff;padding:6px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:5px 6px;border-bottom:1px solid #D6DEE8}' +
      'thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>' +
      '<div class="hd"><b>' + (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><span>تاريخ الطباعة ' + esc(day(today())) + '</span></div><h1>الحسابات · ' + esc(mn) + '</h1>' +
      '<h2>الملخص</h2>' + tbl(['البند', 'المبلغ (ر.س)'], sum) +
      (d.holders.length ? '<h2>نصيب المساهمين</h2>' + tbl(['المساهم', 'النسبة', 'رأس المال', 'نصيبه'], d.holders.map(function (h) { return [h.name, num(h.pct) + '%', num(h.capital), num(share(d, h))]; })) : '') +
      '<h2>الحركات</h2>' + (rows.length ? tbl(head, rows) : '<p>لا توجد حركات</p>') + '</body></html>');
    doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّرت الطباعة'); } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  function tick() {
    if (route() !== 'Accounts' || !staffIn()) return;
    var ae = document.activeElement, typing = ae && ae.closest && ae.closest('.acx form');
    if (!S.d || (Date.now() - S.at > TTL && !typing && !S.pay && !S.hed)) load();
    paint(false);
  }

  var st = document.createElement('style');
  st.textContent = '.acx{color:#0B1F3A}.acx-msg p{margin:0;padding:18px;text-align:center}' +
    '.acx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.acx-per{display:flex;gap:6px;align-items:center}.acx-per select{height:38px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit;font-size:14px;font-weight:700;background:#fff;color:#0B1F3A}' +
    '.acx-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 14px;padding:4px;border-radius:14px;background:rgba(127,140,160,.14);width:max-content;max-width:100%}' +
    '.acx-tab{border:0;background:transparent;font:inherit;font-weight:700;color:#4A5A70;padding:9px 18px;border-radius:10px;cursor:pointer}.acx-tab:hover{color:#0B1F3A}.acx-tab.on{background:#1D5FA8;color:#fff}' +
    '.acx-tab b{display:inline-block;min-width:20px;padding:0 6px;border-radius:99px;background:#B42318;color:#fff;font-size:12px}' +
    '.acx :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}' +
    '.acx-info{padding:11px 16px;border-radius:12px;background:#EEF5FF;border:1px solid #9CC0EA;color:#0E2747;font-size:14px;margin-bottom:14px}' +
    '.acx-k{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}.acx-kc{background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:14px 16px}' +
    '.acx-kc span{font-size:13px;color:#6B7A90}.acx-kc strong{display:block;font-size:24px;margin:4px 0 2px;color:#0B1F3A}.acx-kc small{font-size:12px;color:#6B7A90}' +
    '.acx .g{color:#16794A!important}.acx .r{color:#B42318!important}.acx .b{color:#1D5FA8!important}' +
    '.acx-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:14px;align-items:start}' +
    '.acx-p{background:#fff;color:#0B1F3A;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px;margin-bottom:14px}.acx-grid .acx-p{margin-bottom:0}.acx-grid{margin-bottom:14px}' +
    '.acx-p h2{margin:0 0 2px;font-size:17px;color:#0B1F3A}.acx-p .s{margin:0 0 12px;color:#6B7A90;font-size:13px}.acx-p .s b{color:#0B1F3A}' +
    '.acx-tw{overflow-x:auto}.acx-t{width:100%;border-collapse:collapse;font-size:14px}.acx-t th{background:#0E2747;color:#fff;text-align:start;padding:9px;font-weight:700;white-space:nowrap}' +
    '.acx-t td{padding:9px;border-bottom:1px solid #EEF2F7;color:#0B1F3A}.acx-t td.n{direction:ltr;text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.acx-t td.x{width:1%;white-space:nowrap}' +
    '.acx-t tr.tot td{font-weight:800;background:#F6F8FB}.acx-t tr.muted td{background:#FAFBFD;color:#4A5A70}.acx-t tbody tr:hover td{background:#F6F8FB}.acx-t tr.acx-payrow td{background:#F3F7FD}' +
    '.acx-tag{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;white-space:nowrap}.acx-tag.in{background:#E7F6EE;color:#16794A}.acx-tag.out{background:#FDECEA;color:#B42318}.acx-tag.coll{background:#EEF2F7;color:#33445C}' +
    '.note{margin:10px 0 0;font-size:13px;color:#4A5A70}.note.warn{color:#7A4B00}' +
    '.acx-lg{display:flex;gap:14px;font-size:12px;color:#4A5A70;margin-bottom:10px}.acx-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:middle}' +
    '.acx-bars{display:flex;flex-direction:column;gap:9px}.acx-br{display:grid;grid-template-columns:70px 1fr 100px;gap:10px;align-items:center;font-size:13px}.acx-br b{direction:ltr;text-align:end}' +
    '.acx-tr{display:flex;flex-direction:column;gap:3px}.acx-tr i,.acx-lg i{background:#1D5FA8}.acx-tr i{display:block;height:9px;border-radius:99px}.acx-tr i.out,.acx-lg i.out{background:#E48A7B}' +
    '.acx-add{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.acx-add label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:#4A5A70}' +
    '.acx-add input:not([type=radio]),.acx-add select{height:38px;border:1px solid #C9D3E0;border-radius:9px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:#0B1F3A;min-width:130px;box-sizing:border-box}' +
    '.acx-q{flex:1;min-width:200px}.acx-q input{width:100%}' +
    '.acx-seg{display:flex;gap:4px;padding:3px;border-radius:10px;background:#EEF2F7;align-self:flex-end}.acx-seg label{flex-direction:row!important;align-items:center;gap:6px!important;padding:7px 12px;border-radius:8px;cursor:pointer;color:#0B1F3A!important}' +
    '.acx-seg label:has(input:checked){background:#fff;box-shadow:0 1px 2px rgba(14,39,71,.18)}' +
    '.acx-btn{height:38px;border:1px solid #C9D3E0;background:#fff;color:#0B1F3A;border-radius:10px;padding:0 16px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.acx-btn:hover{background:#F3F6FA}' +
    '.acx-btn.pr{background:#1D5FA8;border-color:#1D5FA8;color:#fff}.acx-btn.pr:hover{background:#174E8C}.acx-btn.sm{height:32px;padding:0 12px;font-size:13px}' +
    '.acx-del{border:0;background:transparent;color:#B42318;font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:4px 6px}' +
    '.acx-empty{padding:24px;text-align:center;color:#4A5A70;background:#F6F8FB;border-radius:12px;line-height:2.2}' +
    '.acx-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;background:#0E2747;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700}' +
    '@media(max-width:900px){.acx-k{grid-template-columns:repeat(2,1fr)}.acx-grid{grid-template-columns:1fr}}' +
    '@media(max-width:640px){.acx-t thead{display:none}.acx-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:6px 0}.acx-t td{display:flex;justify-content:space-between;gap:10px;border:0;padding:5px 4px}.acx-t td[data-l]::before{content:attr(data-l);font-weight:700;color:#6B7A90}.acx-t td.n{direction:rtl}.acx-tabs{width:auto}}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
