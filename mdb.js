/* mdb.js · صفحة «المناديب» في الإدارة تحت «التقارير والطباعة» (#/Mandoobs) · طلب علي 09/12/2026.
   الاسم والجوال والتخصص والمدينة والملاحظات، وتقييم بخمس نجوم، وزر واتساب برسالة جاهزة.
   الصلاحية نفسها لصفحة التقارير (pg_reports) أو المدير، والقاعدة تتحقق منها أيضًا.
   الدوال: staff_mandoobs · staff_mandoob_add · staff_mandoob_rate · staff_mandoob_del.
   لا تُسجَّل في XP_U.P حتى لا يعتبرها z18 صفحة ملغاة؛ نرسمها في main ونضيف رابطها للقائمة. */
(function () {
  'use strict';
  if (window.XP_MDB) return; window.XP_MDB = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var KEY = 'Mandoobs', TITLE = 'المناديب', CAR = '🚗', PERM = 'pg_reports';
  var MSG = 'السلام عليكم، معك شركة أصايل المنصورة للاستقدام';
  var WORDS = ['بدون تقييم', 'ضعيف', 'مقبول', 'جيد', 'جيد جداً', 'ممتاز'];
  var S = { d: null, busy: false, err: '', saving: false, ferr: '', f: { n: '', p: '', s: '', c: '', m: '' } };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-mdb' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function allowed() { var p = window.XP_MY18; return !p || p.indexOf('all') >= 0 || p.indexOf(PERM) >= 0; }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) return h.toast(m); var d = document.createElement('div'); d.className = 'mdx-toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); }
  function digits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); }).replace(/\D/g, ''); }
  function phone(s) { var p = digits(s); if (/^9665\d{8}$/.test(p)) p = '0' + p.slice(3); else if (/^5\d{8}$/.test(p)) p = '0' + p; return p; }
  function wa(p) { return 'https://wa.me/966' + String(p).slice(1) + '?text=' + encodeURIComponent(MSG); }
  function errMsg(r) { var m = (r && r.error && r.error.message) || ''; if (/JWT|jwt|expired/.test(m)) return 'انتهت جلسة الدخول · سجّل دخولك من جديد'; return /[؀-ۿ]/.test(m) ? m : 'تعذّر الحفظ · حاول مرة ثانية'; }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    client().rpc('staff_mandoobs').then(function (r) {
      S.busy = false;
      if (r.error) S.err = /JWT|jwt|expired/.test(r.error.message || '') ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : (/صلاحية/.test(r.error.message || '') ? r.error.message : 'تعذّر جلب المناديب · حدّث الصفحة وحاول مرة ثانية');
      else S.d = r.data || [];
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }

  /* ---------- الرسم ---------- */
  function stars(m) {
    var h = '<div class="mdx-rate"><div class="mdx-st" role="group" aria-label="تقييم ' + esc(m.name) + '">';
    for (var k = 1; k <= 5; k++) h += '<button type="button" class="' + (k <= m.stars ? 'on' : '') + '" data-mrate="' + esc(m.id) + '" data-k="' + k + '" aria-label="' + k + ' من 5" aria-pressed="' + (k <= m.stars ? 'true' : 'false') + '">★</button>';
    return h + '</div><small>' + WORDS[m.stars || 0] + '</small></div>';
  }
  function row(m) {
    var meta = ['<span dir="ltr">' + esc(m.phone) + '</span>'];
    if (m.spec) meta.push(esc(m.spec)); if (m.city) meta.push(esc(m.city));
    return '<li class="mdx-r">' +
      '<a class="mdx-wa" href="' + esc(wa(m.phone)) + '" target="_blank" rel="noopener" aria-label="مراسلة ' + esc(m.name) + ' على واتساب" title="واتساب">' +
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg></a>' +
      '<div class="mdx-who"><b>' + esc(m.name) + '</b><span>' + meta.join(' · ') + '</span>' + (m.note ? '<span class="mdx-note">📝 ' + esc(m.note) + '</span>' : '') + '</div>' +
      stars(m) +
      '<button type="button" class="mdx-del" data-mdel="' + esc(m.id) + '" aria-label="حذف ' + esc(m.name) + '">حذف</button></li>';
  }
  function body() {
    if (!allowed()) return '<div class="z18lock" role="alert"><div class="z18lki">🔒</div><h1>هذه الصفحة غير متاحة لك</h1><p>لا تملك صلاحية فتح هذا القسم. تُمنح الصلاحية من الإدارة فقط.</p><a class="xbt" href="#/Dashboard">الرجوع للرئيسية</a></div>';
    var f = S.f;
    var form = '<form class="mdx-add" novalidate>' +
      '<label>الاسم<input name="n" autocomplete="off" maxlength="80" value="' + esc(f.n) + '" placeholder="محمد سالم" required></label>' +
      '<label>رقم الجوال<input name="p" inputmode="tel" dir="ltr" maxlength="14" value="' + esc(f.p) + '" placeholder="05xxxxxxxx" required></label>' +
      '<label>التخصص<input name="s" maxlength="80" value="' + esc(f.s) + '" placeholder="تخليص جوازات"></label>' +
      '<label>المدينة<input name="c" maxlength="60" value="' + esc(f.c) + '" placeholder="جدة"></label>' +
      '<label class="mdx-wide">ملاحظات<input name="m" maxlength="300" value="' + esc(f.m) + '" placeholder="سريع ويرد على الجوال"></label>' +
      '<button type="submit" class="mdx-save"' + (S.saving ? ' aria-busy="true"' : '') + '>' + (S.saving ? 'جارٍ الحفظ…' : '+ حفظ') + '</button>' +
      '<p class="mdx-ferr" role="alert">' + esc(S.ferr) + '</p></form>';
    var list;
    if (S.err) list = '<div class="mdx-empty" role="alert">' + esc(S.err) + '</div>';
    else if (!S.d) list = '<div class="mdx-empty">جارٍ التحميل…</div>';
    else if (!S.d.length) list = '<div class="mdx-empty">أضف أول مندوب من الخانات بالأعلى، ثم قيّمه بالنجوم.</div>';
    else list = '<ul class="mdx-list">' + S.d.map(row).join('') + '</ul>';
    return '<section class="mdx-card">' + form + '</section><section class="mdx-card"><h2>' + (S.d ? 'المناديب (' + S.d.length + ')' : 'المناديب') + '</h2>' + list + '</section>';
  }
  function paint(force) {
    if (route() !== KEY) return;
    var m = main(); if (!m) return;
    if (!staffIn()) {
      if (!m.querySelector('.mdx-out')) m.innerHTML = '<div class="mdx mdx-out"><header class="xh"><div><h1>' + CAR + ' ' + TITLE + '</h1></div></header><div class="mdx-empty">🔒 سجّل الدخول باسمك لعرض المناديب · <a href="#/StaffLogin">دخول الموظفين</a></div></div>';
      return;
    }
    if (m.querySelector('.mdx:not(.mdx-out)') && !force) return;
    var ae = document.activeElement, keep = ae && ae.name && ae.closest && ae.closest('.mdx-add') ? ae.name : '';
    m.innerHTML = '<div class="mdx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>' + CAR + ' ' + TITLE + '</h1><p>بيانات المناديب وتقييمهم، ومراسلتهم على واتساب بضغطة</p></div></header>' + body() + '</div>';
    if (keep) { var el = m.querySelector('.mdx-add [name="' + keep + '"]'); if (el) { el.focus(); var v = el.value.length; try { el.setSelectionRange(v, v); } catch (e) { } } }
    try { document.title = TITLE + ' · أصايل المنصورة'; } catch (e) { }
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('input', function (e) {
    var f = e.target.closest && e.target.closest('.mdx-add'); if (!f || !e.target.name) return;
    S.f[e.target.name] = e.target.value;
    if (S.ferr) { S.ferr = ''; var p = f.querySelector('.mdx-ferr'); if (p) p.textContent = ''; }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('.mdx-add'); if (!f) return;
    e.preventDefault(); if (S.saving) return;
    var n = S.f.n.trim(), p = phone(S.f.p);
    var bad = n.length < 2 ? 'اكتب اسم المندوب' : !/^05\d{8}$/.test(p) ? 'رقم الجوال يبدأ بـ 05 ومن 10 أرقام' : '';
    if (bad) { S.ferr = bad; paint(true); var el = main().querySelector('.mdx-add [name="' + (n.length < 2 ? 'n' : 'p') + '"]'); if (el) el.focus(); return; }
    S.saving = true; paint(true);
    client().rpc('staff_mandoob_add', { p_name: n, p_phone: p, p_spec: S.f.s, p_city: S.f.c, p_note: S.f.m }).then(function (r) {
      S.saving = false;
      if (r.error) { S.ferr = errMsg(r); paint(true); return; }
      S.f = { n: '', p: '', s: '', c: '', m: '' }; toast('حُفظ المندوب ' + n); load();
    }, function () { S.saving = false; S.ferr = 'تعذّر الاتصال · تأكد من الإنترنت'; paint(true); });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mrate]');
    if (b) {
      var id = b.dataset.mrate, k = +b.dataset.k, m = (S.d || []).filter(function (x) { return x.id === id; })[0]; if (!m || m.stars === k) return;
      var old = m.stars; m.stars = k; paint(true);
      client().rpc('staff_mandoob_rate', { p_id: id, p_stars: k }).then(function (r) {
        if (r.error) { m.stars = old; paint(true); toast(errMsg(r)); } else toast('قُيّم ' + m.name + ': ' + WORDS[k]);
      }, function () { m.stars = old; paint(true); toast('تعذّر الاتصال · لم يُحفظ التقييم'); });
      return;
    }
    var d = e.target.closest && e.target.closest('[data-mdel]');
    if (d) {
      var x = (S.d || []).filter(function (y) { return y.id === d.dataset.mdel; })[0]; if (!x) return;
      if (!window.confirm('حذف المندوب ' + x.name + '؟')) return;
      client().rpc('staff_mandoob_del', { p_id: x.id }).then(function (r) {
        if (r.error) return toast(errMsg(r)); toast('حُذف ' + x.name); load();
      }, function () { toast('تعذّر الاتصال · لم يُحذف'); });
    }
  });

  /* ---------- رابط القائمة الجانبية تحت «التقارير والطباعة» ---------- */
  function navLink() {
    document.querySelectorAll('nav.xn a[href="#/Reports"]').forEach(function (rep) {
      var grp = rep.parentNode, a = grp.querySelector('a[href="#/' + KEY + '"]');
      if (!a) {
        a = document.createElement('a'); a.href = '#/' + KEY; a.className = 'mdx-nav';
        rep.parentNode.insertBefore(a, rep.nextSibling);
        var sm = grp.querySelector(':scope > summary small'); if (sm && /^\d+$/.test(sm.textContent)) sm.textContent = String(+sm.textContent + 1);
      }
      var lock = rep.classList.contains('z18lk'), on = route() === KEY;
      var html = CAR + ' ' + TITLE + (lock ? '<i class="z18li" aria-label="مقفل">🔒</i>' : '');
      if (a.innerHTML !== html) a.innerHTML = html;
      a.classList.toggle('z18lk', lock); if (lock) a.title = 'غير مخوّل · تُمنح الصلاحية من الإدارة'; else a.removeAttribute('title');
      if (on) {
        var nav = a.closest('nav.xn');
        nav.querySelectorAll('a.on').forEach(function (o) { if (o !== a) { o.classList.remove('on'); o.removeAttribute('aria-current'); } });
        if (!a.classList.contains('on')) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
        if (grp.tagName === 'DETAILS' && !grp.open) grp.open = true;
        var cur = nav.querySelector('.xncur'), txt = (grp.dataset.g || 'الإدارة') + ' · ' + TITLE; if (cur && cur.textContent !== txt) cur.textContent = txt;
      } else if (a.classList.contains('on')) { a.classList.remove('on'); a.removeAttribute('aria-current'); }
    });
  }

  /* البرنامج يفتح الصفحة فقط إن عرفها XP.has، وإلا يرجع للرئيسية. نعرّفها له وقت الرسم فقط:
     لو بقيت في XP_U.P لاعتبرها z18 صفحة ملغاة (ليست في قائمته). */
  function hook() {
    var X = window.XP, U = window.XP_U; if (!X || !U || !U.P || X.__mdb) return;
    var has = X.has, title = X.title, render = X.render;
    X.has = function (n) { return n === KEY || has.apply(this, arguments); };
    X.title = function (n) { return n === KEY ? TITLE : title.apply(this, arguments); };
    X.render = function (n) {
      if (n !== KEY || U.P[KEY]) return render.apply(this, arguments);
      U.P[KEY] = { t: TITLE, r: function () { return '<div class="mdx-empty">جارٍ التحميل…</div>'; } };
      try { return render.apply(this, arguments); } finally { delete U.P[KEY]; }
    };
    X.__mdb = 1;
  }

  function tick() {
    hook();
    navLink();
    if (route() !== KEY) return;
    if (staffIn() && !S.d && !S.err) load();
    paint(false);
  }

  var st = document.createElement('style');
  st.textContent = '.mdx{color:#0B1F3A}.mdx-card{background:#fff;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px;margin:0 0 14px}' +
    '.mdx-card h2{font-size:17px;margin:0 0 6px}' +
    '.mdx-add{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 12px;align-items:end}' +
    '.mdx-add label{display:flex;flex-direction:column;gap:5px;font-size:14px;font-weight:700;color:#33445C}' +
    '.mdx-add input{height:42px;border:1px solid #B9C6D6;border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:#fff;color:#0B1F3A;width:100%;box-sizing:border-box}' +
    '.mdx-add input:focus{outline:none;border-color:#1D5FA8;box-shadow:0 0 0 3px rgba(29,95,168,.18)}' +
    '.mdx-wide{grid-column:1/4}.mdx-save{height:42px;border:0;border-radius:10px;background:#1D5FA8;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}.mdx-save:hover{background:#174E8C}' +
    '.mdx-ferr{grid-column:1/-1;margin:0;min-height:18px;font-size:14px;font-weight:700;color:#B42318}' +
    '.mdx-list{list-style:none;margin:0;padding:0}' +
    '.mdx-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:12px 2px;border-top:1px solid #E5EAF1}.mdx-r:first-child{border-top:0}' +
    '.mdx-wa{width:42px;height:42px;border-radius:50%;background:#1FA855;color:#fff;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.mdx-wa:hover{background:#178A45}' +
    '.mdx-who{display:flex;flex-direction:column;gap:2px;min-width:0}.mdx-who b{font-size:16px}.mdx-who span{font-size:14px;color:#33445C}.mdx-note{color:#4A5A70!important}' +
    '.mdx-rate{text-align:center}.mdx-st{display:inline-flex;gap:1px}.mdx-st button{border:0;background:transparent;padding:0 1px;font-size:26px;line-height:1;color:#C9D3E0;cursor:pointer}.mdx-st button.on{color:#F2B544}.mdx-st button:hover{transform:scale(1.15)}' +
    '.mdx-rate small{display:block;font-size:13px;font-weight:700;color:#4A5A70}' +
    '.mdx-del{border:0;background:transparent;color:#B42318;font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:6px}' +
    '.mdx-empty{padding:22px;text-align:center;color:#33445C;background:#F6F8FB;border-radius:12px;font-size:15px}' +
    '.mdx :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}' +
    '.mdx-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;background:#0E2747;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700}' +
    '@media(max-width:820px){.mdx-add{grid-template-columns:1fr 1fr}.mdx-wide{grid-column:1/-1}.mdx-save{grid-column:1/-1}}' +
    '@media(max-width:560px){.mdx-r{grid-template-columns:auto minmax(0,1fr) auto}.mdx-rate{grid-column:2/4;text-align:start}}' +
    '@media(prefers-reduced-motion:reduce){.mdx-st button:hover{transform:none}}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', function () { if (route() === KEY) { S.err = ''; S.d = null; } sched(); });
  /* نعرّف الصفحة لحظة إنشاء window.XP، قبل أن يفتح البرنامج أول صفحة (فتح #/Mandoobs مباشرة أو بعد التحديث) */
  (function () {
    var cur = window.XP;
    try {
      Object.defineProperty(window, 'XP', { configurable: true, enumerable: true, get: function () { return cur; }, set: function (v) { cur = v; hook(); } });
    } catch (e) { }
    hook();
  })();
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
