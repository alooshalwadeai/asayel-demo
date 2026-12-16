/* trial/rev.js · آراء العملاء (#/CustReviews) · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   يحل محل z21 كاملًا (يُحمَّل قبله وبعد jiji.js و bot.js): قسم الآراء في الصفحة الرئيسية، ونموذج العميل، وبطاقة التقييم في «طلباتي» بعد التسليم، وصفحة الموظف.
   الدوال: reviews_public · rv_mine · rv_post · rv_page · rv_act · wa_opened (kind=review)
   رابط الرسالة ‎/?rate=1‎ يفتح نموذج الرأي بعد دخول العميل. */
(function () {
  'use strict';
  if (window.XP_Z21) return; window.XP_Z21 = 1;
  var J = window.XP_JJ, T = window.XP_TPL;
  var PART = { deal: 'التعامل', speed: 'السرعة', worker: 'العاملة' }, BACK = 'z21back';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function U() { return window.XP_U || {}; }
  function route() { return (location.hash.match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function token() { var o = json('asayel-chat'); return o && o.access_token; }
  function cust() { try { return U().cust ? U().cust() : null; } catch (e) { return null; } }
  function ctok() { var c = json('asayel-ctok'), u = cust(); return c && u && c.ph === u.ph ? c.t : ''; }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else if (U().toast) U().toast(m); else alert(m); }
  function errm(e) { var m = e && e.message || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول. سجّل دخولك من جديد.' : /[؀-ۿ]/.test(m) ? m : 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة ثانية.'; }
  function day(d) { return new Date(d).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' }); }
  function ago(d) { var n = Math.floor((Date.parse(new Date(Date.now() + 108e5).toISOString().slice(0, 10)) - Date.parse(new Date(new Date(d).getTime() + 108e5).toISOString().slice(0, 10))) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'أمس' : n === 2 ? 'منذ يومين' : 'منذ ' + n + (n <= 10 ? ' أيام' : ' يومًا'); }
  function stars(n) { var h = ''; for (var i = 1; i <= 5; i++) h += '<i' + (i <= Math.round(n) ? ' class="on"' : '') + '>★</i>'; return '<span class="rv-st" role="img" aria-label="' + n + ' من 5">' + h + '</span>'; }
  function flag(v) { try { if (v == null) return sessionStorage.getItem(BACK) === '1'; if (v) sessionStorage.setItem(BACK, '1'); else sessionStorage.removeItem(BACK); } catch (e) { return false; } }

  /* ================= الزائر والعميل ================= */
  var P = { pub: null, at: 0, busy: 0, me: null, tok: '', meAt: 0, meBusy: 0, sig: '' }, F = { open: false };
  if (/[?&]rate=1(&|$)/.test(location.search)) { flag(true); history.replaceState(null, '', location.pathname + (/^#\/[A-Za-z]/.test(location.hash) ? location.hash : '#/CustomerLogin')); }
  function loadPub() {
    if (P.busy || Date.now() - P.at < 60000) return; P.busy = 1;
    J.rpc('reviews_public', {}).then(function (d) { P.busy = 0; P.at = Date.now(); P.pub = d; tick(); }, function () { P.busy = 0; P.at = Date.now() - 45000; });
  }
  function loadMe() {
    var t = ctok(); if (t !== P.tok) { P.tok = t; P.me = null; P.meAt = 0; F = { open: F.open, go: F.go }; }
    if (!t || P.meBusy || Date.now() - P.meAt < 60000) return; P.meBusy = 1;
    J.rpc('rv_mine', { p_token: t }).then(function (d) { P.meBusy = 0; P.meAt = Date.now(); if (P.tok === t) P.me = d; tick(); }, function () { P.meBusy = 0; P.meAt = Date.now() - 45000; if (P.tok === t && !P.me) P.me = {}; tick(); });
  }
  function pick(k, t, big) {
    return '<div class="rv-pk' + (big ? ' big' : '') + '"><span>' + t + '</span><div role="radiogroup" aria-label="' + t + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" role="radio" aria-checked="' + (F[k] === n) + '" class="' + (n <= (F[k] || 0) ? 'on' : '') + '" data-rvk="' + k + '" data-rvn="' + n + '" aria-label="' + n + ' من 5">★</button>'; }).join('') + '</div></div>';
  }
  function form(x) {
    return '<form class="rv-f" data-rvf="1"><h3>كيف كانت تجربتك؟</h3>' + pick('rating', 'التقييم العام', 1) + pick('deal', PART.deal) + pick('speed', PART.speed) + (P.me && P.me.got ? pick('worker', PART.worker) : '') +
      '<textarea name="c" maxlength="500" rows="3" aria-label="رأيك" placeholder="اكتب رأيك في الخدمة">' + esc(F.c || '') + '</textarea><small>يظهر اسمك الأول فقط، ولا يظهر جوالك. لا تكتب رقم هوية أو جوال في رأيك.</small><p class="rv-er" role="alert"></p><div><button type="submit" class="xbt">إرسال الرأي</button>' + (x ? '<button type="button" class="rv-x" data-rvc="1">إلغاء</button>' : '') + '</div></form>';
  }
  function keep() { var m = P.me && P.me.mine; if (m && F.c == null && !F.rating) Object.assign(F, { rating: m.rating, deal: m.deal, speed: m.speed, worker: m.worker, c: m.comment }); }
  /* بعد الدخول: الصفحة ترسم نفسها وترجع للأعلى، فنعيد النزول للنموذج حتى يثبت، ونتوقف إذا حرّك العميل الصفحة */
  function down(n) {
    var el = document.querySelector('#lrev [data-rvf]'), y = el && el.getBoundingClientRect().top; if (!F.open || P.hand || n <= 0) return;
    if (el && (y < 0 || y > innerHeight * .6)) window.scrollTo({ top: Math.max(0, scrollY + y - 200), behavior: 'instant' });
    setTimeout(function () { down(n - 1); }, 400);
  }
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (k) { document.addEventListener(k, function () { P.hand = true; }, { passive: true }); });
  function cta() {
    var u = cust(), m = P.me && P.me.mine;
    if (!u) return '<div class="rv-cta"><p>شاركنا تجربتك مع أصايل المنصورة</p><button type="button" class="xbt" data-rvl="1">✍ سجّل الدخول لكتابة رأيك</button><small>كتابة الرأي للعملاء المسجّلين فقط · ليس لديك حساب؟ أنشئ حسابك من نفس الصفحة</small></div>';
    if (F.open) { if (!P.me) return '<div class="rv-cta"><p>جارٍ فتح النموذج…</p></div>'; keep(); return form(1); }
    if (m) return '<div class="rv-cta"><p>✅ ' + (m.shown ? 'شكرًا لك، رأيك ظاهر للزوار' : 'شكرًا لك، وصلنا رأيك ويظهر بعد مراجعته') + '</p><button type="button" class="rv-x" data-rvo="1">تعديل رأيي</button></div>';
    return '<div class="rv-cta"><p>أهلًا ' + esc(String(u.name || '').split(' ')[0]) + '، كيف كانت تجربتك معنا؟</p><button type="button" class="xbt" data-rvo="1">✍ اكتب رأيك</button></div>';
  }
  function home() {
    var e = P.pub || { items: [], n: 0 };
    return '<div class="lwrap"><div class="rv-hd"><h2>آراء العملاء</h2>' + (e.n ? '<div class="rv-av"><b>' + e.avg + '</b>' + stars(e.avg) + '<span>عدد التقييمات: ' + e.n + '</span></div>' : '<p>كن أول من يكتب رأيه</p>') + '</div>' +
      (e.items.length ? '<div class="rv-gr">' + e.items.slice(0, P.all ? 30 : 6).map(function (r) {
        return '<article>' + stars(r.rating) + '<p>' + esc(r.comment) + '</p><footer><b>' + esc(r.name) + '</b>' + (r.got ? '<span class="g">✓ عميل استلم عاملته</span>' : '') + '<span>' + day(r.at) + '</span></footer>' + (r.reply ? '<div class="rp"><b>رد الشركة</b>' + esc(r.reply) + '</div>' : '') + '</article>';
      }).join('') + '</div>' + (e.items.length > 6 && !P.all ? '<div class="rv-cta"><button type="button" class="rv-x" data-rvall="1">عرض آراء أكثر</button></div>' : '') : '') + '<div class="rv-fm">' + cta() + '</div></div>';
  }
  function set(el, h) { /* لا يُعاد الرسم إلا إن تغيّر شيء، فلا يضيع ما يكتبه العميل */ if (el._h !== h) { el._h = h; el.innerHTML = h; } }
  function tick() {
    var r = route();
    if (r === 'CustReviews' && !token()) { if (P.out) { P.out = 0; location.hash = '#/StaffLogin'; } else P.out = 1; return; } P.out = 0; /* الصفحة للموظفين فقط */
    if (flag() && ctok()) { flag(false); F.open = true; F.go = true; if (r !== 'Landing') { location.hash = '#/Landing'; return; } }
    if (r === '' || /^(Landing|CustHome|Home)$/.test(r)) {
      var lab = document.getElementById('lab') || document.getElementById('lct0'), s = document.getElementById('lrev');
      if (lab) {
        loadPub(); if (cust()) loadMe();
        if (!s) { s = document.createElement('section'); s.id = 'lrev'; s.className = 'lsec rv-sec'; lab.parentNode.insertBefore(s, lab); }
        if (!(F.open && s.querySelector('[data-rvf]'))) set(s, home());
        if (F.go) { F.go = false; P.hand = false; down(8); }
      }
    }
    var old = document.getElementById('rvmy');
    if (r === 'RecMy' && ctok()) {
      loadMe(); var m = document.querySelector('#app main') || document.querySelector('#app');
      if (!m || !P.me || !P.me.got || (P.me.mine && !P.thx)) { if (old) old.remove(); return; }
      if (!old || !m.contains(old)) { if (old) old.remove(); old = document.createElement('section'); old.id = 'rvmy'; old.dir = 'rtl'; var tb = m.querySelector('.rtop, header, nav'); m.insertBefore(old, tb && tb.parentNode === m ? tb.nextSibling : m.firstChild); }
      if (P.thx) set(old, '<div class="rv-f"><h3>✅ شكرًا لك، وصلنا رأيك</h3></div>'); else if (!old.querySelector('[data-rvf]')) set(old, form());
    } else { P.thx = false; if (old) old.remove(); }
  }
  setInterval(tick, 900); window.addEventListener('hashchange', function () { setTimeout(tick, 60); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rvl],[data-rvo],[data-rvc],[data-rvk],[data-rvall]'); if (!b) return; var d = b.dataset; e.preventDefault();
    if (d.rvl) { flag(true); location.hash = '#/CustomerLogin'; }
    else if (d.rvo) { F.open = true; tick(); var t = document.querySelector('#lrev textarea'); if (t) t.focus({ preventScroll: true }); }
    else if (d.rvc) { F = { open: false }; var s = document.getElementById('lrev'); if (s) set(s, home()); }
    else if (d.rvall) { P.all = true; tick(); }
    else { F[d.rvk] = +d.rvn; b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', +x.dataset.rvn <= F[d.rvk]); x.setAttribute('aria-checked', String(+x.dataset.rvn === F[d.rvk])); }); }
  });
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('[data-rvf]')) F.c = e.target.value; });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches || !f.matches('[data-rvf]')) return; e.preventDefault(); e.stopImmediatePropagation();
    var er = f.querySelector('.rv-er'), b = f.querySelector('[type=submit]'), c = f.c.value.trim(); if (b.disabled) return;
    if (!ctok()) { er.textContent = 'سجّل الدخول أولًا'; return; } if (!F.rating) { er.textContent = 'اختر التقييم العام بالنجوم'; return; } if (c.length < 3) { er.textContent = 'اكتب رأيك'; return; }
    b.disabled = true; er.textContent = '';
    J.rpc('rv_post', { p_token: ctok(), p_rating: F.rating, p_comment: c, p_deal: F.deal || null, p_speed: F.speed || null, p_worker: F.worker || null }).then(function () {
      P.me = Object.assign({}, P.me, { mine: { rating: F.rating, deal: F.deal, speed: F.speed, worker: F.worker, comment: c, shown: false } }); F = { open: false }; P.thx = route() === 'RecMy'; P.at = 0;
      var s = document.getElementById('lrev'), y = document.getElementById('rvmy'); if (s) set(s, home()); if (y) y._h = y.innerHTML = ''; toast('✅ شكرًا لك، وصلنا رأيك'); tick();
    }, function (x) { b.disabled = false; er.textContent = errm(x); if (/سجّل الدخول/.test(x.message || '')) { flag(true); setTimeout(function () { location.hash = '#/CustomerLogin'; }, 1500); } });
  }, true);

  /* ================= صفحة الموظف ================= */
  var S = { d: null, err: '', busy: false, at: 0, sig: '', tab: 'all', f: 'on', q: '', more: false, askAll: false };
  function on() { return route() === 'CustReviews'; }
  function load() {
    if (S.busy || !token()) return; S.busy = true;
    J.rpc('rv_page', {}, token()).then(function (d) { S.busy = false; S.at = Date.now(); S.err = ''; S.d = d; T.set(d.tpl); var g = JSON.stringify(d); if (g !== S.sig) { S.sig = g; paint(); } }, function (e) { S.busy = false; S.at = Date.now(); if (!S.d) { S.err = errm(e); paint(); } });
  }
  function act(id, a, t, ok, done, fail) {
    if (S.saving) return; S.saving = true; lock(true); var r = row(id);
    J.rpc('rv_act', { p_id: id, p_act: a, p_text: t || null, p_at: r.updated_at }, token()).then(function () { S.saving = false; lock(false); toast(ok); if (done) done(); S.sig = ''; S.busy = false; load(); }, function (e) { S.saving = false; lock(false); if (fail) fail(errm(e)); else toast('⚠ ' + errm(e)); S.busy = false; load(); });
  }
  function lock(v) { document.querySelectorAll('[data-bsave]').forEach(function (b) { b.disabled = v; }); }
  function row(id) { return S.d.rows.filter(function (r) { return r.id === id; })[0]; }
  function chip(t, c) { return '<span class="bt-c ' + c + '">' + t + '</span>'; }
  function wait(r) { return !r.ok_at && !r.hidden; }
  function low(r) { return r.rating <= 2 && !r.fu_done_at; }
  function btn(a, id, t, l) { return '<button type="button" class="bt-b' + (l ? ' l' : '') + '" data-bsave data-ract="' + a + '" data-rid="' + id + '">' + t + '</button>'; }
  function tel(r) { var p = String(r.phone); return '<a class="bt-b l" href="tel:' + esc(p) + '">☎ اتصال</a><a class="bt-b l" target="_blank" rel="noopener" href="' + esc(T.href(p, 'السلام عليكم ' + String(r.name).split(' ')[0] + '، معك شركة أصايل المنصورة للاستقدام بخصوص رأيك في خدمتنا.')) + '">💬 واتساب</a>'; }
  function item(r, k) {
    var p = Object.keys(PART).filter(function (x) { return r['r_' + x]; }).map(function (x) { return PART[x] + ' ' + r['r_' + x]; }).join(' · '), w = wait(r), b;
    if (k === 'low') b = (r.fu_by ? btn('note', r.id, 'كتابة ما تم', 1) + btn('done', r.id, 'انتهت المتابعة') : btn('take', r.id, 'أنا أستلمها')) + tel(r);
    else if (w) b = btn('show', r.id, 'نشر') + btn('showr', r.id, 'نشر مع رد', 1) + btn('hide', r.id, 'إخفاء', 1);
    else if (r.hidden) b = btn('show', r.id, 'نشر', 1);
    else b = btn('reply', r.id, r.reply ? 'تعديل الرد' : 'رد', 1) + btn(r.pin ? 'unpin' : 'pin', r.id, r.pin ? 'إلغاء التثبيت' : 'تثبيت في الأعلى', 1) + (r.rating >= 4 ? btn('img', r.id, 'صورة للنشر', 1) : '') + btn('hide', r.id, 'إخفاء', 1);
    return '<article class="rv-i"><div class="t"><span><b>' + esc(r.name) + '</b> ' + stars(r.rating) + ' ' + (r.got ? chip('استلم عاملته', 'v') : chip('لم يستلم عاملة بعد', 'n')) + (k === 'low' ? r.fu_by ? ' ' + chip('استلمها: ' + esc(r.fu_by), 'u') : '' : (w ? ' ' + chip('تنتظر موافقتك', 'o') : r.hidden ? ' ' + chip('مخفي', 'r') : '') + (r.pin ? ' ' + chip('مثبّت', 'o') : '')) + '</span><small>' + ago(r.updated_at) + ' · <bdi dir="ltr">' + esc(r.phone) + '</bdi></small></div><p class="c">' + esc(r.comment) + '</p>' + (p ? '<small>' + p + '</small>' : '') +
      (w && k !== 'low' && /[0-9٠-٩]{7}/.test(r.comment.replace(/[\s-]/g, '')) ? '<p class="w">⚠ فيه رقم طويل. تأكد أنه ليس جوالًا أو هوية قبل النشر.</p>' : '') + (r.reply && k !== 'low' ? '<div class="rp"><small>رد الشركة · ' + esc(r.reply_by) + '</small>' + esc(r.reply) + '</div>' : '') + (r.hidden ? '<small>سبب الإخفاء: ' + esc(r.hide_why || 'لم يُكتب') + ' · ' + esc(r.hidden_by) + '</small>' : '') + (r.fu_note ? '<div class="rp"><small>المتابعة · ' + esc(r.fu_by) + (r.fu_done_at ? ' · انتهت' : '') + '</small>' + esc(r.fu_note) + '</div>' : '') + '<div class="a">' + b + '</div></article>';
  }
  function avg(L, k) { var v = L.map(function (r) { return r[k]; }).filter(Boolean); return v.length ? (v.reduce(function (a, b) { return a + b; }, 0) / v.length).toFixed(1) : '—'; }
  function shown() { return S.d.rows.filter(function (r) { return !r.hidden && r.ok_at; }); }
  function all() {
    var R = S.d.rows, W = R.filter(wait), L = R.filter(low), O = shown(), H = R.filter(function (r) { return r.hidden; });
    function k(l, v, c) { return '<div><small>' + l + '</small><strong class="' + (c || '') + '">' + v + '</strong></div>'; }
    var h = '<div class="bt-k">' + k('متوسط التقييم الظاهر', O.length ? avg(O, 'rating') + ' / 5' : '—', 'v') + k('ظاهرة للزوار', O.length) + k('تنتظر موافقتك', W.length, W.length ? 'o' : '') + k('تحتاج متابعة', L.length, L.length ? 'r' : '') + '</div>';
    if (W.length) h += '<section class="bt-p hot"><h2>⏳ تنتظر موافقتك</h2><p>لا تظهر للزوار قبل النشر. أخفِ الرأي إذا كان فيه إساءة أو معلومات خاصة، والرأي السلبي المحترم يُنشر مع رد.</p>' + W.map(function (r) { return item(r); }).join('') + '</section>';
    if (L.length) h += '<section class="bt-p rv-low"><h2>📞 تحتاج متابعة</h2><p>تقييم نجمة أو نجمتين. تواصل مع العميل واكتب ما تم.</p>' + L.map(function (r) { return item(r, 'low'); }).join('') + '</section>';
    var V = S.f === 'on' ? O : H, q = J.norm(S.q), M = V.filter(function (r) { return !q || J.norm(r.name + ' ' + r.phone + ' ' + r.comment).indexOf(q) >= 0; }).sort(function (a, b) { return b.pin - a.pin; });
    return h + '<section class="bt-p"><div class="bt-h"><h2>⭐ الآراء</h2><label>عرض <select data-rfl="1"><option value="on"' + (S.f === 'on' ? ' selected' : '') + '>ظاهرة للزوار (' + O.length + ')</option><option value="off"' + (S.f === 'off' ? ' selected' : '') + '>مخفية (' + H.length + ')</option></select></label></div>' + (V.length > 5 ? '<input type="search" class="bt-s" data-rq="1" aria-label="بحث في الآراء" placeholder="الاسم أو الجوال أو كلمة من الرأي" value="' + esc(S.q) + '">' : '') + '<div data-rlist>' + rows(M) + '</div></section>';
  }
  function rows(M) { return M.length ? M.slice(0, S.more ? 999 : 20).map(function (r) { return item(r); }).join('') + (M.length > 20 && !S.more ? '<button type="button" class="bt-b l" data-rmore="1">عرض الباقي (' + (M.length - 20) + ')</button>' : '') : '<div class="bt-n">' + (S.q ? 'لا توجد نتيجة' : S.f === 'on' ? 'لا توجد آراء ظاهرة بعد. اطلب رأي من استلم عاملته من تبويب «طلب الرأي».' : 'لا توجد آراء مخفية') + '</div>'; }
  function asks() {
    var A = S.d.asks.slice().sort(function (a, b) { return !!a.at - !!b.at; }), V = S.askAll ? A : A.slice(0, 30);
    return '<section class="bt-p"><div class="bt-h"><div><h2>💬 استلموا العاملة ولم يكتبوا رأيهم</h2><p>يفتح الزر رسالة جاهزة في واتساب، وأنت تضغط إرسال. يختفي الاسم عندما يكتب رأيه.</p></div><a class="bt-b l" href="#/WhatsBot" data-rtpl="1">تعديل نص الرسالة</a></div><details class="rv-m"><summary>نص الرسالة كما تصل للعميل</summary><div class="bt-m">' + esc(T.fill(T.cur('review'), { cust_name: 'محمد', worker_name: 'ماري', ref: 100, cust_due: 0 })) + '</div></details>' +
      (A.length ? '<table class="bt-t"><thead><tr><th>العميل</th><th>الطلب</th><th>الاستلام</th><th><span class="bt-sr">الإجراء</span></th></tr></thead><tbody>' + V.map(function (o) {
        var old = o.at && Date.now() - new Date(o.at) > 7 * 864e5;
        return '<tr' + (o.at ? ' class="dn"' : '') + '><td><b>' + esc(o.cust_name) + '</b><small><bdi dir="ltr">' + esc(o.cust_phone) + '</bdi></small></td><td>#' + o.ref + '<small>' + esc(o.worker_name) + '</small></td><td>' + ago(o.stage_at) + '</td><td class="a">' + (o.at ? '<small>✓ طلب رأيه ' + esc(o.by) + ' ' + ago(o.at) + '</small>' : '') + (!o.at || old ? '<a class="bt-b ' + (old ? 'l' : 'g') + '" data-rask="1" target="_blank" rel="noopener" href="' + esc(T.href(o.cust_phone, T.text('review', o))) + '">💬 ' + (old ? 'تذكير' : 'طلب رأيه') + '</a>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' + (A.length > V.length ? '<button type="button" class="bt-b l" data-raskall="1">عرض الباقي (' + (A.length - V.length) + ')</button>' : '') : '<div class="bt-n">لا أحد ينتظر طلب رأيه الآن</div>') + '</section>';
  }
  function report() {
    var R = S.d.rows, n = R.length, H = R.filter(function (r) { return r.hidden; }); function k(l, v) { return '<div><small>' + l + '</small><strong>' + v + '</strong></div>'; }
    return '<p class="rv-z">تشمل كل الآراء: الظاهرة والمخفية والمنتظرة</p><div class="bt-k">' + k('التقييم العام', n ? avg(R, 'rating') + ' / 5' : '—') + Object.keys(PART).map(function (x) { return k(PART[x], n ? avg(R, 'r_' + x) : '—'); }).join('') + '</div><div class="bt-2"><section class="bt-p"><h2>توزيع النجوم</h2>' + [5, 4, 3, 2, 1].map(function (s) { var c = R.filter(function (r) { return r.rating === s; }).length; return '<div class="rv-bar"><span>' + s + ' ★</span><i><b style="width:' + (n ? Math.round(c / n * 100) : 0) + '%"></b></i><span>' + c + '</span></div>'; }).join('') + '</section><section class="bt-p"><h2>طلب الرأي</h2><p>طلبت رأيهم: <b>' + S.d.sent + '</b></p><p>كتبوا رأيهم بعد الطلب: <b>' + S.d.back + '</b></p><h3>الآراء المخفية: ' + H.length + '</h3>' + H.map(function (r) { return '<p>' + stars(r.rating) + ' ' + esc(r.name) + ' · ' + esc(r.hide_why || 'لم يُكتب السبب') + '</p>'; }).join('') + '</section></div>';
  }
  function html() {
    var h = '<i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>آراء العملاء</h1><p class="mut">اطلب رأي العميل بعد الاستلام، وراجعه قبل ظهوره للزوار، ورد عليه</p></div></header>';
    if (!S.d) return h + '<section class="bt-p bt-n"' + (S.err ? ' role="alert"' : '') + '>' + (S.err ? esc(S.err) : 'جارٍ تجهيز البيانات…') + '</section>';
    function tb(k, t, c) { return '<button type="button" role="tab" aria-selected="' + (S.tab === k) + '" data-rtab="' + k + '">' + t + (c ? ' <b>' + c + '</b>' : '') + '</button>'; }
    return h + '<div class="bt-tabs" role="tablist">' + tb('all', 'الآراء', S.d.rows.filter(function (r) { return wait(r) || low(r); }).length) + tb('ask', 'طلب الرأي', S.d.asks.filter(function (o) { return !o.at; }).length) + tb('rep', 'التقرير') + '</div>' + ({ all: all, ask: asks, rep: report }[S.tab])();
  }
  function paint(force) {
    var el = document.querySelector('.rv-w'), a = document.activeElement; if (!on() || !el) return;
    if (!force && a && el.contains(a) && /INPUT|SELECT/.test(a.tagName)) { S.sig = ''; return; }
    el.innerHTML = html();
  }
  var PAGE = { t: 'آراء العملاء', r: function () { if (Date.now() - S.at > 3000) setTimeout(load, 0); return '<div class="bt-w rv-w">' + html() + '</div>'; } };
  (function reg() { var u = U(); if (!u.P) return setTimeout(reg, 80); u.P.CustReviews = PAGE; if (u.NEW && u.NEW.indexOf('CustReviews') < 0) u.NEW.push('CustReviews'); if (on() && window.XP_HOST && XP_HOST.reopen) XP_HOST.reopen(); })();
  setInterval(function () { if (on() && !document.hidden && !S.saving) load(); }, 30000);

  var ASK = {
    showr: ['نشر الرأي مع رد', 'رد الشركة · يظهر للزوار', 'نشر', '✅ نُشر الرأي مع الرد', 'show'], reply: ['رد الشركة', 'الرد · يظهر للزوار', 'حفظ الرد', '✅ حُفظ الرد'],
    hide: ['إخفاء الرأي', 'سبب الإخفاء · يراه الموظفون فقط', 'إخفاء', '✅ أُخفي الرأي'], note: ['ما تم مع العميل', 'يراه الموظفون فقط', 'حفظ', '✅ حُفظت الملاحظة'], done: ['إنهاء المتابعة', 'ما تم مع العميل · يراه الموظفون فقط', 'انتهت المتابعة', '✅ انتهت المتابعة']
  };
  function ask(a, r) {
    var c = ASK[a], d = document.createElement('dialog'); d.className = 'jjd'; d.dir = 'rtl'; var v = a === 'reply' ? r.reply : a === 'note' || a === 'done' ? r.fu_note : '';
    d.innerHTML = '<form><h2>' + c[0] + '</h2><p>' + esc(r.name) + ' · ' + stars(r.rating) + '<br>' + esc(r.comment) + '</p>' + (a === 'hide' ? '<div class="bt-v">' + ['إساءة أو ألفاظ غير لائقة', 'معلومات خاصة', 'لا يخص الشركة'].map(function (x) { return '<button type="button" data-w="' + x + '">' + x + '</button>'; }).join('') + '</div>' : '') + '<label>' + c[1] + '<textarea name="t" rows="4" maxlength="500">' + esc(v || '') + '</textarea></label><p class="jje" role="alert"></p><div><button type="submit" class="xbt" data-bsave>' + c[2] + '</button>' + (a === 'reply' && r.reply ? '<button type="button" class="xbt ghost" data-bsave data-del="1">حذف الرد</button>' : '') + '<button type="button" class="xbt ghost" data-x="1">إلغاء</button></div></form>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); function bad(m) { d.querySelector('.jje').textContent = m; } function fin() { d.close(); }
    d.addEventListener('click', function (e) { var w = e.target.closest('[data-w]'); if (w) d.querySelector('textarea').value = w.dataset.w; if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-del]')) act(r.id, 'reply', '', '✅ حُذف الرد', fin, bad); });
    d.addEventListener('submit', function (e) { e.preventDefault(); var t = e.target.t.value.trim(); if (!t) return bad(a === 'hide' ? 'اكتب سبب الإخفاء' : a === 'showr' || a === 'reply' ? 'اكتب الرد' : 'اكتب ما تم مع العميل'); act(r.id, c[4] || a, t, c[3], fin, bad); });
    d.showModal();
  }
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('.rv-w [data-rask]'); if (l) { setTimeout(function () { S.busy = false; load(); }, 1500); return; }
    var b = e.target.closest && e.target.closest('.rv-w button'); if (!b || b.disabled) return; var d = b.dataset;
    if (d.rtab) { S.tab = d.rtab; paint(true); } else if (d.rmore) { S.more = true; paint(true); } else if (d.raskall) { S.askAll = true; paint(true); }
    else if (d.ract) {
      var r = row(d.rid); if (!r) return; if (d.ract === 'img') return share(r); if (ASK[d.ract]) return ask(d.ract, r);
      act(r.id, d.ract, '', { show: '✅ نُشر الرأي', pin: '✅ ثُبّت في الأعلى', unpin: '✅ أُلغي التثبيت', take: '✅ استلمت المتابعة' }[d.ract]);
    }
  });
  document.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.rfl) { S.f = e.target.value; S.q = ''; S.more = false; paint(true); } });
  document.addEventListener('input', function (e) { if (!e.target.dataset || !e.target.dataset.rq) return; S.q = e.target.value; var q = J.norm(S.q); document.querySelector('[data-rlist]').innerHTML = rows(S.d.rows.filter(function (r) { return (S.f === 'on' ? !r.hidden && r.ok_at : r.hidden) && J.norm(r.name + ' ' + r.phone + ' ' + r.comment).indexOf(q) >= 0; })); });

  /* ---------- صورة للنشر ---------- */
  function poster(r) {
    var N = '"IBM Plex Sans Arabic",Tajawal,"Segoe UI",Tahoma,sans-serif', W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    var logo = new Promise(function (y, n) { var i = new Image(); i.onload = function () { y(i); }; i.onerror = n; i.src = 'logo-mhr.webp?v=h1'; });
    return Promise.all([logo, document.fonts ? document.fonts.load('700 50px ' + N, 'رأي').catch(function () { }) : null]).then(function (R) {
      var i = R[0], lh = 190, lw = lh * i.width / i.height, t = '«' + r.comment.replace(/\s+/g, ' ') + '»', s = 64, L;
      g.fillStyle = '#0E2747'; g.fillRect(0, 0, W, H); g.fillStyle = '#E3B24C'; g.fillRect(0, 0, W, 14); g.fillRect(0, H - 120, W, 120);
      g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(W / 2 - lw / 2 - 30, 70, lw + 60, lh + 36, 28); else g.rect(W / 2 - lw / 2 - 30, 70, lw + 60, lh + 36); g.fill(); g.drawImage(i, W / 2 - lw / 2, 88, lw, lh);
      g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#F2B544'; g.font = '700 96px ' + N; g.fillText('★'.repeat(r.rating), W / 2, 440);
      for (; s >= 30; s -= 4) { g.font = '700 ' + s + 'px ' + N; L = ['']; t.split(' ').forEach(function (w) { var n = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(n).width > 920 && L[L.length - 1]) L.push(w); else L[L.length - 1] = n; }); if (L.length * s * 1.5 <= 560) break; }
      var y = 500 + (560 - L.length * s * 1.5) / 2 + s; g.fillStyle = '#fff'; L.forEach(function (x) { g.fillText(x, W / 2, y); y += s * 1.5; });
      g.fillStyle = '#D6E2F2'; g.font = '400 42px ' + N; g.fillText(String(r.name).split(' ')[0] + (r.got ? ' · عميل استلم عاملته' : ''), W / 2, 1150); g.fillStyle = '#0B1B2E'; g.font = '700 46px ' + N; g.fillText('شركة أصايل المنصورة للاستقدام', W / 2, H - 44);
      return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(); }, 'image/png'); });
    });
  }
  function share(r) {
    if (S.mk) return; S.mk = true; toast('جارٍ تجهيز الصورة…');
    poster(r).then(function (b) {
      S.mk = false; var u = URL.createObjectURL(b), d = document.createElement('dialog'), f = new File([b], 'رأي-عميل.png', { type: 'image/png' }), can = navigator.canShare && navigator.canShare({ files: [f] }); d.className = 'jjd rv-sh'; d.dir = 'rtl';
      d.innerHTML = '<h2>🖼 صورة للنشر</h2><p>استأذن العميل قبل نشر رأيه.</p><img alt="صورة رأي العميل" src="' + u + '"><div><a class="xbt" download="رأي-عميل.png" href="' + u + '">تحميل الصورة</a>' + (can ? '<button type="button" class="xbt ghost" data-s="1">مشاركة</button>' : '') + '<button type="button" class="xbt ghost" data-x="1">إغلاق</button></div>';
      document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); URL.revokeObjectURL(u); }); d.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-s]')) navigator.share({ files: [f] }).catch(function () { }); }); d.showModal();
    }, function () { S.mk = false; toast('⚠ تعذّر تجهيز الصورة. حاول مرة ثانية.'); });
  }

  var css = document.createElement('style');
  css.textContent = '.rv-st{display:inline-flex;gap:1px;direction:rtl}.rv-st i{font-style:normal;color:#A9B4C4}.rv-st .on{color:#F2B544}.rv-w .rv-st .on,.jjd .rv-st .on{color:#B97700}' +
    '.rv-sec .lwrap{max-width:1100px;margin:0 auto}.rv-hd{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}.rv-hd h2,.rv-hd p{margin:0}.rv-av{display:flex;align-items:center;gap:8px}.rv-av b{font-size:28px;color:#F2B544}.rv-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:12px;margin-bottom:16px}.rv-gr article{background:rgba(255,255,255,.06);border:1px solid rgba(160,180,210,.25);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;min-width:0;overflow-wrap:anywhere}.rv-gr p{margin:0;line-height:1.7;white-space:pre-line}.rv-gr footer{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:13px}.rv-gr .g{color:#7FE0A8}.rv-gr .rp{background:rgba(255,255,255,.08);border-radius:10px;padding:8px 12px;white-space:pre-line}.rv-gr .rp b{display:block;color:#F2B544;font-size:13px}' +
    '.rv-fm{display:flex;justify-content:center}.rv-cta{text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:12px}.rv-cta p{margin:0;font-weight:700}.rv-x{background:none;border:1px solid currentColor;border-radius:10px;padding:8px 16px;color:inherit;font:inherit;cursor:pointer}' +
    '.rv-f{width:100%;max-width:520px;box-sizing:border-box;background:#0E2747;color:#E6EEF8;border:1px solid rgba(160,180,210,.35);border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:10px}.rv-f h3{margin:0;color:#fff;font-size:20px}.rv-f>div:last-child{display:flex;gap:8px;align-items:center}.rv-f textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1.5px solid #B9C5D6;padding:10px;font:inherit;background:#fff;color:#0B1F3A}.rv-f small{color:#C9D6E6}.rv-er{color:#FFB4AC;margin:0;min-height:1.3em}.rv-pk{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.rv-pk div{display:flex}.rv-pk button{background:none;border:0;padding:4px 5px;font-size:27px;line-height:1.15;color:#8396AF;cursor:pointer}.rv-pk.big button{font-size:35px}.rv-pk .on{color:#F2B544}.rv-pk button:focus-visible{outline:2px solid #fff}#app #rvmy{max-width:1010px;margin:18px auto;padding:0;background:none;border:0}' +
    '.rv-w .bt-c.n{background:#E9EDF3;color:#42526A}.rv-low{border:2px solid #E0A39D}.rv-i{border-top:1px solid #E8EDF4;padding:12px 0;overflow-wrap:anywhere}.rv-i .t{display:flex;justify-content:space-between;gap:6px 12px;flex-wrap:wrap}.rv-i small{color:#4A5A70;font-size:13px}.bt-p .rv-i .c{color:#0B1F3A;font-size:16px;margin:6px 0;white-space:pre-line}.bt-p .rv-i .w{color:#7A4E00;font-weight:700}.rv-i .rp{background:#F3F6FA;border-radius:10px;padding:8px 12px;margin:8px 0;white-space:pre-line}.rv-i .rp small{display:block}.rv-i .a{margin-top:8px}.rv-m{margin-bottom:12px}.rv-m summary{cursor:pointer;color:#1E5BB8;font-weight:700;margin-bottom:6px}.rv-z{margin:0 0 12px;color:#4A5A70}.rv-bar{display:grid;grid-template-columns:44px 1fr 34px;gap:10px;align-items:center;margin:9px 0}.rv-bar i{display:block;height:12px;background:#E8EDF4;border-radius:99px;overflow:hidden}.rv-bar b{display:block;height:100%;background:#E3A52C}.rv-sh img{display:block;max-width:100%;max-height:58vh;margin:0 auto 12px;border-radius:10px}.rv-sh>div{display:flex;gap:8px;flex-wrap:wrap}';
  document.head.appendChild(css);
})();
