/* trial/inbox.js · صفحة «الواتساب والرد الآلي» (#/WhatsApp) = صندوق محادثات المكتب · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   قبل ربط الرقم الرسمي: محادثات أمثلة وتجارب الموظف فقط، ولا يُرسل شيء لأي عميل.
   يُحمَّل بعد jiji.js و site.js و bot.js (أنماط .bt-*) وقبل one.js (الذي يسجّل الصفحة). الصلاحية: marketing.
   الدوال: wb_page · wb_chat · wb_try · wb_send · wb_to · wb_done · wb_demo · wb_cfg_save · rec_board */
(function () {
  'use strict';
  if (window.XP_INBOX) return;
  var J = window.XP_JJ, X = window.XP_SITE, T = window.XP_TPL;
  var ST = { 'new': ['جديدة', 'u'], wait: ['بانتظار الرد', 'r'], bot: ['ردت جيجي', 'v'], open: ['مع موظف', 'u'], done: ['منتهية', 'n'] };
  var STG = ['الطلب', 'العقد في مساند', 'الفحص الطبي', 'التفييز', 'تصريح السفر', 'التذكرة', 'الوصول للمطار', 'الوصول للمكتب', 'التسليم للعميل']; /* كما تقولها جيجي للعميل */
  var DEF = { hi: 'حياك الله في شركة أصايل المنصورة للاستقدام 🌷 أنا جيجي، كيف أخدمك؟', away: 'وصلتنا رسالتك 🌷 المكتب مغلق الآن، ويرد عليك الموظف في أول الدوام.', jiji: true, stop: true, late: 10 };
  var AUTO = {
    contract: ['العقد في مساند', 'عند توثيق العقد'], visa: ['صدور التأشيرة', 'عند انتهاء مرحلة التفييز'], ticket: ['المتبقي قبل التذكرة', 'لمن عليه مبلغ باقٍ'],
    arrive: ['وصول العاملة', 'عند وصولها المطار'], offer: ['عرض جديد', 'لمن وافق على استقبال العروض فقط']
  };
  var TX = {
    contract: 'السلام عليكم {اسم العميل}، معك شركة أصايل المنصورة للاستقدام.\nتم توثيق عقد طلبك رقم #{رقم الطلب} في مساند، وننتقل الآن للفحص الطبي.',
    visa: 'السلام عليكم {اسم العميل}، معك شركة أصايل المنصورة للاستقدام.\nأبشر، صدرت تأشيرة العاملة {اسم العاملة} لطلبك رقم #{رقم الطلب}، ونبدأ الآن تصريح السفر.'
  };
  var DEMO = { cust_name: 'محمد', worker_name: 'ماري', ref: 100, cust_due: 1500 };
  var STEP = [
    ['الرقم على تطبيق واتساب للأعمال', 'تأكد أن الرقم الرئيسي مسجّل في تطبيق «واتساب للأعمال» وليس واتساب العادي.'],
    ['التأكد من بقاء التطبيق بعد الربط', 'لا تربط الرقم قبل هذه الخطوة. اسأل مزوّد الخدمة: هل يبقى التطبيق يعمل على الجوال في السعودية بعد الربط؟'],
    ['حساب أعمال في ميتا', 'يفتحه المالك بنفسه باسم الشركة.'],
    ['توثيق السجل التجاري', 'يُرفع السجل التجاري في حساب ميتا، وتراجعه ميتا.'],
    ['بطاقة الدفع', 'يضيفها المالك بنفسه في حساب ميتا. لا تكتب بياناتها في هذا البرنامج.'],
    ['اعتماد نصوص الرسائل', 'تُرسل نصوص الرسائل التلقائية إلى ميتا، وتعتمدها قبل أول إرسال.']
  ];
  var S = { d: null, o: [], err: '', busy: false, at: 0, sig: '', tab: 'box', f: '', q: '', id: null, m: {}, dr: {}, note: false, mob: false, try_: null, opts: [], when: 'now', cfg: {}, dirty: false };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on() { return /^#\/WhatsApp(?![A-Za-z])/.test(location.hash || ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else alert(m); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function riy(d) { return new Date(new Date(d).getTime() + 3 * 36e5); }
  function clock(d) { var r = riy(d), h = r.getUTCHours(), n = riy(Date.now()), k = Math.round((Date.parse(n.toISOString().slice(0, 10)) - Date.parse(r.toISOString().slice(0, 10))) / 864e5); return (k === 0 ? '' : k === 1 ? 'أمس ' : r.toISOString().slice(0, 10).split('-').reverse().join('/') + ' ') + (h % 12 || 12) + ':' + ('0' + r.getUTCMinutes()).slice(-2) + (h < 12 ? ' ص' : ' م'); }
  function mins(d) { return Math.max(0, Math.floor((Date.now() - new Date(d)) / 6e4)); }
  function dur(m) { return m < 1 ? 'أقل من دقيقة' : m < 60 ? m + ' د' : m < 1440 ? Math.floor(m / 60) + ' س' : Math.floor(m / 1440) + ' يوم'; }
  function errm(e) { var m = e && e.message || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول. سجّل دخولك من جديد.' : /[؀-ۿ]/.test(m) ? m : 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة ثانية.'; }
  function bot() { return Object.assign({}, DEF, S.d && S.d.cfg.bot); }
  function rpc(n, p) { return J.rpc(n, p || {}, token()); }

  /* ---------- البيانات ---------- */
  function load(then) {
    if (S.busy || !token()) return; S.busy = true;
    Promise.all([rpc('wb_page'), rpc('rec_board').catch(function () { return S.o; })]).then(function (R) {
      S.busy = false; S.at = Date.now(); S.err = ''; S.d = R[0]; S.o = R[1] || [];
      if (!S.d.chats.length && !S.seed) { S.seed = true; rpc('wb_demo', { p_again: false }).then(function () { load(); }, function () { paint(); }); return; }
      if (S.id && !cur()) S.id = null;
      if (!S.id && !S.mob) { var f = S.d.chats.slice().sort(byWait)[0]; if (f) S.id = f.id; }
      var g = JSON.stringify([S.d, Math.floor(Date.now() / 6e4)]); if (g !== S.sig) { S.sig = g; paint(); }
      if (S.id) msgs(S.id); if (S.try_ && S.try_ !== S.id && S.tab === 'bot') msgs(S.try_); if (typeof then === 'function') then();
    }, function (e) { S.busy = false; S.at = Date.now(); if (!S.d) { S.err = errm(e); paint(); } });
  }
  function msgs(id) {
    /* فتح المحادثة يعلّمها مقروءة، فلا تُجلب إلا وهي ظاهرة */
    if (S.tab !== 'box' && id !== S.try_) return; if (S.tab === 'box' && narrow() && !S.mob) return;
    rpc('wb_chat', { p_id: id }).then(function (m) {
      var was = JSON.stringify(S.m[id]); S.m[id] = m || []; var c = S.d.chats.filter(function (x) { return x.id === id; })[0]; if (c) c.unread = 0;
      if (JSON.stringify(S.m[id]) !== was) { thread(id); if (S.tab === 'box') list(); }
    }, function () { });
  }
  function act(fn, p, ok, done) {
    if (S.saving) return; S.saving = true; lock(true);
    rpc(fn, p).then(function (r) { S.saving = false; lock(false); if (ok) toast(ok); if (done) done(r); S.sig = ''; S.busy = false; load(); }, function (e) { S.saving = false; lock(false); toast('⚠ ' + errm(e)); });
  }
  function lock(v) { document.querySelectorAll('.ib-w [data-bsave]').forEach(function (b) { b.disabled = v; }); }
  function cur() { return S.d && S.d.chats.filter(function (c) { return c.id === S.id; })[0]; }
  function narrow() { return innerWidth <= 900; }
  function orders(ph) { var n = String(ph || '').replace(/\D/g, '').slice(-9); return n.length < 9 ? [] : S.o.filter(function (o) { return o.status !== 'cancelled' && String(o.cust_phone || '').replace(/\D/g, '').slice(-9) === n; }); }
  function stage(o) { return o.status !== 'paid' ? 'بانتظار السداد في مساند' : o.med_fail_at && (o.stage === 2 || o.stage === 3) ? 'الفحص الطبي · لم تجتز، وننتظر اختيار البديلة' : +o.stage >= 9 ? 'تم تسليم العاملة' : STG[+o.stage] || 'قيد الإجراء'; }
  function late(c) { return c.st === 'wait' && c.wait_at && mins(c.wait_at) >= bot().late; }

  /* ---------- رد جيجي كما يصل في الواتساب ---------- */
  function plain(h) {
    var d = document.createElement('div'), o = []; d.innerHTML = h;
    d.querySelectorAll('[data-z12q]').forEach(function (b) { o.push(b.dataset.z12q); b.replaceWith(document.createTextNode('\n' + o.length + '. ' + b.dataset.z12q)); });
    d.querySelectorAll('a[href^="#/"]').forEach(function (a) { a.textContent = a.textContent + ': ' + location.origin + '/' + a.getAttribute('href'); });
    return { t: J.toText(d.innerHTML), o: o };
  }
  function ask(q) {
    return new Promise(function (ok) {
      if (!window.XP_JJASK) return ok('');
      var r; window.XP_JJCAP = function (v) { r = v; };
      try { window.XP_JJASK(q); } catch (e) { r = ''; } finally { window.XP_JJCAP = null; }
      Promise.resolve(r).then(function (v) { ok(v || ''); }, function () { ok(''); });
    });
  }
  function track(ph, info) {
    if (info) return 'طلبك في مرحلة: ' + info.s + ' 🌷';
    var L = orders(ph); if (!L.length) return '';
    return L.slice(0, 3).map(function (o) { return 'طلبك رقم #' + o.ref + (o.worker_name ? ' (العاملة ' + o.worker_name + ')' : '') + '\nالمرحلة الحالية: ' + stage(o); }).join('\n\n');
  }
  function isTrack(n) { return /(وين|فين|متى|كم باقي|مرحله|حاله|وش صار|ايش صار|تتبع|اخر).*(طلبي|الطلب|عاملتي|العامله|شغالتي|معاملتي)|(طلبي|عاملتي).*(وين|وصل)/.test(n); }
  /* أوقات الدوام من «معلومات الشركة»: إن كُتبت بصيغة لا تُقرأ يُعتبر الوقت داخل الدوام */
  function inside() {
    if (S.when !== 'now') return S.when === 'in';
    var r = riy(Date.now()), m = r.getUTCHours() * 60 + r.getUTCMinutes(), h = X.h, any = false, ok = false;
    [['am', 0], ['pm', 720]].forEach(function (p) {
      var t = String(h(p[0]) || '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).match(/(\d{1,2})(?::(\d\d))?\D+?(\d{1,2})(?::(\d\d))?/); if (!t) return; any = true;
      function v(a, b) { a = +a; return (p[1] && a < 12 ? a + 12 : a) * 60 + (+b || 0); }
      var a = v(t[1], t[2]), b = v(t[3], t[4]); if (b <= a) b += 720; if (m >= a && m < b) ok = true;
    });
    return ok || !any;
  }
  function reply(text, c) {
    var b = bot(), n = J.norm(text), first = !c, parts = first ? [b.hi] : [], human = false;
    if (c && !c.bot) return Promise.resolve({ t: '', h: true }); /* الموظف مستلم المحادثة */
    if (/^[1-3١-٣]$/.test(text.trim()) && S.opts.length) { var i = '123'.indexOf(text.trim()); if (i < 0) i = '١٢٣'.indexOf(text.trim()); if (S.opts[i]) text = S.opts[i]; n = J.norm(text); }
    S.opts = [];
    function end() { if (human && !inside()) parts.push(b.away); return { t: parts.filter(Boolean).join('\n\n'), h: human }; }
    if (!b.jiji) { human = true; return Promise.resolve(end()); }
    if (first && /^(السلام|سلام|مرحبا|هلا|اهلا|صباح|مساء|هاي)/.test(n) && n.length < 30) return Promise.resolve(end());
    if (isTrack(n)) {
      var t = track(c ? c.ph : S.ph, c && c.info);
      if (t) parts.push(t); else { parts.push('ما لقيت طلبًا مسجّلًا على رقم جوالك 🌷 أحوّلك لموظف يساعدك.'); human = true; }
      return Promise.resolve(end());
    }
    return ask(text).then(function (h) {
      if (!h || /data-jjcall/.test(h)) { human = true; parts.push(/^ما قدرت/.test(h) || !h ? 'ما قدرت أفهم سؤالك 🌷 أحوّلك لموظف يخدمك.' : 'أبشر 🌷 أحوّلك لموظف يخدمك.'); return end(); }
      var p = plain(h); S.opts = p.o; parts.push(p.t + (p.o.length ? '\nاكتب رقم السؤال.' : '')); return end();
    });
  }

  /* ---------- الرسم: المحادثات ---------- */
  function chip(t, c) { return '<span class="bt-c ' + c + '">' + t + '</span>'; }
  function stc(c) { return c.st === 'wait' ? chip('بانتظار الرد' + (c.wait_at ? ' ' + dur(mins(c.wait_at)) : ''), late(c) ? 'r' : 'o') : chip(ST[c.st][0], ST[c.st][1]); }
  function match(c) {
    if (S.f === 'mine' ? c.who !== S.d.me : S.f && c.st !== S.f) return false;
    var q = J.norm(S.q); return !q || J.norm(c.name + ' ' + c.ph + ' ' + (c.who || '')).indexOf(q) >= 0;
  }
  /* من ينتظر أولًا، والأقدم انتظارًا في الأعلى */
  function byWait (a, b) { return (b.st === 'wait') - (a.st === 'wait') || (a.st === 'wait' ? new Date(a.wait_at) - new Date(b.wait_at) : new Date(b.last_at) - new Date(a.last_at)); }
  function items() {
    var L = S.d.chats.filter(match).sort(byWait);
    return L.length ? L.map(function (c) {
      return '<button type="button" class="ib-i" data-ic="' + c.id + '"' + (c.id === S.id ? ' aria-current="true"' : '') + '><span class="r"><b>' + esc(c.name) + '</b><small>' + clock(c.last_at) + '</small></span><span class="x">' + (c.last ? (c.last.d === 'in' ? '' : c.last.d === 'bot' ? 'جيجي: ' : 'أنتم: ') + esc(c.last.b) : '') + '</span><span class="r"><span>' + stc(c) + (c.who ? ' <small>' + esc(c.who) + '</small>' : '') + '</span>' + (c.unread ? '<i aria-label="' + c.unread + ' غير مقروءة">' + c.unread + '</i>' : '') + '</span></button>';
    }).join('') : '<div class="bt-n">لا توجد محادثات هنا</div>';
  }
  function list() { var e = document.querySelector('.ib-l'); if (e) { var y = e.scrollTop; e.innerHTML = items(); e.scrollTop = y; } }
  function bub(m) {
    if (m.d === 'sys') return '<div class="ib-y">' + esc(m.b) + ' · ' + clock(m.at) + '</div>';
    if (m.d === 'note') return '<div class="ib-n"><small>🔒 ملاحظة داخلية · ' + esc(m.by) + ' · ' + clock(m.at) + '</small>' + esc(m.b) + '</div>';
    return '<div class="ib-b ' + m.d + '">' + (m.d === 'in' ? '' : '<small>' + esc(m.by || '') + (m.d === 'bot' ? ' · رد آلي' : '') + '</small>') + esc(m.b) + '<small>' + clock(m.at) + (m.s ? ' · ' + esc(m.s) : '') + '</small></div>';
  }
  function thread(id) {
    document.querySelectorAll('[data-th="' + id + '"]').forEach(function (e) {
      var low = e.scrollHeight - e.scrollTop - e.clientHeight < 80 || !e.dataset.ok; e.innerHTML = S.m[id] ? S.m[id].map(bub).join('') : '<div class="bt-n">جارٍ التحميل…</div>'; e.dataset.ok = 1; if (low) e.scrollTop = e.scrollHeight;
    });
  }
  function side(c) {
    var L = orders(c.ph), h = '<h3>بيانات العميل</h3><dl><dt>الجوال</dt><dd><bdi dir="ltr">' + esc(c.ph || 'لم يُكتب') + '</bdi></dd>';
    if (c.info) h += '<dt>الطلب</dt><dd>' + esc(c.info.t) + '</dd><dt>المرحلة</dt><dd>' + chip(esc(c.info.s), 'u') + '</dd><dt>المتبقي عليه</dt><dd><b>' + (+c.info.d > 0 ? money(c.info.d) + ' ر.س' : 'لا يوجد') + '</b></dd>';
    h += '</dl>';
    if (!c.info) h += L.length ? L.slice(0, 3).map(function (o) {
      return '<dl class="o"><dt>طلب #' + o.ref + '</dt><dd>' + esc(o.worker_name || '') + '</dd><dt>المرحلة</dt><dd>' + chip(esc(stage(o)), 'u') + '</dd><dt>المتبقي عليه</dt><dd><b>' + (+o.cust_due > 0 ? money(o.cust_due) + ' ر.س' : 'لا يوجد') + '</b></dd></dl><a class="bt-b l" href="#/' + (o.status === 'paid' ? 'RecFlow' : 'RecOrders') + '" data-ior="' + o.ref + '" data-iof="' + (+o.stage >= 9 ? 'done' : 'act') + '">فتح الطلب</a>';
    }).join('') : '<p>لا يوجد طلب على هذا الرقم</p>';
    var P = S.d.staff, mine = c.who === S.d.me;
    h += '<h3>الموظف المسؤول</h3><p>' + (c.who ? '<b>' + esc(c.who) + '</b>' : 'لم يستلمها أحد') + '</p>' + (mine ? '' : '<button type="button" class="bt-b" data-bsave data-ito="">أنا أستلمها</button>');
    h += P.length ? '<label>تحويل إلى<select data-isel="1"><option value="">اختر الموظف</option>' + P.filter(function (p) { return p.name !== c.who; }).map(function (p) { return '<option value="' + esc(p.name) + '">' + esc(p.name + (p.spec ? ' · ' + p.spec : '')) + '</option>'; }).join('') + '</select></label>' : '<p>للتحويل أضف الموظفين وتخصصاتهم في <a href="#/AdsAdmin">موظفو التواصل</a></p>';
    return h;
  }
  function comp(c) {
    var left = c.in_at ? 1440 - mins(c.in_at) : 0, open = left > 0, k = S.note ? 'n' : 'm';
    return '<form class="ib-c' + (S.note ? ' nt' : '') + '" data-if="1"><div class="ib-q"><button type="button" data-inote="" aria-pressed="' + !S.note + '">رد للعميل</button><button type="button" data-inote="1" aria-pressed="' + S.note + '">🔒 ملاحظة داخلية</button></div>' +
      (S.note || open ? (S.note ? '' : '<div class="ib-q s"><span>رد سريع:</span><button type="button" data-iq="كم سعر الاستقدام؟">أسعار الاستقدام</button><button type="button" data-iq="وين موقعكم؟ ووش أرقامكم؟">الموقع</button><button type="button" data-iq="@">مرحلة الطلب</button></div>') +
        '<div class="ib-s"><textarea name="t" rows="2" maxlength="2000" aria-label="' + (S.note ? 'الملاحظة' : 'الرد') + '" placeholder="' + (S.note ? 'يراها الموظفون فقط' : 'اكتب ردك') + '">' + esc((S.dr[c.id] || {})[k] || '') + '</textarea><button type="submit" class="bt-b' + (S.note ? '' : ' g') + '" data-bsave>' + (S.note ? 'حفظ' : 'إرسال') + '</button></div>' : '') +
      (S.note ? '' : '<p>' + (open ? 'باقي ' + (left < 60 ? left + ' د' : Math.floor(left / 60) + ' س') + ' للرد المباشر · يُحفظ الرد هنا ولا يُرسل حتى يُربط الرقم' : 'انتهت 24 ساعة من آخر رسالة للعميل. واتساب لا يسمح بالرد المباشر حتى يراسلكم مرة ثانية.') + '</p>') + '</form>';
  }
  function chat() {
    var c = cur(); if (!c) return '<div class="bt-n">اختر محادثة من القائمة</div>';
    return '<div class="ib-h"><button type="button" class="bt-b l ib-bk" data-iback="1">→ المحادثات</button><div><b>' + esc(c.name) + '</b> ' + chip(c.src === 'try' ? 'تجربة' : 'مثال', 'n') + '</div><button type="button" class="bt-b l" data-bsave data-idone="' + (c.st === 'done' ? '' : 1) + '">' + (c.st === 'done' ? 'إعادة فتح' : 'إنهاء المحادثة') + '</button></div><div class="ib-t" data-th="' + c.id + '" tabindex="0" role="log" aria-label="الرسائل"></div>' + comp(c);
  }
  function box() {
    var C = S.d.chats; function n(k) { return C.filter(function (c) { return k === 'mine' ? c.who === S.d.me : !k || c.st === k; }).length; }
    return '<div class="ib-g' + (S.mob ? ' op' : '') + '"><section class="bt-p ib-a"><input type="search" class="bt-s" data-is="1" placeholder="الاسم أو الجوال" aria-label="بحث في المحادثات" value="' + esc(S.q) + '"><select data-ifl="1" aria-label="عرض">' + [['', 'كل المحادثات'], ['wait', 'بانتظار الرد'], ['mine', 'محادثاتي'], ['bot', 'ردت جيجي'], ['open', 'مع موظف'], ['done', 'منتهية']].map(function (o) { return '<option value="' + o[0] + '"' + (S.f === o[0] ? ' selected' : '') + '>' + o[1] + ' (' + n(o[0]) + ')</option>'; }).join('') + '</select><div class="ib-l">' + items() + '</div><button type="button" class="bt-b l" data-bsave data-iagain="1">إعادة الأمثلة من جديد</button></section>' +
      '<section class="bt-p ib-m">' + chat() + '</section><aside class="bt-p ib-d">' + (cur() ? side(cur()) : '') + '</aside></div>';
  }

  /* ---------- الرد الآلي والتجربة ---------- */
  function draft(k, d) { return S.cfg[k] || (S.cfg[k] = Object.assign({}, d, S.d.cfg[k])); }
  function ck(n, v, t, s) { return '<label class="ib-k"><input type="checkbox" name="' + n + '"' + (v ? ' checked' : '') + '><span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></label>'; }
  function robot() {
    var b = draft('bot', DEF), c = S.d.chats.filter(function (x) { return x.id === S.try_; })[0];
    return '<div class="bt-2"><form class="bt-p ib-f" data-icf="bot"><h2>🤖 الرد الآلي</h2><label>رسالة الترحيب<textarea name="hi" rows="3" maxlength="600">' + esc(b.hi) + '</textarea></label><label>خارج الدوام<textarea name="away" rows="3" maxlength="600">' + esc(b.away) + '</textarea></label><p>الدوام: ' + X.h('am') + ' · ' + X.h('pm') + ' · يتغير من <a href="#/AdsAdmin">معلومات الشركة</a></p>' +
      ck('jiji', b.jiji, 'جيجي ترد على الأسئلة المعروفة', 'من نفس ردودها في «الواتساب الذكي وجيجي»') + ck('stop', b.stop, 'تتوقف إذا طلب العميل موظفًا أو لم تفهمه', 'ولا ترد في المحادثة حتى تُنهيها') +
      '<label>تنبيه أحمر إذا تأخر الرد (بالدقائق)<input name="late" inputmode="numeric" maxlength="3" value="' + esc(b.late) + '"></label><button type="submit" class="bt-b" data-bsave>حفظ</button></form>' +
      '<section class="bt-p hot"><div class="bt-h"><div><h2>💬 جرّب المحادثة</h2><p>اكتب كأنك العميل وشاهد رد جيجي · لا يُرسل شيء</p></div><button type="button" class="bt-b l" data-itn="1">تجربة جديدة</button></div><div class="ib-tr"><label>الوقت<select data-iw="1">' + [['now', 'الآن (' + (S.when === 'now' ? inside() ? 'داخل الدوام' : 'خارج الدوام' : 'الوقت الفعلي') + ')'], ['in', 'داخل الدوام'], ['out', 'خارج الدوام']].map(function (o) { return '<option value="' + o[0] + '"' + (S.when === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><label>جوال العميل (اختياري)<input data-iph="1" inputmode="tel" dir="ltr" maxlength="20" placeholder="05xxxxxxxx" value="' + esc(c ? c.ph : S.ph || '') + '"' + (c ? ' disabled' : '') + '></label></div><p>اكتب جوال عميل مسجّل لترى رد «وين وصل طلبي؟» بمرحلة طلبه</p>' +
      '<div class="ib-t ph" ' + (c ? 'data-th="' + c.id + '"' : '') + ' tabindex="0" role="log" aria-label="محادثة التجربة">' + (c ? '' : '<div class="bt-n">ابدأ بأي سؤال، مثل: كم سعر الاستقدام؟</div>') + '</div><form class="ib-s" data-itf="1"><input name="t" maxlength="1000" autocomplete="off" aria-label="رسالة العميل" placeholder="رسالة العميل" value="' + esc(S.tt || '') + '"><button type="submit" class="bt-b g" data-bsave>إرسال</button></form>' + (c && c.st === 'wait' ? '<p>' + chip('بانتظار موظف', 'o') + ' تجدها الآن في تبويب المحادثات</p>' : '') + '</section></div>';
  }

  /* ---------- الرسائل التلقائية · الربط · التقرير ---------- */
  function auto() {
    var a = draft('auto', { cap: 100 });
    return '<form class="bt-p ib-f" data-icf="auto"><div class="bt-h"><div><h2>📨 الرسائل التلقائية</h2><p>اختر من الآن ما تريده. لا تخرج أي رسالة حتى يُربط الرقم الرسمي.</p></div>' + chip('متوقفة حتى الربط', 'o') + '</div>' + Object.keys(AUTO).map(function (k) {
      var t = 't_' + k, own = TX[k], v = own ? a[t] || own : '';
      return '<div class="ib-r">' + ck(k, a[k], AUTO[k][0], AUTO[k][1]) + (own ? '<details' + (S.op === k ? ' open' : '') + ' data-idt="' + k + '"><summary>نص الرسالة</summary><textarea name="' + t + '" rows="4" maxlength="1000" aria-label="نص رسالة ' + AUTO[k][0] + '">' + esc(v) + '</textarea><small>كما تصل للعميل</small><div class="bt-m" data-ipv="' + t + '">' + esc(T.fill(v, DEMO)) + '</div></details>' : k === 'offer' ? '<p>نصها من عروضك السارية في <a href="#/AdsAdmin">الإعلانات والعروض</a></p>' : '<p>نصها من <a href="#/WhatsBot">قوالب رسائل الواتساب</a></p>') + '</div>';
    }).join('') + '<label>الحد الشهري للتكلفة (ر.س)<input name="cap" inputmode="numeric" maxlength="6" value="' + esc(a.cap) + '"></label><p>عند الوصول للحد تتوقف الرسائل التلقائية فقط، ويبقى رد الموظف يعمل.</p><button type="submit" class="bt-b" data-bsave>حفظ</button></form>';
  }
  function link() {
    var L = S.d.cfg.link || {}, n = STEP.filter(function (s, i) { return L[i + 1]; }).length;
    return '<section class="bt-p"><div class="bt-h"><div><h2>🔗 خطوات الربط</h2><p>علّم كل خطوة عند انتهائها. العلامات للمتابعة فقط ولا تربط الرقم.</p></div>' + chip(n + ' من 6', n === 6 ? 'v' : 'u') + '</div><ol class="ib-o">' + STEP.map(function (s, i) {
      var d = L[i + 1]; return '<li' + (d ? ' class="k"' : '') + '><div><b>' + s[0] + (i === 0 ? ' <bdi dir="ltr">' + esc(X.ph()) + '</bdi>' : '') + '</b><p>' + s[1] + '</p>' + (d ? '<small>✓ ' + esc(d.by) + ' · ' + clock(d.at) + '</small>' : '') + '</div><button type="button" class="bt-b' + (d ? ' l' : '') + '" data-bsave data-ist="' + (i + 1) + '">' + (d ? 'تراجع' : 'انتهت') + '</button></li>';
    }).join('') + '</ol>' + (n === 6 ? '<p><b>اكتملت الخطوات.</b> بقي الربط البرمجي مع المبرمج.</p>' : '') + '</section>';
  }
  function report() {
    var r = S.d.rep, over = Math.max(0, r.sent - 1000), w = S.d.chats.filter(function (c) { return c.st === 'wait'; }).length; function t(s) { return s == null ? '—' : s < 60 ? 'أقل من دقيقة' : Math.round(s / 60) + ' د'; }
    function k(l, v, c) { return '<div><small>' + l + '</small><strong class="' + (c || '') + '">' + v + '</strong></div>'; }
    function tb(h1, h2, h3, L) { return L.length ? '<table class="bt-t ib-x"><thead><tr><th>' + h1 + '</th><th>' + h2 + '</th>' + (h3 ? '<th>' + h3 + '</th>' : '') + '</tr></thead><tbody>' + L.join('') + '</tbody></table>' : '<div class="bt-n">لا توجد بيانات هذا الشهر</div>'; }
    return '<p class="ib-z">' + chip('ليست أرقامًا حقيقية', 'o') + ' محسوبة من الأمثلة والتجارب في هذه الصفحة، وتصير حقيقية بعد الربط</p><div class="bt-k">' + k('محادثات هذا الشهر', r.chats) + k('انتهت بجيجي وحدها', r.bot, 'v') + k('متوسط رد الموظف', t(r.avg)) + k('بانتظار الرد الآن', w, w ? 'r' : '') + '</div>' +
      '<div class="bt-2"><section class="bt-p"><h2>❓ أكثر رسائل العملاء</h2>' + tb('الرسالة', 'العدد', '', r.q.map(function (x) { return '<tr><td>' + esc(x.q) + '</td><td>' + x.n + '</td></tr>'; })) + '</section><div><section class="bt-p"><h2>👥 رد الموظفين</h2>' + tb('الموظف', 'محادثات', 'متوسط الرد', r.who.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td>' + x.c + '</td><td>' + t(x.a) + '</td></tr>'; })) + '</section><section class="bt-p"><h2>💰 تقدير التكلفة</h2><p>الردود هذا الشهر: <b>' + r.sent + '</b> · التكلفة التقديرية: <b>' + money(Math.round(over * 4) / 100) + ' ر.س</b></p><p>أول 1,000 رد شهريًا مجاني، ثم نحو 4 هللات للرد. أسعار ديسمبر 2026 التقريبية وقد تتغير، ولا تشمل الرسائل التلقائية.</p></section></div></div>';
  }

  /* ---------- الصفحة ---------- */
  function html() {
    var h = '<i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>الواتساب والرد الآلي</h1><p class="mut">صندوق محادثات المكتب: رسائل العملاء وردود جيجي والموظفين في مكان واحد</p></div></header>';
    if (!S.d) return h + '<section class="bt-p bt-n"' + (S.err ? ' role="alert"' : '') + '>' + (S.err ? esc(S.err) : 'جارٍ تجهيز البيانات…') + '</section>';
    var w = S.d.chats.filter(function (c) { return c.st === 'wait'; }).length;
    function tb(k, t, c) { return '<button type="button" role="tab" aria-selected="' + (S.tab === k) + '" data-itab="' + k + '">' + t + (c ? ' <b>' + c + '</b>' : '') + '</button>'; }
    return h + '<div class="ib-al">🧪 الرقم الرسمي لم يُربط بعد: المحادثات هنا أمثلة وتجارب، ولا يُرسل شيء لأي عميل.</div><div class="bt-tabs" role="tablist">' + tb('box', 'المحادثات', w) + tb('bot', 'الرد الآلي') + tb('auto', 'الرسائل التلقائية') + tb('rep', 'التقرير') + tb('link', 'الربط') + '</div>' + ({ box: box, bot: robot, auto: auto, rep: report, link: link }[S.tab])();
  }
  /* لا تُعاد الصفحة والموظف يكتب فيها، إلا قائمة المحادثات والرسائل */
  function paint(force) {
    var el = document.querySelector('.ib-w'); if (!on() || !el) return;
    var a = document.activeElement; if (!force && a && el.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { S.sig = ''; if (S.tab === 'box') list(); return; }
    var l = el.querySelector('.ib-l'), y = l ? l.scrollTop : 0; el.innerHTML = html(); l = el.querySelector('.ib-l'); if (l) l.scrollTop = y; after();
  }
  function after() { if (S.tab === 'box' && S.id) thread(S.id); if (S.tab === 'bot' && S.try_) thread(S.try_); }
  function free() { if (!S.dirty || confirm('لم تحفظ التعديلات. الخروج بدون حفظ؟')) { S.dirty = false; S.cfg = {}; return true; } return false; }
  window.XP_INBOX = { t: 'الواتساب والرد الآلي', r: function () { if (Date.now() - S.at > 3000) setTimeout(load, 0); setTimeout(after, 0); return '<div class="bt-w ib-w">' + html() + '</div>'; } };
  setInterval(function () { if (on() && !document.hidden && !S.saving) load(); }, 15000);

  function focus(s) { var e = document.querySelector(s); if (e) { e.focus(); if (e.setSelectionRange) e.setSelectionRange(e.value.length, e.value.length); } }
  function put(t) { var e = document.querySelector('[data-if] textarea'), c = cur(); if (!e || !c) return; e.value = t; (S.dr[c.id] = S.dr[c.id] || {}).m = t; focus('[data-if] textarea'); }
  function moved(fn) { var i = document.activeElement; if (i && i.blur) i.blur(); fn(); }

  document.addEventListener('click', function (e) {
    var r = e.target.closest && e.target.closest('[data-ior]'); if (r && window.XP_Z19F) { window.XP_Z19F(r.dataset.iof, r.dataset.ior); return; }
    var b = e.target.closest && e.target.closest('.ib-w button'); if (!b || b.disabled) return; var d = b.dataset, c = cur();
    if (d.itab) { if (d.itab === S.tab || !free()) return; S.tab = d.itab; paint(true); if (S.tab === 'box' && S.id) msgs(S.id); if (S.tab === 'bot' && S.try_) msgs(S.try_); }
    else if (d.ic) { S.id = +d.ic; S.mob = true; S.note = false; paint(true); msgs(S.id); if (narrow()) document.querySelector('.ib-m').scrollIntoView({ block: 'end' }); }
    else if (d.iback) { S.mob = false; paint(true); }
    else if (d.inote != null) { S.note = !!d.inote; paint(true); focus('[data-if] textarea'); }
    else if (d.iq) {
      if (d.iq === '@') { var t = c && track(c.ph, c.info); if (t) put(t); else toast('لا يوجد طلب على رقم هذا العميل'); }
      else ask(d.iq).then(function (h) { var p = plain(h); if (p.t) put(p.t); else toast('⚠ تعذّر تجهيز الرد'); });
    }
    else if (d.ito != null) act('wb_to', { p_id: c.id, p_who: '' }, '✅ استلمت المحادثة', function () { moved(function () { }); });
    else if (d.idone != null) act('wb_done', { p_id: c.id, p_done: !!d.idone }, d.idone ? '✅ انتهت المحادثة' : '✅ أُعيد فتح المحادثة', function () { moved(function () { }); });
    else if (d.iagain) { if (confirm('إعادة الأمثلة من جديد؟ تُحذف الأمثلة وكل المحادثات التجريبية لجميع الموظفين.')) act('wb_demo', { p_again: true }, '✅ رجعت الأمثلة', function () { S.id = S.try_ = null; S.m = {}; S.dr = {}; S.mob = false; }); }
    else if (d.itn) { S.try_ = null; S.opts = []; S.tt = ''; S.ph = ''; paint(true); focus('[data-itf] input'); }
    else if (d.ist) act('wb_cfg_save', { p_k: 'link', p: { i: +d.ist, on: !(S.d.cfg.link || {})[d.ist] } }, '✅ تم الحفظ', function () { moved(function () { }); });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.closest || !f.closest('.ib-w')) return; e.preventDefault(); var v;
    if (f.dataset.if) {
      var c = cur(), n = S.note; v = f.t.value.trim(); if (!v) return toast('⚠ ' + (n ? 'اكتب الملاحظة' : 'اكتب الرد'));
      act('wb_send', { p_id: c.id, p_text: v, p_note: n }, n ? '✅ حُفظت الملاحظة' : '', function () { if (S.dr[c.id]) S.dr[c.id][n ? 'n' : 'm'] = ''; paint(true); focus('[data-if] textarea'); msgs(c.id); });
    } else if (f.dataset.itf) {
      v = f.t.value.trim(); if (!v) return toast('⚠ اكتب رسالة العميل'); if (S.saving) return;
      if (S.dirty) return toast('⚠ احفظ إعدادات الرد الآلي أولًا ثم جرّب');
      var t = S.d.chats.filter(function (x) { return x.id === S.try_; })[0] || null, stop = bot().stop; lock(true);
      reply(v, t).then(function (r) {
        act('wb_try', { p_id: t ? t.id : null, p_ph: S.ph || '', p_text: v, p_bot: r.t, p_human: r.h, p_stop: stop }, '', function (id) { S.try_ = +id; S.tt = ''; S.sig = ''; S.busy = false; load(function () { paint(true); msgs(S.try_); focus('[data-itf] input'); }); });
      });
    } else if (f.dataset.icf) {
      var p = {}; [].forEach.call(f.elements, function (x) { if (x.name) p[x.name] = x.type === 'checkbox' ? x.checked : x.value.replace(/\r/g, '').trim(); });
      if (f.dataset.icf === 'auto') Object.keys(TX).forEach(function (k) { if (p['t_' + k] === TX[k]) p['t_' + k] = ''; });
      act('wb_cfg_save', { p_k: f.dataset.icf, p: p }, '✅ تم الحفظ', function () { S.dirty = false; S.cfg = {}; moved(function () { }); });
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset || {}; if (!t.closest || !t.closest('.ib-w')) return;
    if (d.ifl) { S.f = t.value; list(); }
    else if (d.iw) { S.when = t.value; paint(true); }
    else if (d.isel && t.value) { var w = t.value; act('wb_to', { p_id: S.id, p_who: w }, '✅ حُوّلت المحادثة إلى ' + w, function () { moved(function () { }); }); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target, d = t.dataset || {}, f = t.closest && t.closest('.ib-w form'); if (!t.closest || !t.closest('.ib-w')) return;
    if (d.is) { S.q = t.value; list(); } else if (d.iph) S.ph = t.value;
    if (!f) return;
    if (f.dataset.if) (S.dr[S.id] = S.dr[S.id] || {})[S.note ? 'n' : 'm'] = t.value;
    else if (f.dataset.itf) S.tt = t.value;
    else if (f.dataset.icf && t.name) { S.dirty = true; S.cfg[f.dataset.icf][t.name] = t.type === 'checkbox' ? t.checked : t.value; var v = f.querySelector('[data-ipv="' + t.name + '"]'); if (v) v.textContent = T.fill(t.value, DEMO); }
  });
  document.addEventListener('toggle', function (e) { if (e.target.dataset && e.target.dataset.idt && e.target.open) S.op = e.target.dataset.idt; }, true);
  document.addEventListener('keydown', function (e) { /* إدخال يرسل، ومع Shift سطر جديد · على الجوال الزر فقط */
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !narrow() && e.target.closest && e.target.closest('[data-if] textarea')) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  window.addEventListener('beforeunload', function (e) { if (S.dirty && on()) e.preventDefault(); });

  var css = document.createElement('style');
  css.textContent = '.ib-al{background:#FFF6DF;border:1px solid #E3B24C;color:#5C3B00;border-radius:12px;padding:10px 14px;margin:8px 0 12px}.bt-c.n{background:#E9EDF3;color:#42526A}.ib-w .bt-c{white-space:nowrap}.ib-w a:not(.bt-b){color:#1E5BB8}.ib-w [data-itab]{white-space:nowrap}' +
    '.ib-g{display:grid;grid-template-columns:minmax(230px,290px) minmax(0,1fr) 230px;gap:14px;align-items:stretch}.ib-g>*{margin:0;min-width:0}.ib-a{display:flex;flex-direction:column;gap:8px;padding:12px}.ib-a select{width:100%}.ib-l{flex:1;overflow-y:auto;max-height:560px;margin:0 -12px;border-block:1px solid #E8EDF4}' +
    '.ib-i{display:block;width:100%;border:0;border-bottom:1px solid #E8EDF4;background:#fff;color:#0B1F3A;font:inherit;text-align:start;padding:10px 14px;cursor:pointer}.ib-i:hover{background:#F5F8FC}.ib-i[aria-current]{background:#E7EEF9}.ib-i .r{display:flex;justify-content:space-between;align-items:center;gap:8px}.ib-i .x{display:block;color:#4A5A70;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:2px 0 6px}.ib-i small{color:#4A5A70;font-size:12.5px}.ib-i i{font-style:normal;background:#177A47;color:#fff;border-radius:999px;min-width:22px;text-align:center;font-size:12.5px;font-weight:700;padding:1px 6px;box-sizing:border-box}' +
    '.ib-m{display:flex;flex-direction:column;padding:0;overflow:hidden}.ib-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid #E8EDF4}.ib-bk{display:none}.ib-t{flex:1;min-height:360px;max-height:480px;overflow-y:auto;padding:14px;background:#F1F4F8;display:flex;flex-direction:column;gap:8px}.ib-t.ph{border:1px solid #DCE3EC;border-radius:12px;min-height:320px;max-height:420px;margin-bottom:10px}' +
    '.ib-b{max-width:82%;border-radius:14px;padding:8px 12px;white-space:pre-line;overflow-wrap:anywhere;align-self:flex-start;background:#fff;border:1px solid #DCE3EC}.ib-b.bot,.ib-b.out{align-self:flex-end;background:#DFF5E6;border-color:#BFE5CC}.ib-b small,.ib-n small{display:block;color:#42526A;font-size:12.5px}.ib-y{align-self:center;text-align:center;color:#42526A;font-size:13px;background:#E3E9F1;border-radius:999px;padding:3px 12px}.ib-n{background:#FFF1CF;color:#5C3B00;border-radius:10px;padding:8px 12px;white-space:pre-line;overflow-wrap:anywhere}.ib-n small{color:#6B4700}' +
    '.ib-c{padding:10px 14px;border-top:1px solid #E8EDF4}.ib-c.nt{background:#FFF9EA}.ib-c p{margin:6px 0 0;font-size:13px}.ib-q{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.ib-q button{border:1.5px solid #B9C5D6;background:#fff;color:#0B1F3A;border-radius:999px;padding:5px 12px;font:inherit;font-size:14px;cursor:pointer}.ib-q [aria-pressed=true]{background:#0E2747;color:#fff;border-color:#0E2747}.ib-s{display:flex;gap:8px;align-items:flex-end}.ib-s textarea,.ib-s input{flex:1;min-width:0}.ib-w textarea,.ib-w input:not([type=checkbox]){font:inherit;color:#0B1F3A;background:#fff;border:1.5px solid #B9C5D6;border-radius:10px;padding:9px 12px;box-sizing:border-box;max-width:100%;resize:vertical}.ib-w input:disabled{background:#F1F4F8;color:#42526A}' +
    '.ib-d{padding:14px}.ib-d h3{margin:0 0 8px}.ib-d h3:not(:first-child){margin-top:18px}.ib-d dl{margin:0 0 8px}.ib-d dl.o{border-top:1px solid #E8EDF4;padding-top:8px}.ib-d dt{color:#4A5A70;font-size:13px}.ib-d dd{margin:0 0 8px;overflow-wrap:anywhere}.ib-d .bt-c{white-space:normal}.ib-d label{display:block;margin-top:10px;font-size:14px}.ib-d select{width:100%;margin-top:4px}' +
    '.ib-f>label:not(.ib-k),.ib-tr label{display:block;font-weight:700;margin-bottom:12px}.ib-f textarea{display:block;width:100%;margin-top:4px;font-weight:400}.ib-f>label>input:not([type=checkbox]){display:block;width:130px;margin-top:4px;font-weight:400}.ib-k{display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;cursor:pointer}.ib-k input{width:20px;height:20px;min-height:0;margin:3px 0 0;flex:none}.ib-k small{display:block;color:#4A5A70;font-size:13.5px}.ib-tr{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ib-tr select,.ib-tr input{display:block;width:100%;margin-top:4px;font-weight:400}' +
    '.ib-r{border-bottom:1px solid #E8EDF4;padding:12px 0 4px}.ib-r:last-of-type{margin-bottom:14px}.ib-r p,.ib-r details{margin:0 30px 10px}.ib-r summary{cursor:pointer;color:#1E5BB8;font-weight:700}.ib-r small{color:#4A5A70}.ib-o{list-style:none;margin:0;padding:0;counter-reset:a}.ib-o li{counter-increment:a;display:flex;justify-content:space-between;align-items:center;gap:14px;border-bottom:1px solid #E8EDF4;padding:12px 0}.ib-o li>div{position:relative;padding-inline-start:44px;min-width:0}.ib-o li>div:before{content:counter(a);position:absolute;inset-inline-start:0;top:0;width:30px;height:30px;line-height:30px;border-radius:50%;background:#E7EEF9;color:#1E4A8C;text-align:center;font-weight:700}.ib-o .k>div:before{content:"✓";background:#177A47;color:#fff}.ib-o p{margin:2px 0}.ib-o small{color:#14653B}.ib-z{margin:0 0 12px;color:#4A5A70}' +
    '@media(max-width:1280px){.ib-g{grid-template-columns:minmax(210px,260px) minmax(0,1fr)}.ib-d{grid-column:1/-1}}@media(max-width:900px){.ib-g{grid-template-columns:minmax(0,1fr)}.ib-g .ib-m,.ib-g .ib-d,.ib-g.op .ib-a{display:none}.ib-g.op .ib-m{display:flex}.ib-g.op .ib-d{display:block}.ib-bk{display:inline-block}.ib-t{max-height:52dvh;min-height:260px}.ib-l{max-height:none}}@media(max-width:700px){.ib-w .bt-tabs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px}.ib-tr{grid-template-columns:1fr}.ib-o li{flex-direction:column;align-items:flex-start}.bt-t.ib-x thead{display:none}.bt-t.ib-x tr{display:flex;justify-content:space-between}.bt-t.ib-x td{width:auto}}';
  document.head.appendChild(css);
})();
