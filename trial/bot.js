/* trial/bot.js · صفحة «الواتساب الذكي وجيجي» (#/WhatsBot) · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   عمل اليوم: من يريد موظفًا، والرسائل المطلوبة من الطلبات نفسها. ردود جيجي والقوالب: الأسئلة بلا جواب، والردود، ونصوص الرسائل.
   يُحمَّل بعد trial/jiji.js وقبل trial/one.js (الذي يسجّل الصفحة). الصلاحية: marketing.
   الدوال: bot_page · rec_board · bot_call_take · bot_call_done · bot_answer_save · bot_answer_del · bot_ask_ignore · wa_tpl_save */
(function () {
  'use strict';
  if (window.XP_BOT) return;
  var T = window.XP_TPL, J = window.XP_JJ;
  var KIND = { ticket: ['باقٍ قبل التذكرة', 'o'], swap: ['لم يختر البديلة', 'r'], arrive: ['وصلت العاملة', 'u'] };
  var TN = { ticket: 'باقٍ قبل حجز التذكرة', swap: 'لم تجتز الفحص الطبي · اختيار البديلة', arrive: 'وصلت العاملة', deliver: 'باقٍ قبل التسليم', review: 'طلب رأي العميل بعد الاستلام' };
  var VARS = { ticket: ['اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المبلغ'], swap: ['اسم العميل', 'اسم العاملة', 'رقم الطلب', 'رابط البرنامج'], arrive: ['اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المطار', 'طريقة الاستلام', 'المبلغ', 'رقم الاستفسار'], deliver: ['اسم العميل', 'اسم العاملة', 'رقم الطلب', 'المبلغ', 'رقم الاستفسار'], review: ['اسم العميل', 'اسم العاملة', 'رقم الطلب', 'رابط التقييم'] };
  var DEMO = { cust_name: 'محمد', worker_name: 'ماري', ref: 100, cust_due: 1500, flight_city: 'نجران', receipt_method: 'office' };
  var S = { d: null, o: null, err: '', busy: false, at: 0, tab: 'day', f: '', q: '', k: 'ticket', draft: {}, ask: null, ans: {}, all: false, sig: '' };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on() { return /^#\/WhatsBot(?![A-Za-z])/.test(location.hash || ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else alert(m); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function riy(d) { return new Date(new Date(d).getTime() + 3 * 36e5).toISOString(); }
  function today(d) { return riy(d).slice(0, 10) === riy(Date.now()).slice(0, 10); }
  function cnt(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n + ' ' + (n >= 3 && n <= 10 ? few : many); }
  function days(d) { var n = Math.max(0, Math.round((Date.parse(riy(Date.now()).slice(0, 10)) - Date.parse(riy(d).slice(0, 10))) / 864e5)); return n === 0 ? 'اليوم' : n === 1 ? 'أمس' : 'منذ ' + cnt(n, '', 'يومين', 'أيام', 'يومًا'); }
  function ago(d) { var m = Math.max(0, Math.floor((Date.now() - new Date(d)) / 6e4)); return m < 1 ? 'الآن' : m < 60 ? 'منذ ' + cnt(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة') : m < 1440 ? 'منذ ' + cnt(Math.floor(m / 60), 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : days(d); }
  function errm(e) { var m = e && e.message || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول. سجّل دخولك من جديد.' : /[؀-ۿ]/.test(m) ? m : 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة ثانية.'; }

  function load() {
    if (S.busy || !token()) return; S.busy = true;
    Promise.all([J.rpc('bot_page', {}, token()), J.rpc('rec_board', {}, token())]).then(function (R) {
      S.busy = false; S.at = Date.now(); S.err = ''; S.d = R[0]; S.o = R[1] || []; J.set(S.d.cfg); T.set(S.d.tpl);
      var g = JSON.stringify([S.d, S.o]); if (g !== S.sig) { S.sig = g; paint(); }
    }, function (e) { S.busy = false; S.at = Date.now(); if (!S.d) { S.err = errm(e); paint(); } });
  }
  function act(fn, p, ok, done) {
    if (S.saving) return; S.saving = true;
    document.querySelectorAll('[data-bsave]').forEach(function (b) { b.disabled = true; });
    J.rpc(fn, p, token()).then(function (r) { S.saving = false; toast(ok); if (done) done(r); S.sig = ''; load(); paint(true); }, function (e) {
      S.saving = false; document.querySelectorAll('[data-bsave]').forEach(function (b) { b.disabled = false; }); toast('⚠ ' + errm(e)); load();
    });
  }

  /* ---------- الرسائل المطلوبة ---------- */
  function need() {
    var log = {}, L = []; S.d.log.forEach(function (l) { log[l.o + l.k] = l; });
    S.o.forEach(function (t) {
      if (t.status !== 'paid' || t.stage >= 9) return; var k = '', s = '';
      if (t.med_fail_at && (t.stage === 2 || t.stage === 3)) { k = 'swap'; s = 'لم تجتز العاملة الفحص · ' + days(t.med_fail_at); }
      else if (t.stage === 5 && +t.cust_due > 0) { k = 'ticket'; s = 'باقي <b>' + money(t.cust_due) + ' ر.س</b>'; }
      else if (t.stage === 7 || t.stage === 8) { k = 'arrive'; s = (t.stage === 7 ? 'وصلت المطار' : 'وصلت المكتب وتنتظر الاستلام') + (t.arrival_date ? ' · ' + days(t.arrival_date + 'T12:00:00+03:00') : '') + (+t.cust_due > 0 ? ' · باقي <b>' + money(t.cust_due) + ' ر.س</b>' : ''); }
      if (!k) return;
      var l = log[t.id + k]; if (l && k === 'swap' && new Date(l.at) < new Date(t.med_fail_at)) l = null;
      var done = !!l && (k === 'arrive' || today(l.at)); /* رسالة الوصول مرة واحدة، والباقي تعود في اليوم التالي حتى ينتهي السبب */
      if (done && !today(l.at)) return;
      L.push({ t: t, k: k, s: s, l: l, done: done });
    });
    return L.sort(function (a, b) { return a.done - b.done || b.t.ref - a.t.ref; });
  }

  /* ---------- الرسم ---------- */
  function wa(h, t) { return '<a class="bt-b g" target="_blank" rel="noopener" href="' + esc(h) + '">💬 ' + (t || 'فتح الرسالة') + '</a>'; }
  function chip(t, c) { return '<span class="bt-c ' + c + '">' + t + '</span>'; }
  function who(n, p) { return '<td><b>' + esc(n) + '</b><small><a href="tel:' + esc(p) + '" dir="ltr">' + esc(p) + '</a></small></td>'; }
  function day() {
    var N = need(), wn = N.filter(function (x) { return !x.done; }), C = S.d.calls, op = S.d.log.filter(function (l) { return today(l.at); }).length;
    function k(l, v, c) { return '<div><small>' + l + '</small><strong class="' + c + '">' + v + '</strong></div>'; }
    var h = '<div class="bt-k">' + k('يريدون موظفًا', C.length, C.length ? 'r' : '') + k('رسائل مطلوبة اليوم', wn.length, '') + k('رسائل فُتحت اليوم', op, 'v') + k('أسئلة بلا جواب', S.d.asks.length, S.d.asks.length ? 'o' : '') + '</div>';
    h += '<section class="bt-p hot"><h2>🙋 يريدون التحدث مع موظف</h2><p>طلبوها من جيجي · يصل إشعار في الجرس 🔔 عند كل طلب</p>' + (C.length ? '<table class="bt-t"><thead><tr><th>العميل</th><th>الحالة</th><th>سؤاله</th><th><span class="bt-sr">الإجراء</span></th></tr></thead><tbody>' + C.map(function (c) {
      var mine = c.by_id === S.d.me, m = 'السلام عليكم ' + c.name + '، معك شركة أصايل المنصورة للاستقدام بخصوص طلبك التواصل مع موظف' + (c.q ? ': «' + c.q + '»' : '') + '.';
      return '<tr>' + who(c.name, c.ph) + '<td>' + (c.by_id ? chip('استلمه: ' + esc(c.by_name), 'v') : chip('لم يستلمه أحد', 'r')) + '</td><td>' + (c.q ? esc(c.q) : 'لم يكتب سؤالًا') + '<small>' + ago(c.created_at) + (c.verified ? ' · من حسابه في البرنامج' : '') + '</small></td><td class="a">' +
        (!c.by_id ? '<button type="button" class="bt-b" data-bsave data-btake="' + c.id + '">أنا أستلمه</button>' : (mine ? wa(T.href(c.ph, m)) : '') + (mine || S.d.mgr ? '<button type="button" class="bt-b l" data-bsave data-bdone="' + c.id + '">تم الرد</button>' : '')) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="bt-n">لا أحد ينتظر موظفًا الآن</div>') + '</section>';
    var F = N.filter(function (x) { return !S.f || x.k === S.f; }), V = S.all ? F : F.slice(0, 30);
    h += '<section class="bt-p"><div class="bt-h"><div><h2>📨 رسائل مطلوبة اليوم</h2><p>القائمة من طلباتك مباشرة · يختفي الاسم عندما ينتهي سببه</p></div><label>عرض <select data-bf="1"><option value="">كل الأسباب (' + N.length + ')</option>' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (S.f === k ? ' selected' : '') + '>' + KIND[k][0] + ' (' + N.filter(function (x) { return x.k === k; }).length + ')</option>'; }).join('') + '</select></label></div>' +
      (F.length ? '<table class="bt-t"><thead><tr><th>العميل</th><th>سبب الرسالة</th><th>التفاصيل</th><th><span class="bt-sr">الإجراء</span></th></tr></thead><tbody>' + V.map(function (x) {
        var t = x.t; return '<tr' + (x.done ? ' class="dn"' : '') + '>' + who(t.cust_name, t.cust_phone) + '<td>' + chip(KIND[x.k][0], KIND[x.k][1]) + '</td><td>طلب #' + t.ref + ' · ' + x.s + (x.l ? '<small>' + (x.done ? '✓ فتحها ' : 'آخر رسالة: ') + esc(x.l.by) + ' ' + ago(x.l.at) + '</small>' : '') + '</td><td class="a">' + wa(T.href(t.cust_phone, T.text(x.k, t)), x.done ? 'فتحها مرة أخرى' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' + (F.length > V.length ? '<button type="button" class="bt-b l" data-ball="1">عرض الباقي (' + (F.length - V.length) + ')</button>' : '') : '<div class="bt-n">لا توجد رسائل مطلوبة الآن</div>') + '</section>';
    return h;
  }
  function base() { return (window.XP_JJY || []).map(function (it) { var o = J.cfg().over[it.q] || {}; return { q: it.q, a: o.a || '', off: !!o.off, it: it, lock: J.LOCK.indexOf(it.q) >= 0 }; }); }
  function orig(x) { return J.toText(x.it.a('')); }
  function rep() {
    var A = S.d.asks, B = base(), C = J.cfg().add, open = S.ask == null && A[0] ? A[0].id : S.ask;
    var h = '<section class="bt-p hot"><h2>❓ أسئلة لم تعرف جيجي جوابها</h2><p>اكتب الجواب مرة واحدة، وترد به جيجي بعد ذلك</p>' + (A.length ? A.map(function (a) {
      var n = a.n > 1 ? 'تكرر ' + cnt(a.n, '', 'مرتين', 'مرات', 'مرة') : 'مرة واحدة', e = S.ans[a.id] || {};
      return a.id === open ? '<form class="bt-e" data-bask="' + a.id + '"><label>السؤال كما تعرضه جيجي ' + chip(n, 'o') + '<input name="q" maxlength="200" value="' + esc(e.q != null ? e.q : a.q) + '"></label><label>الجواب<textarea name="a" rows="3" maxlength="1500" placeholder="اكتب الجواب هنا…">' + esc(e.a || '') + '</textarea></label><button type="submit" class="bt-b" data-bsave>حفظ الجواب</button> <button type="button" class="bt-b l" data-bsave data-big="' + a.id + '">تجاهل</button></form>' :
        '<div class="bt-q"><div><b>' + esc(a.q) + '</b> ' + chip(n, 'u') + '</div><button type="button" class="bt-b l" data-bopen="' + a.id + '">كتابة الجواب</button></div>';
    }).join('') : '<div class="bt-n">لا توجد أسئلة بلا جواب</div>') + '</section>';
    function q(x, id) {
      var t = id ? x.a : x.lock ? 'من بيانات البرنامج مباشرة (الأسعار وحالة الطلب)' : x.a || orig(x);
      return '<div class="bt-q" data-bs="' + esc(J.norm(x.q + ' ' + t)) + '"><div><b>' + esc(x.q) + '</b> ' + (x.off ? chip('متوقف', 'r') : chip('يعمل', 'v')) + (id ? ' ' + chip('مضاف', 'u') : x.a ? ' ' + chip('معدّل', 'o') : '') + '<p>' + esc(t) + '</p></div><div class="a">' + (x.lock ? '' : '<button type="button" class="bt-b l" data-bed="' + esc(id || x.q) + '">تعديل</button>') + '<button type="button" class="bt-b l" data-bsave data-btog="' + esc(id || x.q) + '">' + (x.off ? 'تشغيل' : 'إيقاف') + '</button></div></div>';
    }
    h += '<div class="bt-2"><section class="bt-p"><div class="bt-h"><div><h2>🤖 ردود جيجي</h2><p>' + cnt(B.length + C.length, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا') + '</p></div><button type="button" class="bt-b" data-bed="">＋ سؤال جديد</button></div><input type="search" class="bt-s" data-bq="1" placeholder="بحث في الأسئلة والأجوبة" aria-label="بحث في الأسئلة والأجوبة" value="' + esc(S.q) + '"><div class="bt-l">' + C.map(function (c) { return q(c, c.id); }).join('') + B.map(function (b) { return q(b); }).join('') + '<div class="bt-n" data-bnone hidden>لا توجد نتيجة</div></div></section>';
    var k = S.k, v = S.draft[k] != null ? S.draft[k] : T.cur(k);
    h += '<section class="bt-p"><h2>📝 قوالب رسائل الواتساب</h2><p>التعديل هنا يغيّر الرسالة في كل الصفحات</p><label>القالب <select data-bk="1">' + Object.keys(TN).map(function (x) { return '<option value="' + x + '"' + (x === k ? ' selected' : '') + '>' + TN[x] + (T.mine(x) ? ' (معدّل)' : '') + '</option>'; }).join('') + '</select></label><textarea class="bt-ta" data-bt="1" rows="11" maxlength="1500" aria-label="نص الرسالة">' + esc(v) + '</textarea><div class="bt-v"><span>إضافة:</span>' + VARS[k].map(function (x) { return '<button type="button" data-bv="' + x + '">' + x + '</button>'; }).join('') + '</div><p>ما بين القوسين { } يكتبه البرنامج تلقائيًا لكل عميل' + (k === 'arrive' ? '، وسطر المبلغ لا يظهر لمن ليس عليه باقٍ' : '') + '</p><h3>كما تصل للعميل</h3><div class="bt-m">' + esc(T.fill(v, DEMO)) + '</div><button type="button" class="bt-b" data-bsave data-btsave="1">حفظ</button> <button type="button" class="bt-b l" data-bsave data-btorig="1">النص الأصلي</button></section></div>';
    return h;
  }
  function html() {
    var mark = '<i class="z28e" style="display:none" aria-hidden="true"></i>'; /* z28 يُفرغ الصفحة إن لم يجد علامته */
    var h = mark + '<header class="xh"><div><h1>الواتساب الذكي وجيجي</h1><p class="mut">من يحتاج رسالة اليوم، ومن يريد موظفًا، وكيف ترد جيجي</p></div></header>';
    if (!S.d) return h + '<section class="bt-p bt-n"' + (S.err ? ' role="alert"' : '') + '>' + (S.err ? esc(S.err) : 'جارٍ تجهيز البيانات…') + '</section>';
    var n = S.d.calls.length + need().filter(function (x) { return !x.done; }).length, m = S.d.asks.length;
    function tb(k, t, c) { return '<button type="button" role="tab" aria-selected="' + (S.tab === k) + '" data-btab="' + k + '">' + t + (c ? ' <b>' + c + '</b>' : '') + '</button>'; }
    return h + '<div class="bt-tabs" role="tablist">' + tb('day', 'عمل اليوم', n) + tb('rep', 'ردود جيجي والقوالب', m) + '</div>' + (S.tab === 'day' ? day() : rep());
  }
  /* لا تُعاد الصفحة والموظف يكتب فيها */
  function paint(force) {
    var el = document.querySelector('.bt-w'); if (!on() || !el) return;
    var a = document.activeElement; if (!force && a && el.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { S.sig = ''; return; }
    el.innerHTML = html(); find();
  }
  function find() { var q = J.norm(S.q), n = 0, L = document.querySelectorAll('[data-bs]'); L.forEach(function (x) { x.hidden = !!q && x.dataset.bs.indexOf(q) < 0; if (!x.hidden) n++; }); var z = document.querySelector('[data-bnone]'); if (z) z.hidden = n > 0; }
  window.XP_BOT = { t: 'الواتساب الذكي وجيجي', r: function () { if (Date.now() - S.at > 3000) setTimeout(load, 0); setTimeout(find, 0); return '<div class="bt-w">' + html() + '</div>'; } };
  window.XP_BOTR = function () { if (on()) { S.sig = ''; load(); } };
  setInterval(function () { if (on() && !document.hidden) load(); }, 30000);

  /* ---------- نافذة الرد ---------- */
  function edit(key) {
    var c = J.cfg().add.filter(function (x) { return x.id === key; })[0], b = c ? null : base().filter(function (x) { return x.q === key; })[0], neu = !key;
    if (!neu && !c && !b) return;
    var d = document.createElement('dialog'); d.className = 'jjd bt-d'; d.dir = 'rtl';
    d.innerHTML = '<form><h2>' + (neu ? 'سؤال جديد' : 'تعديل الرد') + '</h2>' + (b ? '<p><b>' + esc(b.q) + '</b></p>' : '<label>السؤال<input name="q" maxlength="200" value="' + esc(c ? c.q : '') + '"></label><label>صيغ أخرى للسؤال (اختياري، كل صيغة في سطر)<textarea name="alt" rows="2" maxlength="600">' + esc(c ? c.alt : '') + '</textarea></label>') +
      '<label>الجواب<textarea name="a" rows="8" maxlength="1500">' + esc(c ? c.a : b ? b.a || orig(b) : '') + '</textarea></label><p class="jje" role="alert"></p><div><button type="submit" class="xbt" data-bsave>حفظ</button>' + (b && b.a ? '<button type="button" class="xbt ghost" data-bsave data-o="1">النص الأصلي</button>' : '') + (c ? '<button type="button" class="xbt ghost" data-bsave data-x="1">حذف السؤال</button>' : '') + '<button type="button" class="xbt ghost" data-jjx="1">إلغاء</button></div></form>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    function fin(r) { J.set(r); d.close(); }
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-jjx]')) d.close();
      if (e.target.closest('[data-o]')) act('bot_answer_save', { p_id: null, p_q: b.q, p_a: '', p_alt: '', p_off: b.off }, '✅ رجع النص الأصلي', fin);
      if (e.target.closest('[data-x]') && confirm('حذف السؤال «' + c.q + '» وجوابه؟')) act('bot_answer_del', { p_id: c.id }, '✅ حُذف السؤال', fin);
    });
    d.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, er = d.querySelector('.jje'), a = f.a.value.trim(), q = b ? b.q : f.q.value.trim();
      if (!q || !a) { er.textContent = !q ? 'اكتب السؤال' : 'اكتب الجواب'; return; }
      if (b && a === orig(b)) a = ''; /* لم يتغير النص: يبقى الرد الأصلي */
      act('bot_answer_save', { p_id: b ? null : c ? c.id : '', p_q: q, p_a: a, p_alt: b ? '' : f.alt.value, p_off: b ? b.off : !!(c && c.off) }, '✅ حُفظ الرد', fin);
    });
    d.showModal();
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.bt-w button'); if (!b || b.disabled) return; var d = b.dataset;
    if (d.btab) { S.tab = d.btab; paint(true); }
    else if (d.btake) act('bot_call_take', { p_id: +d.btake }, '✅ استلمت الطلب');
    else if (d.bdone) act('bot_call_done', { p_id: +d.bdone }, '✅ تم الرد على العميل');
    else if (d.ball) { S.all = true; paint(true); }
    else if (d.bopen) { S.ask = +d.bopen; paint(true); var t = document.querySelector('[data-bask] textarea'); if (t) t.focus(); }
    else if (d.big) { if (confirm('تجاهل هذا السؤال؟ لن يظهر هنا مرة أخرى.')) act('bot_ask_ignore', { p_id: +d.big }, '✅ تم تجاهل السؤال', function () { S.ask = null; }); }
    else if (d.bed != null) edit(d.bed);
    else if (d.btog) {
      var c = J.cfg().add.filter(function (x) { return x.id === d.btog; })[0], o = c || base().filter(function (x) { return x.q === d.btog; })[0]; if (!o) return;
      act('bot_answer_save', { p_id: c ? c.id : null, p_q: o.q, p_a: o.a, p_alt: c ? c.alt : '', p_off: !o.off }, o.off ? '✅ تم تشغيل الرد' : '✅ تم إيقاف الرد', J.set);
    } else if (d.bv) {
      var ta = document.querySelector('[data-bt]'), s = '{' + d.bv + '}', i = ta.selectionStart; ta.setRangeText(s, i, ta.selectionEnd, 'end'); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (d.btsave) {
      var k = S.k, v = document.querySelector('[data-bt]').value.trim(); if (!v) return toast('⚠ اكتب نص الرسالة');
      act('wa_tpl_save', { p_kind: k, p_text: v === T.DEF[k] ? '' : v }, '✅ حُفظ القالب', function (r) { delete S.draft[k]; T.set(r); });
    } else if (d.btorig) {
      var g = S.k; if (confirm('إرجاع النص الأصلي لقالب «' + TN[g] + '»؟')) act('wa_tpl_save', { p_kind: g, p_text: '' }, '✅ رجع النص الأصلي', function (r) { delete S.draft[g]; T.set(r); });
    }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-bask]'); if (!f) return; e.preventDefault();
    var q = f.q.value.trim(), a = f.a.value.trim(), id = +f.dataset.bask, was = (S.d.asks.filter(function (x) { return x.id === id; })[0] || {}).q || '';
    if (!q || !a) return toast('⚠ ' + (!q ? 'اكتب السؤال' : 'اكتب الجواب'));
    /* إن غيّر الموظف صياغة السؤال تبقى صيغة العميل صيغةً أخرى له */
    act('bot_answer_save', { p_id: '', p_q: q, p_a: a, p_alt: q === was ? '' : was, p_off: false, p_ask: id }, '✅ حُفظ الجواب، وسترد به جيجي', function (r) { delete S.ans[id]; S.ask = null; J.set(r); });
  });
  document.addEventListener('change', function (e) { var d = e.target.dataset || {}; if (d.bf) { S.f = e.target.value; S.all = false; paint(true); } if (d.bk) { S.k = e.target.value; paint(true); } });
  document.addEventListener('input', function (e) {
    var t = e.target, d = t.dataset || {}, f = t.closest && t.closest('[data-bask]');
    if (d.bq) { S.q = t.value; find(); }
    if (d.bt) { S.draft[S.k] = t.value; document.querySelector('.bt-m').textContent = T.fill(t.value, DEMO); }
    if (f) S.ans[+f.dataset.bask] = { q: f.q.value, a: f.a.value };
  });

  var css = document.createElement('style');
  css.textContent = '.bt-w{color:#0B1F3A;min-width:0}.bt-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 16px}.bt-tabs button{padding:10px 20px;border-radius:999px;border:1.5px solid #B9C5D6;background:#fff;color:#0B1F3A;font:inherit;font-weight:700;cursor:pointer}.bt-tabs [aria-selected=true]{background:#0E2747;border-color:#0E2747;color:#fff}.bt-tabs b{background:#C62F27;color:#fff;border-radius:999px;padding:1px 8px;font-size:12.5px;margin-inline-start:4px}' +
    '.bt-k{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}.bt-k div{background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:12px 16px}.bt-k small{display:block;color:#4A5A70;font-size:14px}.bt-k strong{font-size:26px}.bt-k .r{color:#A3201A}.bt-k .v{color:#17683F}.bt-k .o{color:#7A4E00}' +
    '.bt-p{background:#fff;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px;margin-bottom:16px;min-width:0}.bt-p.hot{border:2px solid #E3B24C}.bt-p h2{margin:0;font-size:18px;color:#0B1F3A}.bt-p h3{margin:12px 0 4px;font-size:15px}.bt-p p{margin:2px 0 10px;color:#4A5A70;font-size:14px}.bt-n{text-align:center;color:#4A5A70;padding:16px}.bt-n[hidden]{display:none}.bt-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}' +
    '.bt-w select,.bt-s,.bt-ta,.bt-e input,.bt-e textarea{font:inherit;color:#0B1F3A;background:#fff;border:1.5px solid #B9C5D6;border-radius:10px;padding:9px 12px;box-sizing:border-box;max-width:100%}.bt-s,.bt-ta,.bt-e input,.bt-e textarea{width:100%;display:block}.bt-ta{margin-top:10px;line-height:1.8}' +
    '.bt-t{width:100%;border-collapse:collapse}.bt-t th{background:#0E2747;color:#fff;text-align:start;padding:9px 12px;font-size:14px}.bt-t td{padding:10px 12px;border-bottom:1px solid #E8EDF4;vertical-align:middle;overflow-wrap:anywhere}.bt-t small{display:block;color:#4A5A70;font-size:13px}.bt-t small a{color:#1E5BB8;text-decoration:none}.bt-t .dn{background:#F5F8FC}.bt-t .a{white-space:nowrap}' +
    '.bt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.bt-b{display:inline-block;border:1.5px solid #1E5BB8;background:#1E5BB8;color:#fff!important;border-radius:10px;padding:7px 14px;font:inherit;font-weight:700;font-size:14px;text-decoration:none;cursor:pointer;white-space:nowrap;margin:2px}.bt-b.g{background:#177A47;border-color:#177A47}.bt-b.l{background:#fff;color:#1E5BB8!important}.bt-b:disabled{opacity:.5}.bt-w :is(button,a,select,input,textarea):focus-visible{outline:3px solid #3D8BFF;outline-offset:1px}' +
    '.bt-c{display:inline-block;border-radius:999px;padding:2px 11px;font-size:13px;font-weight:700}.bt-c.o{background:#FFF1CF;color:#7A4E00}.bt-c.r{background:#FDE7E5;color:#A3201A}.bt-c.v{background:#E2F5EA;color:#14653B}.bt-c.u{background:#E7EEF9;color:#1E4A8C}' +
    '.bt-2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;align-items:start}.bt-l{max-height:900px;overflow-y:auto;margin-top:6px}.bt-q{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:11px 0;border-bottom:1px solid #E8EDF4}.bt-q[hidden]{display:none}.bt-q:last-child{border:0}.bt-q>div:first-child{min-width:0;overflow-wrap:anywhere}.bt-q p{margin:2px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bt-q .a{display:flex;flex:none}' +
    '.bt-e{background:#F3F8FF;border:1.5px solid #CFE0F7;border-radius:12px;padding:12px 14px;margin:8px 0}.bt-e label{display:block;font-weight:700;margin-bottom:10px}.bt-e input,.bt-e textarea{font-weight:400;margin-top:4px}.bt-m{white-space:pre-line;background:#F5F8FC;border:1px solid #DCE3EE;border-radius:10px;padding:10px 14px;margin-bottom:10px;overflow-wrap:anywhere}.bt-v{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}.bt-v button{border:0;background:#FFE9B5;color:#5C3B00;border-radius:8px;padding:5px 10px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.bt-d{width:min(620px,calc(100vw - 28px))}' +
    '@media(max-width:1100px){.bt-2{grid-template-columns:minmax(0,1fr)}}@media(max-width:700px){.bt-k{grid-template-columns:1fr 1fr}.bt-t thead{display:none}.bt-t,.bt-t tbody,.bt-t tr,.bt-t td{display:block;width:100%;box-sizing:border-box}.bt-t tr{border:1px solid #DCE3EC;border-radius:12px;padding:8px;margin-bottom:10px}.bt-t td{border:0;padding:4px 6px}.bt-t .a{white-space:normal}.bt-q{flex-direction:column;align-items:flex-start}}';
  document.head.appendChild(css);
})();
