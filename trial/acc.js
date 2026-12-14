/* trial/acc.js · البرنامج المحاسبي الشامل في صفحة «الحسابات» (#/Accounts) · الموقع التجريبي فقط (طلب علي 14/12/2026).
   يحل محل acc.js في التجريبي (tools/make-trial.py) ويُحمَّل من trial/p.js قبل z17 و z18.
   الجديد عن acc.js:
   - صلاحية «الحسابات» (accounts) يمنحها المدير من صفحة الموظفين، والصفحة تظهر في القائمة لمن معه الصلاحية.
   - العملة في السندات: ريال أو دولار (الدولار يُحوَّل للريال بسعر ثابت يُعدَّل من «البنود والإعدادات»).
   - «البنود»: يضيفها المستخدم بنفسه (التفويض، الفحص الطبي، ...) بمبلغ ثابت لكل جنسية وعملة.
   - «مساند والرسوم»: كل عميل تم سداده في الشهر = سعر الجنسية بدون ضريبة وبدون تأمين + رسوم البنود لكل عاملة (قابلة للتعديل لعاملة معيّنة).
   - المساهمون للمدير فقط.
   الدوال: staff_accounts · staff_acc_add · staff_acc_del · staff_acc_item · staff_acc_item_del · staff_acc_fee · staff_acc_usd · staff_acc_holder · staff_acc_holder_del */
(function () {
  'use strict';
  if (window.XP_ACC) return; window.XP_ACC = 2;

  /* القائمة وصفحة الموظفين: «الحسابات» بصلاحية بدل «للمدير فقط» */
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z18 = MP.z18 || []).push(['["Accounts","الحسابات (نسخة تجريبية)",["!"]]', '["Accounts","الحسابات",["accounts"]]']);
  (MP.z17 = MP.z17 || []).push(['["transfer","قسم نقل الخدمات (نقل الكفالة)"]', '["transfer","قسم نقل الخدمات (نقل الكفالة)"],["accounts","الحسابات: السندات ومبالغ مساند والرسوم والبنود"]']);

  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', START = '2026-12', TTL = 60000;
  var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var CAT = { out: ['وكلاء خارجيون', 'رواتب', 'إيجار ومصاريف المكتب', 'رسوم حكومية', 'تسويق', 'أخرى'], in: ['تأجير عمالة', 'إيراد آخر'] };
  var KIND = { in: 'قبض', out: 'صرف', coll: 'تحصيل' };
  var CUR = { SAR: 'ريال', USD: 'دولار' };
  var S = { d: null, at: 0, busy: false, err: '', tab: 'sum', m: '', pay: null, hed: null, fed: null, ied: null, saving: false, q: '' };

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
  function money(n, c) { return c === 'USD' ? num(n) + ' $' : num(n) + ' ر.س'; }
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
  function amt(v) { var n = parseFloat(digits(v)); return isFinite(n) ? n : NaN; }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    if (!S.m) S.m = months()[0];
    client().rpc('staff_accounts', { p_month: S.m }).then(function (r) {
      S.busy = false;
      if (r.error) { var m = r.error.message || ''; S.err = /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : (/صلاحية|للمدير/.test(m) ? 'ليس لديك صلاحية «الحسابات» · اطلبها من المدير' : 'تعذّر جلب الحسابات · حدّث الصفحة وحاول مرة ثانية'); }
      else { S.d = r.data; S.at = Date.now(); if (S.tab === 'hold' && !S.d.mgr) S.tab = 'sum'; }
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }
  function call(fn, args, ok) {
    if (S.saving) return; S.saving = true;
    client().rpc(fn, args).then(function (r) {
      S.saving = false;
      if (r.error) return toast(errMsg(r));
      toast(ok); S.pay = null; S.hed = null; S.fed = null; S.ied = null; S.at = 0; load();
    }, function () { S.saving = false; toast('تعذّر الاتصال · تأكد من الإنترنت'); });
  }
  /* عدة حفظات متتالية (رسوم العاملة) ثم تحديث واحد */
  function calls(list, ok) {
    if (S.saving || !list.length) { if (!list.length) { S.fed = null; paint(true); } return; }
    S.saving = true;
    var c = client(), i = 0;
    (function next() {
      if (i >= list.length) { S.saving = false; toast(ok); S.fed = null; S.at = 0; load(); return; }
      var x = list[i++];
      c.rpc(x[0], x[1]).then(function (r) { if (r.error) { S.saving = false; toast(errMsg(r)); S.at = 0; load(); return; } next(); }, function () { S.saving = false; toast('تعذّر الاتصال · تأكد من الإنترنت'); });
    })();
  }

  /* ---------- الحسابات المشتقة ---------- */
  function income(d) { return (+d.inc_orders || 0) + (+d.inc_other || 0); }
  function byCat(d, kind) { var o = {}; d.entries.forEach(function (e) { if (e.kind === kind) { var k = e.cat || (kind === 'out' ? 'أخرى' : 'إيراد آخر'); o[k] = (o[k] || 0) + (+e.amount || 0); } }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (k) { return [k, o[k]]; }); }
  function pctSum(d) { return d.holders.reduce(function (s, h) { return s + (+h.pct || 0); }, 0); }
  function share(d, h) { return Math.round((+d.net || 0) * (+h.pct || 0)) / 100; }
  function items(d, all) { return (d.items || []).filter(function (i) { return all || i.active; }); }
  function itemById(d, id) { return (d.items || []).filter(function (i) { return i.id === id; })[0]; }
  function fx(d, c) { return c === 'USD' ? (+d.usd || 3.75) : 1; }
  function feeSar(d, f) { var it = itemById(d, f.item); return (+f.amount || 0) * fx(d, it && it.cur); }
  function rowFees(d, r) { return (r.fees || []).reduce(function (s, f) { return s + feeSar(d, f); }, 0); }
  function natList(d) { var L = (d.nats || []).map(function (n) { return n.nat; }); items(d, 1).forEach(function (i) { Object.keys(i.amounts || {}).forEach(function (k) { if (k !== '*' && L.indexOf(k) < 0) L.push(k); }); }); return L; }
  function musRows(d) {
    var q = S.q.trim().toLowerCase();
    return (d.musaned || []).filter(function (r) { return !q || [r.ref, r.cust, r.phone, r.worker, r.nat].join(' ').toLowerCase().indexOf(q) >= 0; });
  }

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
    var mus = musRows(d), mt = 0, ft = 0; (d.musaned || []).forEach(function (r) { mt += +r.price || 0; ft += rowFees(d, r); });
    var musBox = '<section class="acx-p"><h2>مساند والرسوم في ' + mName(d.month).split(' ')[0] + '</h2><p class="s">' + (d.musaned || []).length + ' عميل تم سداده · بدون الضريبة والتأمين</p>' +
      '<div class="acx-tw"><table class="acx-t"><tbody><tr><td>مبالغ مساند</td><td class="n b">' + num(mt) + '</td></tr><tr><td>رسوم البنود (التفويض والفحص وغيرها)</td><td class="n r">' + num(ft) + '</td></tr>' +
      '<tr class="tot"><td>الصافي بعد الرسوم</td><td class="n">' + num(mt - ft) + '</td></tr></tbody></table></div><button type="button" class="acx-btn sm" data-atab="mus" style="margin-top:10px">عرض التفاصيل</button></section>';
    void mus;
    return kpis(d) + '<div class="acx-grid"><section class="acx-p"><h2>تفصيل ' + mName(d.month) + '</h2><p class="s">من أين جاء الدخل وأين صُرف · بالريال</p>' +
      '<div class="acx-tw"><table class="acx-t"><thead><tr><th>البند</th><th>النوع</th><th>المبلغ</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      ((+d.collected || 0) ? '<p class="note">حُصِّل من العملاء هذا الشهر ' + sar(d.collected) + ' · لا يُحسب إيرادًا مرة ثانية لأن سعر الطلب محسوب</p>' : '') + '</section>' +
      (d.mgr ? holdersShare(d) : musBox) + '</div>' + (d.mgr ? musBox : '') + bars;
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
  function cats(d, k) { var L = CAT[k].slice(); if (k === 'out') items(d).forEach(function (i) { if (L.indexOf(i.name) < 0) L.splice(L.length - 1, 0, i.name); }); return L; }

  function tBook(d) {
    var open = curM() === d.month;
    var form = '<form class="acx-add" id="acxadd"><div class="acx-seg" role="radiogroup" aria-label="نوع السند">' +
      '<label><input type="radio" name="k" value="in"> سند قبض</label><label><input type="radio" name="k" value="out" checked> سند صرف</label></div>' +
      '<label>التاريخ<input type="date" name="at" value="' + (open ? today() : d.month + '-01') + '" min="' + START + '-01" max="' + today() + '" required></label>' +
      '<label>المبلغ<input name="amount" inputmode="decimal" autocomplete="off" required placeholder="0"></label>' +
      '<label>العملة<select name="cur"><option value="SAR">ريال سعودي</option><option value="USD">دولار</option></select></label>' +
      '<label>التصنيف<select name="cat">' + cats(d, 'out').map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="acx-q">البيان<input name="note" maxlength="200" placeholder="مثال: حوالة وكيل أثيوبيا"></label>' +
      '<button type="submit" class="acx-btn pr">حفظ السند</button></form>' +
      '<p class="note">الدولار يُحسب بالريال على سعر <b>' + num(d.usd) + '</b> ر.س · يُعدَّل من «البنود والإعدادات»</p>';
    var rows = d.orders.map(function (o) { return { auto: 1, at: o.at, kind: 'in', note: 'طلب #' + o.ref + ' · ' + (o.cust || '') + (o.worker ? ' · ' + o.worker : ''), cat: 'استقدام', amount: o.total, cur: 'SAR', by: 'تلقائي' }; })
      .concat(d.entries.map(function (e) { return { id: e.id, at: e.at, kind: e.kind, note: e.kind === 'coll' ? 'تحصيل طلب #' + e.ref + ' · ' + (e.cust || '') + (e.note ? ' · ' + e.note : '') : e.note, cat: e.kind === 'coll' ? 'تحصيل من عميل' : e.cat, amount: e.amount, cur: e.cur || 'SAR', orig: e.orig, by: e.by }; }))
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var tb = rows.map(function (r) {
      var v = r.kind === 'out' ? -r.amount : +r.amount;
      var shown = (r.kind === 'coll' ? num(r.amount) : sgn(v)) + (r.cur === 'USD' ? '<small class="acx-usd">' + num(r.orig) + ' $</small>' : '');
      return '<tr' + (r.kind === 'coll' ? ' class="muted"' : '') + '><td class="n" data-l="التاريخ">' + day(r.at) + '</td><td data-l="النوع">' + tag(r.kind) + '</td><td data-l="البيان">' + esc(r.note || '-') + '</td><td data-l="التصنيف">' + esc(r.cat || '') + '</td>' +
        '<td class="n ' + (r.kind === 'out' ? 'r' : r.kind === 'coll' ? '' : 'g') + '" data-l="المبلغ (ر.س)">' + shown + '</td><td data-l="بواسطة">' + esc(r.by || '') + '</td>' +
        '<td class="x">' + (r.id ? '<button type="button" class="acx-del" data-adel="' + r.id + '" aria-label="حذف السند">حذف</button>' : '') + '</td></tr>';
    }).join('');
    return '<section class="acx-p"><h2>سند جديد</h2><p class="s">إيرادات الطلبات الجديدة تدخل تلقائيًا · سجّل هنا المصروفات وأي دخل آخر · بنودك تظهر في التصنيف</p>' + form + '</section>' +
      '<section class="acx-p"><h2>حركات ' + mName(d.month) + '</h2><p class="s">' + rows.length + ' حركة · المبالغ بالريال، والدولار يظهر تحتها · التحصيل من العملاء يظهر للمتابعة ولا يدخل في الربح</p>' +
      (rows.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>التاريخ</th><th>النوع</th><th>البيان</th><th>التصنيف</th><th>المبلغ (ر.س)</th><th>بواسطة</th><th></th></tr></thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">لا توجد حركات في هذا الشهر</div>') + '</section>';
  }

  /* مساند والرسوم: كل عميل تم سداده في الشهر */
  function tMus(d) {
    var IT = items(d), all = d.musaned || [], R = musRows(d), byNat = {}, totP = 0, totF = 0, itT = {};
    all.forEach(function (r) {
      var k = r.nat || 'غير محدد'; byNat[k] = byNat[k] || { n: 0, p: 0, f: 0 }; byNat[k].n++; byNat[k].p += +r.price || 0;
      var f = rowFees(d, r); byNat[k].f += f; totP += +r.price || 0; totF += f;
      (r.fees || []).forEach(function (x) { itT[x.item] = (itT[x.item] || 0) + (+x.amount || 0); });
    });
    var k = '<div class="acx-k">' +
      '<div class="acx-kc"><span>عملاء تم سدادهم</span><strong class="b">' + all.length + '</strong><small>في ' + mName(d.month) + '</small></div>' +
      '<div class="acx-kc"><span>مبالغ مساند</span><strong>' + num(totP) + '</strong><small>بدون الضريبة وبدون التأمين</small></div>' +
      '<div class="acx-kc"><span>رسوم البنود</span><strong class="r">' + num(totF) + '</strong><small>بالريال · الدولار على ' + num(d.usd) + '</small></div>' +
      '<div class="acx-kc"><span>الصافي بعد الرسوم</span><strong class="g">' + num(totP - totF) + '</strong><small>مساند ناقص الرسوم</small></div></div>';
    var nats = Object.keys(byNat).sort(function (a, b) { return byNat[b].n - byNat[a].n; });
    var natT = '<section class="acx-p"><h2>حسب الجنسية</h2><p class="s">سعر الجنسية من «أسعار الاستقدام» بدون ضريبة: ' + (d.nats || []).map(function (n) { return esc(n.nat) + ' ' + num(n.price); }).join(' · ') + '</p>' +
      (nats.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>الجنسية</th><th>العدد</th><th>مبالغ مساند</th><th>الرسوم</th><th>الصافي</th></tr></thead><tbody>' +
        nats.map(function (n) { var x = byNat[n]; return '<tr><td>' + esc(n) + '</td><td class="n">' + x.n + '</td><td class="n">' + num(x.p) + '</td><td class="n r">' + num(x.f) + '</td><td class="n g">' + num(x.p - x.f) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td>الإجمالي</td><td class="n">' + all.length + '</td><td class="n">' + num(totP) + '</td><td class="n r">' + num(totF) + '</td><td class="n g">' + num(totP - totF) + '</td></tr></tbody></table></div>' : '<div class="acx-empty">لا يوجد عملاء تم سدادهم في هذا الشهر</div>') + '</section>';
    var itS = IT.length ? '<section class="acx-p"><h2>مجموع كل بند</h2><div class="acx-chips">' + IT.map(function (i) { return '<span class="acx-chip"><b>' + esc(i.name) + '</b> ' + money(itT[i.id] || 0, i.cur) + (i.cur === 'USD' ? ' <small>(' + sar((itT[i.id] || 0) * fx(d, 'USD')) + ')</small>' : '') + '</span>'; }).join('') + '</div></section>' : '';
    var head = '<tr><th>الطلب</th><th>العميل</th><th>الجنسية</th><th>العاملة</th><th>التاريخ</th><th>مبلغ مساند</th>' + IT.map(function (i) { return '<th>' + esc(i.name) + (i.cur === 'USD' ? ' ($)' : '') + '</th>'; }).join('') + '<th>الصافي</th><th></th></tr>';
    var tb = R.map(function (r) {
      var on = S.fed === r.id, f = rowFees(d, r), fm = {};
      (r.fees || []).forEach(function (x) { fm[x.item] = x; });
      var tr = '<tr' + (on ? ' class="acx-on"' : '') + '><td class="n" data-l="الطلب">#' + esc(r.ref) + (r.legacy ? ' <small class="acx-old">منقول</small>' : '') + '</td><td data-l="العميل">' + esc(r.cust) + '<small class="acx-sub">' + esc(r.phone || '') + '</small></td><td data-l="الجنسية">' + esc(r.nat || '') + '</td><td data-l="العاملة">' + esc(r.worker || '') + '</td>' +
        '<td class="n" data-l="التاريخ">' + day(r.at) + '</td><td class="n b" data-l="مبلغ مساند">' + num(r.price) + '</td>' +
        IT.map(function (i) { var x = fm[i.id] || { amount: 0 }; return '<td class="n' + (x.custom ? ' acx-cus' : '') + '" data-l="' + esc(i.name) + '"' + (x.custom ? ' title="مبلغ معدَّل لهذه العاملة"' : '') + '>' + num(x.amount) + '</td>'; }).join('') +
        '<td class="n g" data-l="الصافي">' + num((+r.price || 0) - f) + '</td><td class="x">' + (on ? '' : '<button type="button" class="acx-btn sm" data-afed="' + r.id + '">تعديل الرسوم</button>') + '</td></tr>';
      if (on) tr += '<tr class="acx-payrow"><td colspan="' + (8 + IT.length) + '"><form class="acx-add" id="acxfee" data-oid="' + r.id + '">' +
        IT.map(function (i) { var x = fm[i.id] || { amount: 0 }; return '<label>' + esc(i.name) + ' (' + (i.cur === 'USD' ? '$' : 'ر.س') + ')<input name="f_' + i.id + '" inputmode="decimal" value="' + (x.custom ? x.amount : '') + '" placeholder="' + num(x.custom ? 0 : x.amount) + ' ثابت" data-was="' + (x.custom ? x.amount : '') + '"></label>'; }).join('') +
        '<button type="submit" class="acx-btn pr">حفظ</button><button type="button" class="acx-btn" data-afed="">إلغاء</button><p class="note">اترك الخانة فارغة ليُحسب المبلغ الثابت للجنسية</p></form></td></tr>';
      return tr;
    }).join('');
    return k + '<div class="acx-grid">' + natT + (itS || '<section class="acx-p"><h2>البنود</h2><div class="acx-empty">لا توجد بنود بعد<br><button type="button" class="acx-btn" data-atab="items">إضافة بند</button></div></section>') + '</div>' +
      '<section class="acx-p"><div class="acx-ph"><div><h2>العملاء الذين تم سدادهم في مساند</h2><p class="s">' + R.length + ' من ' + all.length + ' · مبلغ مساند = سعر الجنسية بدون ضريبة وبدون تأمين · الرسوم من البنود ويمكن تعديلها لكل عاملة</p></div>' +
      '<label class="acx-sr" for="acxq">بحث</label><input id="acxq" class="acx-search" type="search" placeholder="بحث بالاسم أو الجوال أو رقم الطلب" value="' + esc(S.q) + '"></div>' +
      (R.length ? '<div class="acx-tw"><table class="acx-t"><thead>' + head + '</thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">' + (all.length ? 'لا توجد نتائج للبحث' : 'لا يوجد عملاء تم سدادهم في هذا الشهر') + '</div>') + '</section>';
  }

  /* البنود والإعدادات */
  function tItems(d) {
    var NL = natList(d), IT = items(d, 1), ed = S.ied;
    function f(i) {
      var a = (i && i.amounts) || {};
      return '<form class="acx-add" id="acxitem" data-iid="' + (i ? i.id : '') + '"><label class="acx-q">اسم البند<input name="name" maxlength="60" value="' + esc(i ? i.name : '') + '" required placeholder="مثال: التفويض"></label>' +
        '<label>العملة<select name="cur"><option value="SAR"' + (i && i.cur === 'USD' ? '' : ' selected') + '>ريال سعودي</option><option value="USD"' + (i && i.cur === 'USD' ? ' selected' : '') + '>دولار</option></select></label>' +
        NL.map(function (n) { return '<label>' + esc(n) + '<input name="a_' + esc(n) + '" data-nat="' + esc(n) + '" inputmode="decimal" value="' + (a[n] != null ? a[n] : '') + '" placeholder="0"></label>'; }).join('') +
        '<label>باقي الجنسيات<input name="a_*" data-nat="*" inputmode="decimal" value="' + (a['*'] != null ? a['*'] : '') + '" placeholder="0"></label>' +
        (i ? '<label class="acx-chk"><input type="checkbox" name="active"' + (i.active ? ' checked' : '') + '> مفعّل</label>' : '') +
        '<button type="submit" class="acx-btn pr">' + (i ? 'حفظ التعديل' : 'إضافة البند') + '</button>' + (i ? '<button type="button" class="acx-btn" data-aied="">إلغاء</button>' : '') + '</form>';
    }
    var cards = IT.map(function (i) {
      if (ed === i.id) return '<div class="acx-card on">' + f(i) + '</div>';
      var a = i.amounts || {};
      return '<div class="acx-card' + (i.active ? '' : ' off') + '"><div class="acx-ch"><span class="acx-ic" aria-hidden="true">' + esc((i.name || '؟').trim().charAt(0)) + '</span><div><b>' + esc(i.name) + '</b><small>' + CUR[i.cur] + (i.active ? '' : ' · موقوف') + '</small></div></div>' +
        '<ul>' + NL.concat(['*']).filter(function (n) { return a[n] != null; }).map(function (n) { return '<li><span>' + (n === '*' ? 'باقي الجنسيات' : esc(n)) + '</span><b>' + money(a[n], i.cur) + '</b></li>'; }).join('') + '</ul>' +
        (Object.keys(a).length ? '' : '<p class="note">لم تُحدَّد مبالغ بعد</p>') +
        '<div class="acx-ca"><button type="button" class="acx-btn sm" data-aied="' + i.id + '">تعديل</button><button type="button" class="acx-del" data-aidel="' + i.id + '" aria-label="حذف البند ' + esc(i.name) + '">حذف</button></div></div>';
    }).join('');
    return '<section class="acx-p"><h2>البنود</h2><p class="s">مبلغ ثابت لكل جنسية يُحسب تلقائيًا مع كل عاملة في «مساند والرسوم» · يمكن تعديله لعاملة معيّنة · البنود تظهر أيضًا في تصنيف سند الصرف</p>' +
      (IT.length ? '<div class="acx-cards">' + cards + '</div>' : '<div class="acx-empty">لا توجد بنود بعد · أضف أول بند من النموذج</div>') + '</section>' +
      (ed ? '' : '<section class="acx-p"><h2>بند جديد</h2><p class="s">مثل: التفويض، رسوم الفحص الطبي، التذكرة، رسوم الوكيل</p>' + f(null) + '</section>') +
      '<section class="acx-p"><h2>سعر الدولار</h2><p class="s">يُستخدم لتحويل كل مبلغ بالدولار إلى الريال في المجاميع</p><form class="acx-add" id="acxusd"><label>1 دولار = (ر.س)<input name="usd" inputmode="decimal" value="' + num(d.usd) + '" required></label><button type="submit" class="acx-btn pr">حفظ السعر</button></form></section>';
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
    return '<section class="acx-p"><h2>المساهمون</h2><p class="s">للمدير فقط · مجموع النسب ' + num(p) + '% من 100% · النصيب محسوب من صافي ربح ' + mName(d.month) + ' (<bdi dir="ltr">' + num(d.net) + '</bdi> ر.س)</p>' +
      (H.length ? '<div class="acx-tw"><table class="acx-t"><thead><tr><th>المساهم</th><th>النسبة</th><th>رأس المال</th><th>نصيبه</th><th></th><th></th></tr></thead><tbody>' + tb + '</tbody></table></div>' : '<div class="acx-empty">لا يوجد مساهمون بعد · أضف أول مساهم من النموذج</div>') + '</section>' +
      (p < 100 ? '<section class="acx-p"><h2>مساهم جديد</h2><p class="s">المتبقي ' + num(100 - p) + '%</p>' + f(null) + '</section>' : '');
  }

  var TABS = [['sum', 'الملخص', tSum], ['mus', 'مساند والرسوم', tMus], ['book', 'القبض والصرف', tBook], ['dues', 'مستحقات العملاء', tDues], ['items', 'البنود والإعدادات', tItems], ['hold', 'المساهمون', tHold]];
  function tabs(d) { return TABS.filter(function (t) { return t[0] !== 'hold' || d.mgr; }); }
  function body() {
    if (S.err) return '<section class="acx-p acx-msg"><p>' + esc(S.err) + '</p></section>';
    if (!S.d) return '<section class="acx-p acx-msg"><p>جارٍ تجهيز الحسابات…</p></section>';
    var TT = tabs(S.d), T = TT.filter(function (t) { return t[0] === S.tab; })[0] || TT[0];
    return '<div class="acx-tabs" role="tablist" aria-label="أقسام الحسابات">' + TT.map(function (t) { return '<button type="button" role="tab" class="acx-tab' + (t[0] === T[0] ? ' on' : '') + '" aria-selected="' + (t[0] === T[0]) + '" data-atab="' + t[0] + '">' + t[1] + (t[0] === 'dues' && S.d.dues.length ? ' <b>' + S.d.dues.length + '</b>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="acx-info">الحسابات تبدأ من <b>1 ديسمبر 2026</b> · سعر كل طلب جديد يدخل الإيرادات تلقائيًا · المبالغ بالريال والدولار على <b>' + num(S.d.usd) + '</b></div>' +
      T[2](S.d);
  }

  function paint(force) {
    if (route() !== 'Accounts' || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    if (m.querySelector('.acx') && !force) return;
    var ae = document.activeElement, keep = ae && ae.dataset && (ae.dataset.atab || ae.dataset.apay || ae.dataset.ahed || ae.dataset.afed || ae.dataset.aied), qf = ae && ae.id === 'acxq', qs = qf ? ae.selectionStart : 0;
    m.innerHTML = '<div class="acx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>الحسابات</h1><p>الإيرادات والمصروفات ومبالغ مساند والرسوم وصافي الربح</p></div><div class="xha acx-per">' +
      '<label class="acx-sr" for="acxm">الشهر</label><select id="acxm">' + months().map(function (x) { return '<option value="' + x + '"' + (x === S.m ? ' selected' : '') + '>' + mName(x) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="xbt ghost" data-aexp="xls">Excel</button><button type="button" class="xbt" data-aexp="print">طباعة</button></div></header>' +
      body() + '</div>';
    var nb = m.querySelector('.acx');
    if (keep) { var b = nb.querySelector('[data-atab="' + keep + '"],[data-apay="' + keep + '"],[data-ahed="' + keep + '"],[data-afed="' + keep + '"],[data-aied="' + keep + '"]'); if (b) b.focus(); }
    if (qf) { var q = nb.querySelector('#acxq'); if (q) { q.focus(); try { q.setSelectionRange(qs, qs); } catch (e) { } } }
    var pf = nb.querySelector('#acxpay input[name=amount], #acxhold[data-hid]:not([data-hid=""]) input[name=name], #acxfee input, #acxitem[data-iid]:not([data-iid=""]) input[name=name]'); if (pf && (S.pay || S.hed || S.fed || S.ied)) pf.focus();
    nb.querySelector('#acxm').onchange = function (e) { S.m = e.target.value; S.d = null; S.pay = null; S.hed = null; S.fed = null; S.ied = null; paint(true); load(); };
    nb.addEventListener('click', onClick);
    nb.addEventListener('change', function (e) {
      if (e.target.name === 'k') { var sel = nb.querySelector('#acxadd select[name=cat]'); if (sel) sel.innerHTML = cats(S.d, e.target.value).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join(''); }
    });
    nb.addEventListener('input', function (e) { if (e.target.id === 'acxq') { S.q = e.target.value; paint(true); } });
    nb.addEventListener('submit', onSubmit);
  }
  function onClick(e) {
    var t = e.target.closest('[data-atab]'); if (t) { S.tab = t.dataset.atab; S.pay = null; S.hed = null; S.fed = null; S.ied = null; paint(true); return; }
    t = e.target.closest('[data-apay]'); if (t) { S.pay = t.dataset.apay || null; paint(true); return; }
    t = e.target.closest('[data-ahed]'); if (t) { S.hed = t.dataset.ahed || null; paint(true); return; }
    t = e.target.closest('[data-afed]'); if (t) { S.fed = t.dataset.afed || null; paint(true); return; }
    t = e.target.closest('[data-aied]'); if (t) { S.ied = t.dataset.aied || null; paint(true); return; }
    t = e.target.closest('[data-adel]'); if (t) { if (confirm('حذف هذا السند؟ إذا كان تحصيلًا يرجع المبلغ إلى مستحقات العميل.')) call('staff_acc_del', { p_id: t.dataset.adel }, 'تم حذف السند'); return; }
    t = e.target.closest('[data-aidel]'); if (t) { if (confirm('حذف هذا البند؟ تختفي رسومه من كل العاملات، ولا تتأثر السندات المسجّلة.')) call('staff_acc_item_del', { p_id: t.dataset.aidel }, 'تم حذف البند'); return; }
    t = e.target.closest('[data-ahdel]'); if (t) { if (confirm('حذف هذا المساهم من القائمة؟')) call('staff_acc_holder_del', { p_id: t.dataset.ahdel }, 'تم حذف المساهم'); return; }
    t = e.target.closest('[data-aexp]'); if (t) exp(t.dataset.aexp);
  }
  function onSubmit(e) {
    e.preventDefault();
    var f = e.target, g = function (n) { var el = f.querySelector('[name="' + n + '"]' + (n === 'k' ? ':checked' : '')); return el ? el.value : ''; };
    if (f.id === 'acxadd') {
      var a = amt(g('amount')); if (!(a > 0)) return toast('اكتب المبلغ بالأرقام');
      call('staff_acc_add', { p_kind: g('k'), p_at: g('at'), p_amount: a, p_cat: g('cat'), p_note: g('note').trim(), p_order: null, p_cur: g('cur') || 'SAR' }, g('k') === 'in' ? 'تم حفظ سند القبض' : 'تم حفظ سند الصرف');
    } else if (f.id === 'acxpay') {
      var p = amt(g('amount')); if (!(p > 0)) return toast('اكتب المبلغ المستلم بالأرقام');
      call('staff_acc_add', { p_kind: 'coll', p_at: g('at'), p_amount: p, p_cat: 'تحصيل من عميل', p_note: g('note').trim(), p_order: f.dataset.oid, p_cur: 'SAR' }, 'تم تسجيل الدفعة');
    } else if (f.id === 'acxhold') {
      var pc = amt(g('pct')), cp = g('capital').trim() ? amt(g('capital')) : 0;
      if (!(pc > 0 && pc <= 100)) return toast('النسبة رقم بين 0 و 100');
      if (!(cp >= 0)) return toast('رأس المال بالأرقام');
      call('staff_acc_holder', { p_id: f.dataset.hid || null, p_name: g('name').trim(), p_pct: pc, p_capital: cp }, f.dataset.hid ? 'تم حفظ التعديل' : 'تمت إضافة المساهم');
    } else if (f.id === 'acxitem') {
      var nm = g('name').trim(); if (!nm) return toast('اكتب اسم البند');
      var am = {}, bad = false;
      Array.prototype.forEach.call(f.querySelectorAll('input[data-nat]'), function (el) { var v = el.value.trim(); if (!v) return; var n = amt(v); if (!(n >= 0)) bad = true; else am[el.dataset.nat] = String(n); });
      if (bad) return toast('المبالغ أرقام فقط');
      var act = f.querySelector('[name=active]');
      call('staff_acc_item', { p_id: f.dataset.iid || null, p_name: nm, p_cur: g('cur'), p_amounts: am, p_active: act ? act.checked : true }, f.dataset.iid ? 'تم حفظ البند' : 'تمت إضافة البند');
    } else if (f.id === 'acxfee') {
      var oid = f.dataset.oid, L = [], err = false;
      Array.prototype.forEach.call(f.querySelectorAll('input[name^="f_"]'), function (el) {
        var v = el.value.trim(), was = el.dataset.was || '';
        if (v === was) return;
        if (!v) { L.push(['staff_acc_fee', { p_order: oid, p_item: el.name.slice(2), p_amount: null }]); return; }
        var n = amt(v); if (!(n >= 0)) { err = true; return; }
        if (String(n) !== was) L.push(['staff_acc_fee', { p_order: oid, p_item: el.name.slice(2), p_amount: n }]);
      });
      if (err) return toast('المبالغ أرقام فقط');
      calls(L, 'تم حفظ رسوم العاملة');
    } else if (f.id === 'acxusd') {
      var u = amt(g('usd')); if (!(u > 0)) return toast('اكتب سعر الدولار بالأرقام');
      call('staff_acc_usd', { p_rate: u }, 'تم حفظ سعر الدولار');
    }
  }

  /* ---------- التصدير: Excel لحركات الشهر ومساند · طباعة تقرير الشهر ---------- */
  function exp(kind) {
    var d = S.d; if (!d) return;
    var mn = mName(d.month), IT = items(d);
    var head = ['التاريخ', 'النوع', 'البيان', 'التصنيف', 'المبلغ (ر.س)', 'العملة', 'بواسطة'];
    var rows = d.orders.map(function (o) { return [day(o.at), 'إيراد', 'طلب #' + o.ref + ' · ' + (o.cust || ''), 'استقدام', num(o.total), 'ريال', 'تلقائي']; })
      .concat(d.entries.map(function (x) { return [day(x.at), KIND[x.kind], x.kind === 'coll' ? 'تحصيل طلب #' + x.ref + ' · ' + (x.cust || '') : x.note, x.kind === 'coll' ? 'تحصيل من عميل' : x.cat, (x.kind === 'out' ? '-' : '') + num(x.amount), x.cur === 'USD' ? num(x.orig) + ' دولار' : 'ريال', x.by]; }))
      .sort(function (a, b) { return b[0].localeCompare(a[0]); });
    var mh = ['الطلب', 'العميل', 'الجوال', 'الجنسية', 'العاملة', 'التاريخ', 'مبلغ مساند'].concat(IT.map(function (i) { return i.name + (i.cur === 'USD' ? ' ($)' : ''); })).concat(['الصافي']);
    var mr = (d.musaned || []).map(function (r) { var fm = {}; (r.fees || []).forEach(function (x) { fm[x.item] = x.amount; }); return ['#' + r.ref, r.cust, r.phone, r.nat, r.worker, day(r.at), num(r.price)].concat(IT.map(function (i) { return num(fm[i.id] || 0); })).concat([num((+r.price || 0) - rowFees(d, r))]); });
    function tbl(h, r) { return '<table><thead><tr>' + h.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x) { return '<tr>' + x.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
    var mt = 0, ft = 0; (d.musaned || []).forEach(function (r) { mt += +r.price || 0; ft += rowFees(d, r); });
    var sum = [['إيرادات الطلبات الجديدة', num(d.inc_orders)], ['إيرادات أخرى', num(d.inc_other)], ['المصروفات', num(d.expense)], ['صافي الربح', num(d.net)], ['مستحق على العملاء', num(d.due)],
      ['مبالغ مساند (' + (d.musaned || []).length + ' عميل)', num(mt)], ['رسوم البنود', num(ft)], ['سعر الدولار', num(d.usd)]];
    var hold = d.mgr && d.holders.length ? tbl(['المساهم', 'النسبة', 'رأس المال', 'نصيبه'], d.holders.map(function (h) { return [h.name, num(h.pct) + '%', num(h.capital), num(share(d, h))]; })) : '';
    if (kind === 'xls') {
      var html = '<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO) + ' · الحسابات · ' + esc(mn) + '</h3>' + tbl(['البند', 'المبلغ'], sum) + '<br>' + tbl(head, rows) +
        '<br><h3>مساند والرسوم</h3>' + tbl(mh, mr) + (hold ? '<br>' + hold : '') + '</body></html>';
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
      'h1{font-size:17px;margin:0 0 8px}h2{font-size:14px;margin:14px 0 6px}table{width:100%;border-collapse:collapse;font-size:11px}' +
      'th{background:#0E2747;color:#fff;padding:5px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:4px 5px;border-bottom:1px solid #D6DEE8}' +
      'thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>' +
      '<div class="hd"><b>' + (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><span>تاريخ الطباعة ' + esc(day(today())) + '</span></div><h1>الحسابات · ' + esc(mn) + '</h1>' +
      '<h2>الملخص</h2>' + tbl(['البند', 'المبلغ (ر.س)'], sum) +
      (hold ? '<h2>نصيب المساهمين</h2>' + hold : '') +
      '<h2>مساند والرسوم</h2>' + (mr.length ? tbl(mh, mr) : '<p>لا يوجد عملاء تم سدادهم</p>') +
      '<h2>الحركات</h2>' + (rows.length ? tbl(head, rows) : '<p>لا توجد حركات</p>') + '</body></html>');
    doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّرت الطباعة'); } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  function tick() {
    if (route() !== 'Accounts' || !staffIn()) return;
    var ae = document.activeElement, typing = ae && ae.closest && ae.closest('.acx form, #acxq');
    if (!S.d || (Date.now() - S.at > TTL && !typing && !S.pay && !S.hed && !S.fed && !S.ied)) load();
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
    '.acx-ph{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}.acx-search{height:38px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit;font-size:14px;min-width:260px;margin-bottom:12px;color:#0B1F3A;background:#fff}' +
    '.acx-tw{overflow-x:auto}.acx-t{width:100%;border-collapse:collapse;font-size:14px}.acx-t th{background:#0E2747;color:#fff;text-align:start;padding:9px;font-weight:700;white-space:nowrap}' +
    '.acx-t td{padding:9px;border-bottom:1px solid #EEF2F7;color:#0B1F3A}.acx-t td.n{direction:ltr;text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.acx-t td.x{width:1%;white-space:nowrap}' +
    '.acx-t tr.tot td{font-weight:800;background:#F6F8FB}.acx-t tr.muted td{background:#FAFBFD;color:#4A5A70}.acx-t tbody tr:hover td{background:#F6F8FB}.acx-t tr.acx-payrow td,.acx-t tr.acx-on td{background:#F3F7FD}' +
    '.acx-t td.acx-cus{color:#7A4B00;font-weight:800;text-decoration:underline dotted}.acx-sub{display:block;font-size:12px;color:#6B7A90;direction:ltr;text-align:end}.acx-usd{display:block;font-size:12px;color:#6B7A90}' +
    '.acx-old{display:inline-block;padding:0 6px;border-radius:99px;background:#EEF2F7;color:#33445C;font-size:11px;direction:rtl}' +
    '.acx-tag{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;white-space:nowrap}.acx-tag.in{background:#E7F6EE;color:#16794A}.acx-tag.out{background:#FDECEA;color:#B42318}.acx-tag.coll{background:#EEF2F7;color:#33445C}' +
    '.note{margin:10px 0 0;font-size:13px;color:#4A5A70;flex-basis:100%}.note.warn{color:#7A4B00}' +
    '.acx-lg{display:flex;gap:14px;font-size:12px;color:#4A5A70;margin-bottom:10px}.acx-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:middle}' +
    '.acx-bars{display:flex;flex-direction:column;gap:9px}.acx-br{display:grid;grid-template-columns:70px 1fr 100px;gap:10px;align-items:center;font-size:13px}.acx-br b{direction:ltr;text-align:end}' +
    '.acx-tr{display:flex;flex-direction:column;gap:3px}.acx-tr i,.acx-lg i{background:#1D5FA8}.acx-tr i{display:block;height:9px;border-radius:99px}.acx-tr i.out,.acx-lg i.out{background:#E48A7B}' +
    '.acx-add{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.acx-add label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:#4A5A70}' +
    '.acx-add input:not([type=radio]):not([type=checkbox]),.acx-add select{height:38px;border:1px solid #C9D3E0;border-radius:9px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:#0B1F3A;min-width:110px;box-sizing:border-box}' +
    '.acx-add label.acx-chk{flex-direction:row;align-items:center;gap:6px;height:38px}' +
    '.acx-q{flex:1;min-width:200px}.acx-q input{width:100%}' +
    '.acx-seg{display:flex;gap:4px;padding:3px;border-radius:10px;background:#EEF2F7;align-self:flex-end}.acx-seg label{flex-direction:row!important;align-items:center;gap:6px!important;padding:7px 12px;border-radius:8px;cursor:pointer;color:#0B1F3A!important}' +
    '.acx-seg label:has(input:checked){background:#fff;box-shadow:0 1px 2px rgba(14,39,71,.18)}' +
    '.acx-btn{height:38px;border:1px solid #C9D3E0;background:#fff;color:#0B1F3A;border-radius:10px;padding:0 16px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.acx-btn:hover{background:#F3F6FA}' +
    '.acx-btn.pr{background:#1D5FA8;border-color:#1D5FA8;color:#fff}.acx-btn.pr:hover{background:#174E8C}.acx-btn.sm{height:32px;padding:0 12px;font-size:13px}' +
    '.acx-del{border:0;background:transparent;color:#B42318;font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:4px 6px}' +
    '.acx-empty{padding:24px;text-align:center;color:#4A5A70;background:#F6F8FB;border-radius:12px;line-height:2.2}' +
    '.acx-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.acx-card{border:1px solid #DCE3EC;border-radius:14px;padding:14px;background:#FBFCFE}.acx-card.on{grid-column:1/-1;background:#F3F7FD}.acx-card.off{opacity:.65}' +
    '.acx-ch{display:flex;gap:10px;align-items:center;margin-bottom:8px}.acx-ch b{display:block;font-size:15px}.acx-ch small{color:#6B7A90;font-size:12px}' +
    '.acx-ic{width:38px;height:38px;border-radius:12px;background:#1D5FA8;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;flex:none}' +
    '.acx-card ul{list-style:none;margin:0;padding:0}.acx-card li{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #E3E8EF;font-size:14px}.acx-card li b{direction:ltr}' +
    '.acx-ca{display:flex;justify-content:space-between;align-items:center;margin-top:10px}' +
    '.acx-chips{display:flex;flex-wrap:wrap;gap:8px}.acx-chip{padding:8px 12px;border-radius:12px;background:#F3F7FD;border:1px solid #D3E2F5;font-size:14px}.acx-chip small{color:#6B7A90}' +
    '.acx-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;background:#0E2747;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700}' +
    '@media(max-width:900px){.acx-k{grid-template-columns:repeat(2,1fr)}.acx-grid{grid-template-columns:1fr}}' +
    '@media(max-width:640px){.acx-t thead{display:none}.acx-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:6px 0}.acx-t td{display:flex;justify-content:space-between;gap:10px;border:0;padding:5px 4px}.acx-t td[data-l]::before{content:attr(data-l);font-weight:700;color:#6B7A90}.acx-t td.n{direction:rtl}.acx-tabs{width:auto}.acx-search{min-width:0;width:100%}}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
