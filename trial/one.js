/* trial/one.js · واجهة واحدة للبرنامج (طلب علي 14/12/2026) · الموقع التجريبي فقط حتى يُعتمد.
   1) الصفحات الوهمية والمكررة أُلغيت: تُحذف من القائمة، ومن يفتح رابطها القديم ينتقل إلى لوحة التحكم.
      محتواها القديم يُحذف من ملفات b و c بواسطة tools/strip-old.py (يستدعيه make-trial.py).
   2) الصفحات الباقية التي كان خلفها محتوى قديم (الموظفون، الحسابات، التقارير، سجل العملاء، الواتساب) تُرسم بقالب واحد نظيف.
   3) لوحة التحكم والتنبيهات من بيانات حقيقية: rec_board · staff_guarantee · shelter_rows (بصلاحية الموظف نفسها).
   قسم الإيجار لم يبدأ: صفحاته باقية كما هي (قرار علي).
   يُحمَّل قبل z17 و z18 و z19. */
(function () {
  'use strict';
  if (window.XP_ONE) return; window.XP_ONE = 1;
  var STUCK = 14, WAIT = 2, HAND = 3, SOON = 10, TTL = 60000; /* أيام: ثبات المرحلة · انتظار السداد · تأخر التسليم · قرب انتهاء الضمان */
  var GONE = 'ChatArchive CustBase Commissions TeamChat Settings IdVerify Contracts Reviews Recruitment VisaTrack Arrivals Accountant WorkerReport Blocklist Main Agents RecHolds WorkerStatus'.split(' ');
  /* المرحلة الحالية لكل رقم، بنفس مسمّيات «متابعة الاستقدام» (الخطوة المطلوبة الآن) */
  var ST = ['السداد', 'العقد في مساند', 'الفحص الطبي', 'التفييز', 'تصريح السفر', 'التذكرة', 'الوصول للمطار', 'الوصول للمكتب', 'التسليم للعميل', 'تم التسليم'];

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }

  /* ---------- الروابط القديمة ---------- */
  function guard() { if (GONE.indexOf(route()) >= 0) location.replace('#/Dashboard'); }
  window.addEventListener('hashchange', guard); guard();

  /* ---------- القائمة والصلاحيات ---------- */
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z18 = MP.z18 || []).push(
    [',["ChatArchive","أرشيف المحادثات",["marketing"]]', ''],
    ['["CustBase","قاعدة العملاء وعروض واتساب",["marketing"]],', ''],
    [',["Commissions","عمولات الموظفين",["payroll"]]', ''],
    [',["Settings","الإعدادات",["!"]]', ''],
    ['["💬","التواصل الداخلي والتنويهات",[["TeamChat","محادثة الأعضاء",["pg_chat","chat_full"]],["Notices","🔔 الإشعارات والتنويهات",["*"]]]]', '["📢","الإشعارات والتنويهات",[["Notices","الإشعارات والتنويهات",["*"]]],"one"]']);
  (MP.z17 = MP.z17 || []).push(
    ['["pg_chat","التواصل الداخلي والتنويهات"],', ''],
    ['["chat_full","الكتابة في محادثة الفريق"],', ''],
    [',["chat_arch","أرشيف المحادثات"]', '']);
  /* فتح «متابعة الاستقدام» من لوحة التحكم على مرحلة أو عميل معيّن */
  (MP.z19 = MP.z19 || []).push(['function B(t){var e=t&&t.error', 'window.XP_Z19F=function(f,q){r.f=String(f);r.q=q||""};function B(t){var e=t&&t.error']);

  /* الإعلانات النموذجية الناقصة («خصم [النسبة]») لا تظهر للعميل */
  var RP = window.XP_RPATCH = window.XP_RPATCH || {};
  (RP['r2.js'] = RP['r2.js'] || []).push(['OFS.forEach(function (o) { if (o.m &&', "OFS = OFS.filter(function (o) { return !/\\[/.test([o.t, o.b, o.u].join(' ')); });\nOFS.forEach(function (o) { if (o.m &&"]);

  /* ---------- البيانات ---------- */
  var S = { tk: null, at: 0, busy: false, err: '', o: null, g: null, sh: null };
  function load() {
    var tk = token(); if (!tk) return;
    if (S.tk !== tk) S = { tk: tk, at: 0, busy: false, err: '', o: S.o, g: S.g, sh: S.sh };
    if (S.busy || Date.now() - S.at < TTL) return;
    if (!window.supabase || !window.supabase.createClient) { setTimeout(load, 400); return; }
    S.busy = true; var me = S;
    var c = window.supabase.createClient('https://rmhkmutxptwdvcorcfyy.supabase.co', 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9', { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-dash' }, global: { headers: { Authorization: 'Bearer ' + tk } } });
    function ask(f) { return Promise.resolve(c.rpc(f)).then(function (r) { return r; }, function () { return { error: { message: 'net' } }; }); }
    Promise.all([ask('rec_board'), ask('staff_guarantee'), ask('shelter_rows')]).then(function (R) {
      if (S !== me) return;
      S.busy = false; S.at = Date.now();
      if (R[0].error) { S.err = /JWT|jwt|expired/.test(R[0].error.message || '') ? 'انتهت جلسة الدخول. سجّل دخولك من جديد.' : 'تعذّر جلب البيانات. تأكد من الإنترنت ثم حدّث الصفحة.'; }
      else { S.err = ''; S.o = R[0].data || []; }
      /* من ليست لديه صلاحية الضمان أو الإيواء لا تظهر له بطاقتهما */
      S.g = R[1].error ? null : (R[1].data && R[1].data.rows) || null;
      S.sh = R[2].error ? null : (R[2].data && R[2].data.rows) || null;
      var sig = JSON.stringify([S.err, S.o, S.g, S.sh]); if (sig !== S.sig) { S.sig = sig; redraw(); } /* لا تُعاد الصفحة إن لم يتغيّر شيء */
    });
  }
  function redraw() { var n = route(), h = window.XP_HOST; if ((n === 'Dashboard' || n === 'Insights') && h && h.reopen) h.reopen(); }
  setInterval(function () { var n = route(); if (n === 'Dashboard' || n === 'Insights') load(); }, 15000);

  /* ---------- الحساب ---------- */
  function riy(d) { return new Date(new Date(d).getTime() + 3 * 36e5).toISOString().slice(0, 10); }
  function today() { return riy(Date.now()); }
  function since(d) { return d ? Math.max(0, Math.round((Date.parse(today()) - Date.parse(riy(d))) / 864e5)) : 0; }
  function dd(v) { return v ? String(v).slice(0, 10).split('-').reverse().join('/') : ''; }
  function days(n) { return n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n + (n >= 3 && n <= 10 ? ' أيام' : ' يومًا'); }
  function num(n) { return (+n || 0).toLocaleString('en-US'); }
  function who(t) { return '#' + t.ref + ' · ' + (t.cust_name || 'بدون اسم'); }
  function calc() {
    var O = S.o || [], nw = O.filter(function (t) { return t.status === 'new'; }), pd = O.filter(function (t) { return t.status === 'paid'; }), run = pd.filter(function (t) { return t.stage < 9; }), m = today().slice(0, 7);
    var by = {}; run.forEach(function (t) { by[t.stage] = (by[t.stage] || 0) + 1; });
    var lim = new Date(Date.parse(today()) + 7 * 864e5).toISOString().slice(0, 10);
    function row(t, s, pg, f) { return { a: who(t), b: s, w: (t.worker_name || '') + (t.nat ? ' · ' + t.nat : ''), pg: pg, f: f, q: t.cust_phone || String(t.ref) }; }
    var A = [
      { t: 'عملاء يطلبون مساعدة في التأشيرة', c: 'r', L: nw.filter(function (t) { return t.help_at && !t.visa; }).map(function (t) { return row(t, 'منذ ' + days(since(t.help_at) || 1), 'RecOrders', 'act'); }) },
      { t: 'وصلت ولم تُسلَّم للعميل', d: 'مرّ ' + HAND + ' أيام أو أكثر على الوصول', c: 'r', L: run.filter(function (t) { return t.stage >= 7 && since(t.arrival_date || t.stage_at) >= HAND; }).map(function (t) { return row(t, 'وصلت منذ ' + days(since(t.arrival_date || t.stage_at)), 'RecFlow', t.stage); }) },
      { t: 'باقٍ على العميل والعاملة وصلت', c: 'r', L: pd.filter(function (t) { return +t.cust_due > 0 && t.stage >= 7; }).map(function (t) { return row(t, num(t.cust_due) + ' ر.س', 'RecFlow', t.stage >= 9 ? 'done' : t.stage); }) },
      { t: 'ضمان ينتهي قريبًا', d: 'خلال ' + SOON + ' أيام أو أقل', c: 'a', L: (S.g || []).filter(function (g) { return g.inside && g.left <= SOON; }).sort(function (x, y) { return x.left - y.left; }).map(function (g) { return { a: '#' + g.ref + ' · ' + g.cust, b: g.left === 0 ? 'آخر يوم اليوم' : 'باقي ' + days(g.left), w: g.worker + ' · ' + g.nat, pg: 'Guarantee' }; }) },
      { t: 'حجوزات بانتظار السداد', d: 'منذ ' + days(WAIT) + ' أو أكثر', c: 'a', L: nw.filter(function (t) { return since(t.created_at) >= WAIT; }).map(function (t) { return row(t, 'منذ ' + days(since(t.created_at)), 'RecOrders', 'act'); }) },
      { t: 'طلبات متوقفة في مرحلتها', d: 'لم تتغيّر مرحلتها منذ ' + days(STUCK) + ' أو أكثر', c: 'a', L: run.filter(function (t) { return t.stage < 7 && since(t.stage_at || t.updated_at) >= STUCK; }).sort(function (x, y) { return new Date(x.stage_at || x.updated_at) - new Date(y.stage_at || y.updated_at); }).map(function (t) { return row(t, ST[t.stage] + ' · منذ ' + days(since(t.stage_at || t.updated_at)), 'RecFlow', t.stage); }) }
    ].filter(function (g) { return g.L.length; });
    return {
      nw: nw.length, run: run.length, by: by, A: A,
      done: pd.filter(function (t) { return t.stage >= 9 && t.stage_at && riy(t.stage_at).slice(0, 7) === m; }).length,
      arr: pd.filter(function (t) { return t.arrival_date && String(t.arrival_date).slice(0, 7) === m; }).length,
      fly: run.filter(function (t) { return t.stage < 7 && t.flight_date && t.flight_date >= today() && t.flight_date <= lim; }).sort(function (x, y) { return x.flight_date < y.flight_date ? -1 : 1; })
    };
  }

  /* ---------- الرسم ---------- */
  var OK = '<i class="z28e" style="display:none" aria-hidden="true"></i>'; /* z28 يُفرغ الصفحة إن لم يجد علامته */
  function head(t, s) { return '<header class="xh"><div><h1>' + t + '</h1>' + (s ? '<p class="mut">' + s + '</p>' : '') + '</div></header>'; }
  function wait() { return S.err ? '<section class="one-p one-msg" role="alert">' + esc(S.err) + '</section>' : !S.o ? '<section class="one-p one-msg">جارٍ تجهيز البيانات…</section>' : ''; }
  function link(r, cls, inner) { return '<a class="' + cls + '" href="#/' + r.pg + '"' + (r.f != null ? ' data-onef="' + esc(r.f) + '" data-oneq="' + esc(r.q || '') + '"' : '') + '>' + inner + '</a>'; }
  function list(a) {
    function li(r) { return '<li>' + link(r, 'one-r', '<b>' + esc(r.a) + '</b><span>' + esc(r.w) + '</span><em class="' + a.c + '">' + esc(r.b) + '</em>') + '</li>'; }
    return '<ul class="one-l">' + a.L.slice(0, 8).map(li).join('') + '</ul>' + (a.L.length > 8 ? '<details class="one-d"><summary>عرض الباقي (' + (a.L.length - 8) + ')</summary><ul class="one-l">' + a.L.slice(8).map(li).join('') + '</ul></details>' : '');
  }
  function dash() {
    load(); var h = OK + head('لوحة التحكم', 'أرقام اليوم من بيانات البرنامج · ' + dd(today())), w = wait(); if (w) return h + w;
    var c = calc(), g = S.g;
    function k(l, v, s, pg, f, tone) { return link({ pg: pg, f: f }, 'one-k ' + (tone || ''), '<span>' + l + '</span><strong>' + num(v) + '</strong><small>' + s + '</small>'); }
    h += '<div class="one-ks">' + k('بانتظار السداد', c.nw, 'حجوزات جديدة', 'RecOrders', 'act') + k('طلبات جارية', c.run, 'من السداد حتى التسليم', 'RecFlow', 'act') +
      k('وصلت هذا الشهر', c.arr, 'بتاريخ الوصول', 'RecFlow', 'act') + k('سُلِّمت هذا الشهر', c.done, 'استلمها العميل', 'RecFlow', 'done', 'g') +
      (g ? k('داخل الضمان', g.filter(function (x) { return x.inside; }).length, '90 يومًا من الوصول', 'Guarantee') : '') + (S.sh ? k('في الإيواء', S.sh.length, 'العاملات الموجودات الآن', 'ShelterRecords') : '') + '</div>';
    h += '<div class="one-2"><section class="one-p"><h2>يحتاج انتباهك</h2>' + (c.A.length ? '<ul class="one-al">' + c.A.map(function (a) { return '<li><details><summary class="one-a ' + a.c + '"><b>' + a.L.length + '</b><span>' + a.t + (a.d ? '<small>' + a.d + '</small>' : '') + '</span></summary>' + list(a) + '</details></li>'; }).join('') + '</ul>' : '<p class="one-none">لا يوجد ما يحتاج متابعة الآن</p>') + '</section>';
    var mx = 1; for (var s = 1; s < 9; s++) mx = Math.max(mx, c.by[s] || 0);
    h += '<section class="one-p"><h2>الطلبات الجارية حسب مرحلتها الحالية</h2><ul class="one-b">' + ST.slice(1, 9).map(function (n, i) { var v = c.by[i + 1] || 0; return '<li>' + link({ pg: 'RecFlow', f: i + 1 }, 'one-br', '<span>' + n + '</span><i><u style="width:' + v / mx * 100 + '%"></u></i><b>' + v + '</b>') + '</li>'; }).join('') + '</ul></section></div>';
    h += '<section class="one-p"><h2>رحلات خلال 7 أيام</h2>' + (c.fly.length ? '<ul class="one-l">' + c.fly.map(function (t) { return '<li>' + link({ pg: 'RecFlow', f: t.stage, q: t.cust_phone }, 'one-r', '<b>' + esc(who(t)) + '</b><span>' + esc(t.worker_name || '') + '</span><em>' + dd(t.flight_date) + (t.flight_city ? ' · ' + esc(t.flight_city) : '') + '</em>') + '</li>'; }).join('') + '</ul>' : '<p class="one-none">لا توجد رحلات مسجّلة خلال الأيام السبعة القادمة</p>') + '</section>';
    return h;
  }
  function ins() {
    load(); var h = OK + head('التنبيهات والإحصاءات', 'كل ما يحتاج متابعة، من بيانات البرنامج'), w = wait(); if (w) return h + w;
    var A = calc().A; if (!A.length) return h + '<section class="one-p one-msg">لا يوجد ما يحتاج متابعة الآن</section>';
    return h + A.map(function (a) {
      return '<section class="one-p"><h2>' + a.t + ' <i class="one-n ' + a.c + '">' + a.L.length + '</i></h2>' + (a.d ? '<p class="mut">' + a.d + '</p>' : '') + list(a) + '</section>';
    }).join('');
  }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-onef]'); if (a && window.XP_Z19F) window.XP_Z19F(a.dataset.onef, a.dataset.oneq); }, true);

  function later(t, s) { return function () { return head(t) + '<div class="z28e"><div class="z28i">🗂</div><h2>لم يُفعَّل بعد</h2><p>' + s + '</p></div>'; }; }
  function shell(t) { return function () { return OK + head(t) + '<section class="one-p one-msg">جارٍ التحميل…</section>'; }; }
  var MINE = {
    Dashboard: { t: 'لوحة التحكم', r: dash }, Insights: { t: 'التنبيهات والإحصاءات', r: ins },
    Staff: { t: 'الموظفون والصلاحيات', r: function () { return head('الموظفون والصلاحيات'); } },
    Accounts: { t: 'الحسابات', r: shell('الحسابات') }, Reports: { t: 'التقارير والطباعة', r: shell('التقارير والطباعة') }, Customers: { t: 'سجل العملاء', r: shell('سجل العملاء') },
    WhatsBot: { t: 'الواتساب الذكي وجيجي', r: later('الواتساب الذكي وجيجي', 'يبدأ العمل هنا بعد ربط رقم الواتساب الرسمي للمكتب.') },
    WhatsApp: { t: 'الواتساب والرد الآلي', r: later('الواتساب والرد الآلي', 'يبدأ العمل هنا بعد ربط رقم الواتساب الرسمي للمكتب.') },
    AdsAdmin: { t: 'الإعلانات والعروض ومن نحن', r: later('الإعلانات والعروض ومن نحن', 'تظهر هنا إعلانات الشركة وعروضها عند تفعيل القسم.') },
    Leaves: { t: 'إجازات العاملات', r: later('إجازات العاملات', 'يُفعَّل مع بداية قسم الإيجار.') }
  };

  /* تُسجَّل الصفحات لحظة إنشاء window.XP وقبل فتح أول صفحة (مع الإبقاء على ربط mdb.js) */
  function hook() {
    var U = window.XP_U; if (!U || !U.P || !window.XP || U.__one) return; U.__one = 1;
    /* ثابتة: الملفات القديمة التي تُحمَّل بعدنا لا تستبدلها */
    Object.keys(MINE).forEach(function (n) { Object.defineProperty(U.P, n, { configurable: true, enumerable: true, get: function () { return MINE[n]; }, set: function () { } }); });
    /* تبقى مسجّلة فارغة لأن ملفات أخرى تنتظر وجودها قبل أن تعمل، ولا يصل إليها أحد (guard) */
    GONE.forEach(function (n) { if (U.P[n]) U.P[n].r = function () { return ''; }; });
    if (window.XP_AUDIT) window.XP_AUDIT.length = 0; /* سجل الحركة: تبقى العمليات الحقيقية فقط */
  }
  (function () {
    var d = Object.getOwnPropertyDescriptor(window, 'XP'), cur = window.XP;
    Object.defineProperty(window, 'XP', { configurable: true, enumerable: true, get: function () { return d && d.get ? d.get() : cur; }, set: function (v) { if (d && d.set) d.set(v); else cur = v; hook(); } });
    hook();
  })();

  var st = document.createElement('style');
  st.textContent = '.xmn>.av-panel[data-mode=audit]{order:9}' +
    '.one-p{background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:18px;min-width:0}.one-p h2{margin:0 0 12px;font-size:18px;color:#0B1F3A}.one-p>.mut{margin:-8px 0 12px;font-size:14px}.one-msg{text-align:center;color:#33445C;padding:34px 18px}.one-none{margin:0;color:#4A5A70}' +
    '.one-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.one-k{display:flex;flex-direction:column;gap:2px;background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:14px 16px;text-decoration:none;color:#0B1F3A}.one-k span{font-size:14px;font-weight:700;color:#33445C}.one-k strong{font-size:30px;line-height:1.25}.one-k.g strong{color:#17683F}.one-k small{font-size:13px;color:#4A5A70}' +
    '.one-k:hover,.one-a:hover,.one-r:hover,.one-br:hover{background:#F1F6FD}.one-k:focus-visible,.one-a:focus-visible,.one-r:focus-visible,.one-br:focus-visible,.one-d summary:focus-visible{outline:3px solid #3D8BFF;outline-offset:1px}' +
    '.one-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:16px}.one-al,.one-b,.one-l{list-style:none;margin:0;padding:0}' +
    '.one-al summary{cursor:pointer;list-style:none}.one-al summary::-webkit-details-marker{display:none}.one-al summary::after{content:"▾";margin-inline-start:auto;color:#4A5A70}.one-al details[open]>summary::after{content:"▴"}.one-al details[open]{background:#F7FAFE;border-radius:10px}.one-a{display:flex;align-items:center;gap:12px;padding:8px;border-radius:10px;text-decoration:none;color:#0B1F3A}.one-a b,.one-n{min-width:40px;text-align:center;border-radius:9px;padding:5px 8px;background:#FFF1D6;color:#7A4A00;box-sizing:border-box;font-style:normal}.one-a.r b,.one-n.r{background:#FDE7E4;color:#A1281B}.one-a span{font-weight:600}.one-a small{display:block;font-weight:400;font-size:13px;color:#4A5A70}.one-n{font-size:15px;margin-inline-start:6px}' +
    '.one-br{display:grid;grid-template-columns:118px 1fr 38px;gap:10px;align-items:center;padding:6px 4px;border-radius:8px;text-decoration:none;color:#0B1F3A;font-size:15px}.one-br i{height:10px;background:#E8EEF6;border-radius:5px;overflow:hidden}.one-br u{display:block;height:100%;background:#1E5BB8;border-radius:5px}.one-br b{text-align:end}' +
    '.one-l li+li{border-top:1px solid #E8EDF4}.one-r{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.3fr) auto;gap:12px;align-items:center;padding:10px 6px;text-decoration:none;color:#0B1F3A}.one-r span{color:#33445C;font-size:14px;overflow-wrap:anywhere}.one-r em{font-style:normal;font-weight:700;font-size:14px;color:#33445C}.one-r em.r{color:#A1281B}.one-r em.a{color:#7A4A00}' +
    '.one-d summary{cursor:pointer;padding:10px 6px;font-weight:700;color:#1E5BB8}@media(max-width:560px){.one-r{grid-template-columns:1fr;gap:2px}.one-ks{grid-template-columns:1fr 1fr}}';
  document.head.appendChild(st);
})();
