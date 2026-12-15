/* trial/safe.js · «الخزنة» (#/Safe) · طلب علي 14/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   أمانات العاملات خارج «الحسابات»: إضافة مبلغ (كاش أو تحويل) بسببه، وتسليم جزء يُخصم من رصيدها، وكشف لكل عاملة.
   «مقدم نقل» (15/12/2026): نوع مستقل بجدول وباقٍ مستقل عن رصيد العاملة.
   يُحمَّل قبل z17 و z18 (يعدّل القائمة والصلاحيات). الصلاحية: safe.
   الدوال: staff_safe · staff_safe_lookup · staff_safe_in · staff_safe_out · staff_safe_void · staff_safe_worker */
(function () {
  'use strict';
  if (window.XP_SAFE) return; window.XP_SAFE = 1;
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z18 = MP.z18 || []).push(['["⚙","الإدارة",[["Customers"', '["🔐","الخزنة",[["Safe","الخزنة",["safe"]]],"one"],["⚙","الإدارة",[["Customers"']);
  (MP.z17 = MP.z17 || []).push(['["payroll","الرواتب والحوافز (قسم الحسابات)"]', '["payroll","الرواتب والحوافز (قسم الحسابات)"],["safe","الخزنة: أمانات العاملات (يمنحها المدير فقط)"]']);

  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', WAY = { cash: 'كاش', bank: 'تحويل' };
  var S = { d: null, busy: false, asked: false, err: '', q: '', open: '', box: 'bal', edit: false, saving: false, f: { way: 'cash', box: 'bal' }, o: {}, a: { way: 'cash' }, e: {}, found: null, ops: {} };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on() { return /^#\/Safe(?![A-Za-z])/.test(location.hash || ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else alert(m); }
  function digits(t) { return String(t == null ? '' : t).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); }
  function norm(t) { return digits(t).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function pass(t) { return digits(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  /* المبلغ: أرقام عربية أو إنجليزية، وفاصلة الآلاف، وحتى هللتين. غير ذلك مرفوض */
  function amt(t) { var s = digits(t).trim().replace(/٫/g, '.').replace(/[٬\s]/g, ''); if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { n = r2(Number(n) || 0); return n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function uuid() { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (crypto.getRandomValues(new Uint8Array(1))[0] & 15).toString(16); }); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-safe' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function msg(e) { var m = (e && e.message) || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول · سجّل دخولك من جديد' : /[\u0600-\u06FF]/.test(m) ? m : 'تعذّر الحفظ · حدّث الصفحة وحاول مرة ثانية'; }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.asked = true;
    client().rpc('staff_safe').then(function (r) {
      S.busy = false;
      if (r.error) S.err = /[\u0600-\u06FF]/.test(r.error.message || '') || /JWT|jwt|expired/.test(r.error.message || '') ? msg(r.error) : 'تعذّر جلب بيانات الخزنة · حدّث الصفحة وحاول مرة ثانية';
      else { S.err = ''; S.d = r.data; }
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }
  /* رقم العملية ثابت حتى تنجح، فلا يُسجَّل المبلغ مرتين إذا انقطع الاتصال وأُعيد الضغط */
  function op(k, sig) { var o = S.ops[k]; if (!o || o.sig !== sig) o = S.ops[k] = { sig: sig, id: uuid() }; return o.id; }
  function call(fn, args, ok, done) {
    if (S.saving) return; S.saving = true; busy(true);
    client().rpc(fn, args).then(function (r) {
      S.saving = false; busy(false);
      if (r.error) return toast(msg(r.error));
      toast(ok); if (done) done(r.data); load();
    }, function () { S.saving = false; busy(false); toast('تعذّر الاتصال · تأكد من الإنترنت ثم اضغط مرة ثانية'); });
  }
  function busy(b) { document.querySelectorAll('.sfx [data-save]').forEach(function (x) { x.disabled = b; }); }

  /* كل عاملة لها صفان مستقلان: رصيدها (bal) ومقدم النقل (adv) */
  function row(w, box) { return w && Object.assign({}, w, { box: box, cash: box === 'adv' ? w.adv_cash : w.cash, bank: box === 'adv' ? w.adv_bank : w.bank }); }
  function moves(w) { return S.d.moves.filter(function (m) { return m.w === w.id && (m.box || 'bal') === w.box; }); }
  function rows(box) {
    return S.d.workers.map(function (w) { return row(w, box); }).filter(function (w) { return moves(w).length || (box === 'bal' && !moves(row(w, 'adv')).length); });
  }
  function adv(w) { return w.box === 'adv'; }
  function rest(w) { return adv(w) ? 'باقي مقدم النقل' : 'الباقي لها'; }
  function stat(w) { var i = 0, o = 0; moves(w).forEach(function (m) { if (!m.void) { if (m.kind === 'in') i += Number(m.amount); else o += Number(m.amount); } }); return { i: r2(i), o: r2(o), b: r2(Number(w.cash) + Number(w.bank)) }; }
  function worker(id) { return row(S.d.workers.filter(function (w) { return w.id === id; })[0], S.box); }
  function shown(box) {
    var q = norm(S.q).split(' ');
    return rows(box).filter(function (w) { var t = norm([w.name, w.passport, w.sponsor].join(' ')); return q.every(function (x) { return t.indexOf(x) >= 0; }); })
      .sort(function (a, b) { return (stat(b).b > 0) - (stat(a).b > 0); });
  }
  function left(w) { var a = []; if (Number(w.cash)) a.push(fmt(w.cash) + ' كاش'); if (Number(w.bank)) a.push(fmt(w.bank) + ' تحويل'); return a; }
  function fld(g, k, l, v, x) { return '<label class="sfx-f"><span>' + l + '</span><input data-f="' + g + '.' + k + '" value="' + esc(v || '') + '" autocomplete="off" ' + (x || '') + '></label>'; }
  function sel(g, v, l, opts) { return '<label class="sfx-f"><span>' + l + '</span><select data-f="' + g + '.way">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }

  function body() {
    if (S.err) return '<section class="sfx-p sfx-msg">' + esc(S.err) + '</section>';
    if (!S.d) return '<section class="sfx-p sfx-msg">جارٍ فتح الخزنة…</section>';
    var c = 0, b = 0, av = 0; S.d.workers.forEach(function (w) { var x = Number(w.adv_cash || 0), y = Number(w.adv_bank || 0); c += Number(w.cash) + x; b += Number(w.bank) + y; av += x + y; });
    function k(l, v, u, cl) { return '<div class="sfx-kc"><span>' + l + '</span><strong class="' + (cl || '') + '">' + v + (u ? ' <small>ر.س</small>' : '') + '</strong></div>'; }
    var lock = S.found && S.found.src === 'safe', ro = lock ? 'readonly' : '';
    var h = '<div class="sfx-k">' + k('إجمالي الخزنة الآن', fmt(c + b), 1) + k('كاش', fmt(c), 1, 'g') + k('تحويل', fmt(b), 1, 'b') + k('رصيد العاملات', fmt(c + b - av), 1) + k('مقدم نقل', fmt(av), 1, 'a') + '</div>';
    h += '<section class="sfx-p"><h2>إضافة مبلغ لعاملة</h2><p class="s" id="sfxhint" role="status">' + hint() + '</p><form data-form="in" class="sfx-g">' +
      '<label class="sfx-f' + (S.f.box === 'adv' ? ' adv' : '') + '"><span>نوع المبلغ</span><select data-f="f.box"><option value="bal">رصيد العاملة</option><option value="adv"' + (S.f.box === 'adv' ? ' selected' : '') + '>مقدم نقل</option></select></label>' +
      fld('f', 'passport', 'رقم الجواز', S.f.passport, 'dir="ltr" maxlength="20"') + fld('f', 'name', 'اسم العاملة', S.f.name, ro + ' maxlength="120"') + fld('f', 'sponsor', 'اسم الكفيل', S.f.sponsor, ro + ' maxlength="120"') +
      fld('f', 'amount', 'المبلغ (ر.س)', S.f.amount, 'inputmode="decimal"') + sel('f', S.f.way, 'طريقة الدفع', [['cash', 'كاش'], ['bank', 'تحويل']]) +
      fld('f', 'note', 'السبب (اختياري)', S.f.note, 'maxlength="300"') + '<button class="sfx-b" data-save>حفظ في الخزنة</button></form></section>';
    if (S.open && worker(S.open)) h += sheet(worker(S.open));
    return h + list('bal') + list('adv');
  }
  function list(box) {
    var A = box === 'adv', L = shown(box), n = rows(box).length;
    return '<section class="sfx-p' + (A ? ' sfx-adv' : '') + '"><div class="sfx-h"><div><h2>' + (A ? 'مقدم نقل' : 'رصيد كل عاملة') + '</h2><p class="s">' + L.length + ' من ' + n + (A ? ' · مستقل عن رصيد العاملات' : '') + '</p></div>' + (A ? '' : '<input id="sfxq" type="search" aria-label="بحث" placeholder="بحث باسم العاملة أو الجواز أو الكفيل" value="' + esc(S.q) + '">') + '</div>' +
      (L.length ? '<div class="sfx-tw"><table class="sfx-t"><thead><tr><th>العاملة</th><th>الكفيل</th><th>' + (A ? 'المقدم المدفوع' : 'دخل لها') + '</th><th>' + (A ? 'المُسلَّم' : 'استلمت') + '</th><th>' + (A ? 'الباقي' : 'الباقي لها') + '</th><th><span class="sfx-sr">فتح</span></th></tr></thead><tbody>' + L.map(function (w) {
        var t = stat(w), x = left(w);
        return '<tr' + (w.id === S.open && box === S.box ? ' class="on"' : '') + '><td data-l="العاملة"><span>' + esc(w.name) + '<small dir="ltr">' + esc(w.passport) + '</small></span></td><td data-l="الكفيل">' + esc(w.sponsor) + '</td><td class="n" data-l="' + (A ? 'المقدم المدفوع' : 'دخل لها') + '">' + fmt(t.i) + '</td><td class="n" data-l="' + (A ? 'المُسلَّم' : 'استلمت') + '">' + fmt(t.o) + '</td><td data-l="' + (A ? 'الباقي' : 'الباقي لها') + '"><span>' +
          (x.length ? '<b>' + fmt(t.b) + '</b><small>' + x.join(' · ') + '</small>' : '<span class="sfx-c">' + (t.i ? (A ? 'سُلِّم كامل المقدم' : 'استلمت كامل حقها') : (A ? 'لا باقي' : 'لا رصيد لها')) + '</span>') + '</span></td><td><button type="button" class="sfx-b l" data-open="' + esc(w.id) + '" data-box="' + box + '">' + (t.b > 0 ? 'تسليم مبلغ' : 'الكشف') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="sfx-e">' + (n ? 'لا توجد نتائج للبحث' : A ? 'لا يوجد مقدم نقل · اختر «مقدم نقل» من «نوع المبلغ» عند الإضافة' : 'لا يوجد رصيد · أضف أول مبلغ من الخانات أعلاه') + '</div>') + '</section>';
  }
  function hint() {
    if (!S.found) return 'اكتب رقم الجواز أولًا، وإذا كانت العاملة مسجّلة في البرنامج يظهر اسمها واسم كفيلها تلقائيًا';
    return S.found.src === 'safe' ? 'هذه العاملة مسجّلة في الخزنة، والمبلغ يُضاف إلى ' + (S.f.box === 'adv' ? 'مقدم النقل' : 'رصيدها') : S.found.src === 'shelter' ? 'وُجدت بياناتها في الإيواء · تأكد من اسم الكفيل' : 'وُجدت بياناتها في طلبات الاستقدام · تأكد من اسم الكفيل';
  }
  function sheet(w) {
    var t = stat(w), run = 0, ways = [];
    if (Number(w.cash) > 0) ways.push(['cash', 'كاش (' + fmt(w.cash) + ')']); if (Number(w.bank) > 0) ways.push(['bank', 'تحويل (' + fmt(w.bank) + ')']);
    if (ways.length && !ways.some(function (x) { return x[0] === S.o.way; })) S.o.way = ways[0][0];
    var h = '<section class="sfx-p sfx-s" id="sfxsheet"><div class="sfx-h"><div><h2>' + (adv(w) ? 'مقدم نقل · ' : 'كشف ') + esc(w.name) + '</h2><p class="s"><bdi>' + esc(w.passport) + '</bdi> · الكفيل: ' + esc(w.sponsor) + '</p></div><div class="sfx-r"><strong>' + rest(w) + ': ' + fmt(t.b) + ' ر.س</strong><button type="button" class="sfx-b l" data-edit>تعديل البيانات</button><button type="button" class="sfx-b l" data-sfp="sheet">طباعة الكشف</button><button type="button" class="sfx-b l" data-close>إغلاق</button></div></div>';
    if (S.edit) h += '<form data-form="edit" class="sfx-g sfx-x">' + fld('e', 'name', 'اسم العاملة', S.e.name, 'maxlength="120"') + fld('e', 'passport', 'رقم الجواز', S.e.passport, 'dir="ltr" maxlength="20"') + fld('e', 'sponsor', 'اسم الكفيل', S.e.sponsor, 'maxlength="120"') + '<button class="sfx-b" data-save>حفظ التعديل</button></form>';
    h += '<form data-form="add" class="sfx-g sfx-x">' + fld('a', 'amount', adv(w) ? 'إضافة مقدم نقل (ر.س)' : 'إضافة مبلغ لها (ر.س)', S.a.amount, 'inputmode="decimal"') + sel('a', S.a.way, 'طريقة الدفع', [['cash', 'كاش'], ['bank', 'تحويل']]) + fld('a', 'note', 'السبب (اختياري)', S.a.note, 'maxlength="300"') + '<button class="sfx-b ad" data-save>' + (adv(w) ? 'إضافة إلى المقدم' : 'إضافة إلى رصيدها') + '</button><p class="s" id="sfxplus" role="status">' + plus(w) + '</p></form>';
    if (ways.length) h += '<form data-form="out" class="sfx-g sfx-x">' + fld('o', 'amount', adv(w) ? 'تسليم من مقدم النقل (ر.س)' : 'تسليم مبلغ لها (ر.س)', S.o.amount, 'inputmode="decimal"') + sel('o', S.o.way, adv(w) ? 'يُخصم من المقدم' : 'يُخصم من رصيدها', ways) + fld('o', 'note', 'السبب', S.o.note, 'maxlength="300"') + '<button class="sfx-b" data-save>تسليم وخصم</button><p class="s" id="sfxafter" role="status">' + after(w) + '</p></form>';
    return h + '<div class="sfx-tw">' + table(w, true, run) + '</div></section>';
  }
  function plus(w) { var a = amt(S.a.amount); if (!S.a.amount) return 'اكتب المبلغ ليظهر ' + (adv(w) ? 'المقدم' : 'رصيدها') + ' بعد الإضافة'; if (!(a > 0)) return 'اكتب المبلغ بالأرقام'; return (adv(w) ? 'المقدم' : 'رصيدها') + ' بعد الإضافة: ' + fmt(stat(w).b + a) + ' ر.س'; }
  function after(w) { var a = amt(S.o.amount); if (!S.o.amount) return 'اكتب المبلغ ليظهر الباقي بعد التسليم'; if (!(a > 0)) return 'اكتب المبلغ بالأرقام'; if (a > Number(w[S.o.way])) return 'المبلغ أكبر من ' + (adv(w) ? 'باقي مقدم النقل ' : 'رصيدها ') + (S.o.way === 'cash' ? 'الكاش' : 'التحويل') + ' (' + fmt(w[S.o.way]) + ' ر.س)'; return rest(w) + ' بعد التسليم: ' + fmt(stat(w).b - a) + ' ر.س'; }
  function table(w, act) {
    var run = 0;
    return '<table class="sfx-t"><thead><tr><th>التاريخ</th><th>الحركة</th><th>المبلغ</th><th>السبب</th><th>الباقي</th><th>الموظف</th>' + (act ? '<th><span class="sfx-sr">إلغاء</span></th>' : '') + '</tr></thead><tbody>' + moves(w).map(function (m) {
      if (!m.void) run = r2(run + (m.kind === 'in' ? 1 : -1) * Number(m.amount));
      return '<tr class="' + (m.void ? 'v' : '') + '"><td class="n" data-l="التاريخ"><bdi dir="ltr">' + esc(m.at) + '</bdi></td><td data-l="الحركة"><b class="' + (m.kind === 'in' ? 'g' : 'a') + '">' + (m.kind === 'in' ? 'دخل ' : adv(w) ? 'سُلِّم ' : 'استلمت ') + WAY[m.way] + '</b></td><td class="n" data-l="المبلغ"><span class="am">' + fmt(m.amount) + (m.kind === 'in' ? ' +' : ' −') + '</span></td><td data-l="السبب"><span>' + esc(m.note || '-') + (m.void ? '<small class="r">ملغاة: ' + esc(m.void_note) + ' · ' + esc(m.void_by) + '</small>' : '') + '</span></td><td class="n" data-l="الباقي">' + (m.void ? '-' : fmt(run)) + '</td><td data-l="الموظف">' + esc(m.by) + '</td>' +
        (act ? '<td>' + (m.void ? '' : '<button type="button" class="sfx-b l" data-void="' + m.id + '">إلغاء</button>') + '</td>' : '') + '</tr>';
    }).join('') + '</tbody></table>';
  }

  function paint(force) {
    if (!on() || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    if (m.querySelector('.sfx') && !force) return;
    var ae = document.activeElement, key = ae && m.contains(ae) ? (ae.id ? '#' + ae.id : ae.dataset && ae.dataset.f ? '[data-f="' + ae.dataset.f + '"]' : '') : '', ps = null; try { ps = ae.selectionStart; } catch (e) { }
    m.innerHTML = '<div class="sfx"><i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>الخزنة</h1><p>أمانات العاملات ومقدمات النقل: كم في الخزنة، وكم لكل عاملة</p></div><div class="xha"><button type="button" class="xbt ghost" data-sfp="xls">Excel</button><button type="button" class="xbt" data-sfp="print">طباعة</button></div></header>' + body() + '</div>';
    if (key) { var x = m.querySelector(key); if (x) { x.focus(); try { if (ps != null) x.setSelectionRange(ps, ps); } catch (e) { } } }
  }

  var lt = 0, ln = 0;
  function lookup() {
    clearTimeout(lt); var k = pass(S.f.passport), n = ++ln;
    if (S.found) { S.found = null; if (S.auto) { S.f.name = ''; S.f.sponsor = ''; S.auto = false; } paint(true); }
    if (k.length < 5) return;
    lt = setTimeout(function () {
      client().rpc('staff_safe_lookup', { p_passport: k }).then(function (r) {
        if (n !== ln || r.error || !r.data) return;
        S.found = r.data;
        if (r.data.src === 'safe' || (!S.f.name && !S.f.sponsor)) { S.f.name = r.data.name || ''; S.f.sponsor = r.data.sponsor || ''; S.auto = true; }
        paint(true);
      }, function () { });
    }, 350);
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.closest || !t.closest('.sfx')) return;
    if (t.id === 'sfxq') { S.q = t.value; return paint(true); }
    var f = t.dataset.f; if (!f) return; f = f.split('.'); S[f[0]][f[1]] = t.value;
    if (f[0] === 'f' && f[1] === 'box') return paint(true);
    if (f[0] === 'f' && f[1] === 'passport') lookup();
    if (f[0] === 'f' && (f[1] === 'name' || f[1] === 'sponsor')) S.auto = false;
    if (f[0] === 'a') { var p = document.getElementById('sfxplus'), v = S.d && worker(S.open); if (p && v) p.textContent = plus(v); }
    if (f[0] === 'o') { var a = document.getElementById('sfxafter'), w = S.d && worker(S.open); if (a && w) a.textContent = after(w); }
  });
  document.addEventListener('submit', function (e) {
    var t = e.target; if (!t.dataset || !t.dataset.form || !t.closest('.sfx')) return; e.preventDefault(); if (S.saving) return;
    var f, a, w;
    if (t.dataset.form === 'in') {
      f = S.f; a = amt(f.amount);
      if (!/^[A-Z0-9]{5,15}$/.test(pass(f.passport))) return toast('اكتب رقم الجواز صحيحًا');
      if (!(f.name || '').trim()) return toast('اكتب اسم العاملة');
      if (!(f.sponsor || '').trim()) return toast('اكتب اسم الكفيل');
      if (!(a > 0)) return toast('اكتب المبلغ بالأرقام');
      call('staff_safe_in', { p_op: op('in', JSON.stringify(f)), p_name: f.name, p_passport: pass(f.passport), p_sponsor: f.sponsor, p_amount: a, p_way: f.way, p_note: f.note || '', p_box: f.box }, 'تم حفظ ' + fmt(a) + ' ر.س في ' + (f.box === 'adv' ? 'مقدم النقل' : 'رصيد العاملة'), function (id) { S.f = { way: f.way, box: 'bal' }; S.found = null; S.auto = false; S.ops['in'] = null; ln++; S.q = ''; if (S.open !== id || S.box !== f.box) { S.o = {}; S.a = { way: 'cash' }; S.edit = false; } S.open = id; S.box = f.box; });
    } else if (t.dataset.form === 'add') {
      f = S.a; a = amt(f.amount); w = worker(S.open); if (!w) return;
      if (!(a > 0)) return toast('اكتب المبلغ بالأرقام');
      call('staff_safe_in', { p_op: op('add', w.id + w.box + JSON.stringify(f)), p_name: w.name, p_passport: w.passport, p_sponsor: w.sponsor, p_amount: a, p_way: f.way, p_note: f.note || '', p_box: w.box }, 'تمت إضافة ' + fmt(a) + ' ر.س إلى ' + (adv(w) ? 'مقدم النقل' : 'رصيدها'), function () { S.a = { way: f.way }; S.ops.add = null; });
    } else if (t.dataset.form === 'out') {
      f = S.o; a = amt(f.amount); w = worker(S.open); if (!w) return;
      if (!(a > 0)) return toast('اكتب المبلغ بالأرقام');
      if (a > Number(w[f.way])) return toast(after(w));
      if (!(f.note || '').trim()) return toast('اكتب السبب');
      if (!confirm('تسليم ' + fmt(a) + ' ر.س ' + WAY[f.way] + (adv(w) ? ' من مقدم نقل ' : ' إلى ') + w.name + '؟\n' + rest(w) + ' بعد التسليم: ' + fmt(stat(w).b - a) + ' ر.س')) return;
      call('staff_safe_out', { p_op: op('out', w.id + w.box + JSON.stringify(f)), p_worker: w.id, p_amount: a, p_way: f.way, p_note: f.note, p_box: w.box }, 'تم التسليم وخصم ' + fmt(a) + ' ر.س', function () { S.o = {}; S.ops.out = null; });
    } else if (t.dataset.form === 'edit') {
      call('staff_safe_worker', { p_id: S.open, p_name: S.e.name, p_passport: pass(S.e.passport), p_sponsor: S.e.sponsor }, 'تم تعديل البيانات', function () { S.edit = false; });
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !t.closest('.sfx')) return; var b = t.closest('button'); if (!b) return; var d = b.dataset;
    if (d.open) { if (S.open !== d.open || S.box !== d.box) S.a = { way: 'cash' }; S.open = d.open; S.box = d.box; S.o = {}; S.edit = false; paint(true); var s = document.getElementById('sfxsheet'); if (s) s.scrollIntoView({ block: 'start' }); }
    else if ('close' in d) { S.open = ''; S.edit = false; S.o = {}; paint(true); }
    else if ('edit' in d) { var w = worker(S.open); S.edit = !S.edit; S.e = { name: w.name, passport: w.passport, sponsor: w.sponsor }; paint(true); }
    else if (d.void) { var n = prompt('سبب إلغاء هذه الحركة؟ تبقى ظاهرة في الكشف ومكتوب عليها «ملغاة».'); if (n == null) return; if (!n.trim()) return toast('اكتب سبب الإلغاء'); call('staff_safe_void', { p_id: Number(d.void), p_note: n }, 'تم إلغاء الحركة'); }
    else if (d.sfp) exp(d.sfp);
  });

  /* زر الطباعة هنا data-sfp وليس data-exp: العلامة data-exp تشغّل معها الطباعة العامة القديمة في x.js */
  function sign(L) { return '<div class="sg">' + L.map(function (x) { return '<div><b>' + x + '</b><span>الاسم:</span><span>التوقيع:</span></div>'; }).join('') + '</div>'; }
  function exp(kind) {
    if (!S.d) return;
    var w = kind === 'sheet' && worker(S.open), title = w ? (adv(w) ? 'مقدم نقل · ' : 'كشف الخزنة · ') + w.name : 'الخزنة', tbl;
    if (w) tbl = '<p>الجواز: ' + esc(w.passport) + ' · الكفيل: ' + esc(w.sponsor) + ' · ' + rest(w) + ': ' + fmt(stat(w).b) + ' ر.س</p>' + table(w, false) + sign([adv(w) ? 'توقيع المستلم' : 'توقيع العاملة', 'توقيع مسؤول الخزنة', 'توقيع المدير العام']);
    else {
      tbl = ['bal', 'adv'].map(function (box) { var A = box === 'adv', L = shown(box), c = 0, b = 0, i = 0, o = 0; if (A && !L.length) return '';
      return '<h3>' + (A ? 'مقدم نقل' : 'رصيد كل عاملة') + '</h3><table><thead><tr>' + ['العاملة', 'الجواز', 'الكفيل', A ? 'المقدم المدفوع' : 'دخل لها', A ? 'المُسلَّم' : 'استلمت', 'الباقي كاش', 'الباقي تحويل', A ? 'الباقي' : 'الباقي لها'].map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (x) {
        var t = stat(x); c += Number(x.cash); b += Number(x.bank); i += t.i; o += t.o;
        return '<tr>' + [x.name, x.passport, x.sponsor, fmt(t.i), fmt(t.o), fmt(x.cash), fmt(x.bank), fmt(t.b)].map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '<tr><td><b>المجموع</b></td><td></td><td></td>' + [i, o, c, b, c + b].map(function (v) { return '<td><b>' + fmt(v) + '</b></td>'; }).join('') + '</tr></tbody></table>'; }).join('') + (kind === 'print' ? sign(['توقيع مسؤول الخزنة', 'توقيع المدير العام']) : '');
    }
    if (kind === 'xls') {
      var l = document.createElement('a');
      l.href = URL.createObjectURL(new Blob(['\ufeff<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO + ' · ' + title) + '</h3>' + tbl + '</body></html>'], { type: 'application/vnd.ms-excel' }));
      l.download = title + ' ' + S.d.today + '.xls'; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); l.remove(); }, 1000); return toast('تم تنزيل ملف Excel');
    }
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(f);
    var doc = f.contentDocument; doc.open();
    doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>@page{size:A4;margin:12mm}body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:#0B1F3A;margin:0}h1{font-size:17px;margin:8px 0}p{font-size:13px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0E2747;color:#fff;padding:6px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:5px 6px;border-bottom:1px solid #D6DEE8}small{display:block}.v .am{text-decoration:line-through}.sg{display:flex;justify-content:space-between;gap:28px;margin-top:44px;page-break-inside:avoid}.sg div{flex:1;max-width:260px;font-size:13px}.sg b{display:block;text-align:center;margin-bottom:8px}.sg span{display:block;border-bottom:1px dotted #0B1F3A;padding-top:20px}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><b>' +
      (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><h1>' + esc(title) + ' · ' + esc(String(S.d.today).replace(/-/g, '/')) + '</h1>' + tbl + '</body></html>');
    doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّرت الطباعة'); } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  var st = document.createElement('style');
  st.textContent = '.sfx{color:#0B1F3A}.sfx>.xh{margin-bottom:14px}.sfx .g{color:#16794A}.sfx .b{color:#1D5FA8}.sfx .a{color:#8A5A00}.sfx .r{color:#B42318}.sfx :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}.sfx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    '.sfx-p{background:#fff;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px;margin-bottom:14px}.sfx-s{border:2px solid #1D5FA8}.sfx-msg{text-align:center;padding:34px}.sfx-p h2{margin:0 0 2px;font-size:17px;color:#0B1F3A}.sfx-p .s{margin:0 0 12px;color:#5B6A80;font-size:13px}' +
    '.sfx-adv{border:2px solid #E3B24C}.sfx-f.adv select{border:2px solid #C98A12;background:#FFF9EC}.sfx-k{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:14px}.sfx-kc{background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:14px 16px}.sfx-kc span{display:block;font-size:13px;color:#5B6A80}.sfx-kc strong{font-size:26px;font-variant-numeric:tabular-nums}.sfx-kc small{font-size:14px}' +
    '.sfx-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end}.sfx-x{background:#F6F8FB;border-radius:12px;padding:14px;margin-bottom:12px}.sfx-x .s{grid-column:1/-1;margin:0}.sfx-f span{display:block;font-size:13px;color:#5B6A80;margin-bottom:4px}.sfx-f input,.sfx-f select,#sfxq{width:100%;box-sizing:border-box;height:42px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:#fff;color:#0B1F3A}.sfx-f input[dir=ltr]{text-align:right}.sfx-f input[readonly]{background:#EEF2F8}#sfxq{width:330px;margin-bottom:12px}' +
    '.sfx-b{height:42px;border:1px solid #1D5FA8;border-radius:10px;background:#1D5FA8;color:#fff;font:inherit;font-weight:700;padding:0 16px;cursor:pointer;white-space:nowrap}.sfx-b:disabled{opacity:.6;cursor:wait}.sfx-b.ad{background:#16794A;border-color:#16794A}.sfx-b.l{height:36px;background:#fff;color:#1D5FA8;font-size:14px;padding:0 12px}' +
    '.sfx-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.sfx-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}.sfx-tw{overflow-x:auto}.sfx-t{width:100%;border-collapse:collapse;font-size:14px}.sfx-t th{background:#0E2747;color:#fff;text-align:start;padding:9px;white-space:nowrap}.sfx-t td{padding:9px;border-bottom:1px solid #EEF2F7;color:#0B1F3A}.sfx-t td.n{white-space:nowrap;font-variant-numeric:tabular-nums}.sfx-t td small{display:block;font-size:12px;color:#5B6A80;text-align:right}.sfx-t td small.r{color:#B42318}.sfx-t tr.on td{background:#F3F7FD}.sfx-t tr.v td{background:#FAFAFB}.sfx-t tr.v .am{text-decoration:line-through}.sfx-c{color:#16794A;font-weight:700;font-size:13px}.sfx-e{padding:24px;text-align:center;color:#4A5A70;background:#F6F8FB;border-radius:12px}' +
    '@media(max-width:1000px){.sfx-k,.sfx-g{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.sfx-t thead{display:none}.sfx-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:8px 0}.sfx-t td{display:flex;justify-content:space-between;gap:12px;border:0;padding:5px 2px}.sfx-t td[data-l]::before{content:attr(data-l);font-weight:700;color:#5B6A80;white-space:nowrap}#sfxq{width:100%}}@media(max-width:460px){.sfx-g{grid-template-columns:1fr}}';
  document.head.appendChild(st);

  function reg() {
    var P = window.XP_U && window.XP_U.P; if (!P) return setTimeout(reg, 80);
    P.Safe = { t: 'الخزنة', r: function () { return '<header class="xh"><div><h1>الخزنة</h1></div></header>'; } };
    if (on()) { var h = window.XP_HOST; if (h && h.reopen) try { h.reopen(); } catch (e) { } }
  }
  function tick() { if (!on()) { S.asked = false; return; } if (!staffIn()) return; if (!S.asked) load(); paint(false); }
  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  (function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); })();
  reg();
})();
