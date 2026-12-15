/* trial/swap.js · تغيير العاملة بعد الفحص الطبي · طلب علي 15/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   الموظف: بعد «أرسل للعميل ليختار البديلة» تظهر رسالة الواتساب جاهزة، ويبقى زرها في البطاقة حتى يختار العميل.
   العميل: كل عميل مسجّل يختار البديلة من «طلباتي» حتى لو كان طلبه من قبل البرنامج (cust_medical_mine).
   الإشعار: يصل للجرس 🔔 من قاعدة البيانات عند اختيار العميل (private.med_pick).
   يعدّل z19 قبل تحميله، فيجب تحميله قبل z19. */
(function () {
  'use strict';
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---- الموظف: الرسالة ---- */
  function msg(t) {
    return 'السلام عليكم ورحمة الله وبركاته\nشركة أصايل المنصورة للاستقدام\n\nمرحبًا ' + (t.cust_name || '') + '،\n' +
      'العاملة ' + (t.worker_name || '') + ' لم تجتز مرحلة الفحص الطبي، ولذلك نرغب منك التوجه للبرنامج واختيار عاملة أخرى، أو اطلب من الموظف تغييرها لك حسب المواصفات، وذلك لإتمام إجراءاتك في أسرع وقت.\n\n' +
      'رابط البرنامج: ' + location.origin + '/#/CustomerLogin\n\nوشكرًا.';
  }
  function href(t) { return 'https://wa.me/' + String(t.cust_phone || '').replace(/\D/g, '').replace(/^0/, '966') + '?text=' + encodeURIComponent(msg(t)); }
  window.XP_SWAP = {
    link: function (t, sm) { return '<a class="xbt' + (sm ? ' sm' : '') + ' z19wab" target="_blank" rel="noopener" href="' + esc(href(t)) + '">💬 إرسال الرسالة للعميل مرة أخرى</a>'; },
    open: function (u, t) {
      u.drawer('💬 إبلاغ العميل بتغيير العاملة · طلب #' + t.ref, '<div class="z15f"><p class="full z33warn">سُجّل أن <b>' + esc(t.worker_name) + '</b> لم تجتز الفحص الطبي. بقي إرسال الرسالة للعميل <b>' + esc(t.cust_name) + '</b>.</p>' +
        '<pre class="full z19msg">' + esc(msg(t)) + '</pre>' +
        '<a class="xbt full z19wab" target="_blank" rel="noopener" href="' + esc(href(t)) + '">💬 إرسال الرسالة للعميل على واتساب</a>' +
        '<p class="mut sm full">إذا اختار العميل البديلة من البرنامج يصلك إشعار في الجرس 🔔 باسم العاملة الجديدة.</p></div>');
    },
    by: function (t) { var l = (t.replaced || []).slice(-1)[0]; return l && l.by === 'اختيار العميل' ? ' · اختارها العميل' : ''; }
  };
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z19 = MP.z19 || []).push(
    ['I(t,"✅ أُبلغ العميل: يختار البديلة من حسابه · طلب #"+a.ref)', 'I(t,"✅ سُجّل عدم اجتياز الفحص · أرسل الرسالة للعميل · طلب #"+a.ref)&&window.XP_SWAP.open(x(),a)'],
    ['⏳ مُرسل للعميل · بانتظار اختياره</span>\'', '⏳ مُرسل للعميل · بانتظار اختياره</span>\'+window.XP_SWAP.link(t)'],
    ['بانتظار اختيار العميل للبديلة</span>\'', 'بانتظار اختيار العميل للبديلة</span>\'+window.XP_SWAP.link(t,1)'],
    ['h(t.replaced[t.replaced.length-1].from)+"</span>"', 'h(t.replaced[t.replaced.length-1].from)+window.XP_SWAP.by(t)+"</span>"']);

  /* ---- العميل: اختيار البديلة ---- */
  var S = { at: 0, busy: 0, tok: '', d: [], k: '' };
  function U() { return window.XP_U || {}; }
  function route() { return (location.hash.match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function tok() {
    try {
      var c = JSON.parse(localStorage.getItem('asayel-ctok') || 'null'), u = U().cust && U().cust();
      return c && u && c.ph === u.ph ? c.t : '';
    } catch (e) { return ''; }
  }
  function rpc(n, p) {
    return fetch(SB + '/rest/v1/rpc/' + n, { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' }, body: JSON.stringify(p) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d && d.message || 'تعذّر الاتصال · حاول مرة أخرى'); return d; }); });
  }
  function idx(w) { var C = U().CANDS || []; for (var i = 0; i < C.length; i++) if (C[i].n === w.n && C[i].co === w.co) return i; return -1; }
  function pic(w) {
    var i = idx(w), c = i >= 0 ? U().CANDS[i] : null;
    return c && c.ph ? c.ph : w.photo ? (/^(https?:|data:)/.test(w.photo) ? w.photo : (window.XP_TRIAL_DB || SB) + '/storage/v1/object/public/cvs/' + String(w.photo).replace(/^\/+/, '')) : '';
  }
  function card(o, w) {
    var i = idx(w), p = pic(w);
    return '<article class="swc">' + (p ? '<img src="' + esc(p) + '" alt="صورة ' + esc(w.n) + '" loading="lazy">' : '<div class="swi">' + esc(String(w.n || '').charAt(0)) + '</div>') +
      '<b>' + esc(w.n) + '</b><span>' + esc(w.co) + (w.rel ? ' · ' + esc(w.rel) : '') + (w.age ? ' · ' + esc(w.age) + ' سنة' : '') + (+w.ex ? ' · خبرة ' + esc(w.ex) + ' سنة' : ' · أول مرة') + '</span>' +
      (i >= 0 ? '<button type="button" class="xbt swg" data-act="cvopen" data-i="' + i + '" data-cu="1">📄 السيرة الذاتية</button>' : '') +
      '<button type="button" class="xbt" data-swp="' + esc(w.id) + '" data-o="' + esc(o.id) + '" data-n="' + esc(w.n) + '">اختيار هذه العاملة</button></article>';
  }
  function html(home) {
    if (home) return '<a class="swa" href="#/RecMy"><b>⚠ العاملة لم تجتز الفحص الطبي</b><span>اختر عاملة بديلة من هنا ←</span></a>';
    return S.d.map(function (o) {
      return '<div class="swo"><h2>⚠ العاملة لم تجتز الفحص الطبي</h2><p>عاملتك السابقة «<b>' + esc(o.old) + '</b>» (طلب #' + esc(o.ref) + ') لم تجتز الفحص الطبي. اختر عاملة بديلة وتُربط بطلبك مباشرة، أو اطلب من موظف المكتب تغييرها لك حسب المواصفات.</p>' +
        (o.options.length ? '<div class="swg0">' + o.options.map(function (w) { return card(o, w); }).join('') + '</div>' : '<p>لا توجد حاليًا عاملات متاحات من نفس الجنسية والديانة. تواصل مع المكتب عبر واتساب ليساعدك.</p>') + '</div>';
    }).join('');
  }
  function tick() {
    var r = route(), old = document.getElementById('swmy'), t = r === 'RecMy' || r === 'CustHome' ? tok() : '';
    if (!t || document.getElementById('z24med')) { if (old) old.remove(); return; }
    if (S.tok !== t) { S.tok = t; S.at = 0; S.d = []; }
    if (!S.busy && Date.now() - S.at > 30000) {
      S.busy = 1;
      rpc('cust_medical_mine', { p_token: t }).then(function (d) { S.busy = 0; S.at = Date.now(); if (S.tok === t) S.d = Array.isArray(d) ? d : []; tick(); }, function () { S.busy = 0; S.at = Date.now(); });
    }
    var m = document.querySelector('#app main') || document.querySelector('#app');
    if (!S.d.length || !m) { if (old) old.remove(); return; }
    var k = r + JSON.stringify(S.d) + (U().CANDS || []).length;
    if (old && S.k === k && m.contains(old)) return;
    if (old) old.remove();
    S.k = k;
    var el = document.createElement('section'); el.id = 'swmy'; el.dir = 'rtl'; el.className = 'av-panel'; el.innerHTML = html(r === 'CustHome');
    var tb = m.querySelector('.rtop, header, nav');
    m.insertBefore(el, tb && tb.parentNode === m ? tb.nextSibling : m.firstChild);
  }
  setInterval(tick, 1200);
  window.addEventListener('hashchange', function () { setTimeout(tick, 60); });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-swp]'); if (!b) return;
    ev.preventDefault();
    if (!confirm('اختيار «' + b.dataset.n + '» بديلةً لعاملتك؟\nستُربط بطلبك مباشرة وتبدأ إجراءات فحصها الطبي.')) return;
    document.querySelectorAll('[data-swp]').forEach(function (x) { x.disabled = true; });
    rpc('cust_medical_pick_mine', { p_token: tok(), p_id: b.dataset.o, p_cv: b.dataset.swp }).then(function (d) {
      U().toast && U().toast('✓ تم ربط «' + d.worker + '» بطلبك'); setTimeout(function () { location.reload(); }, 1200);
    }, function (e) {
      document.querySelectorAll('[data-swp]').forEach(function (x) { x.disabled = false; });
      U().toast && U().toast(e.message); S.at = 0;
    });
  });
  var css = document.createElement('style');
  css.textContent = '#app #swmy{max-width:1010px;margin:18px auto;padding:0;display:flex;flex-direction:column;gap:14px;background:none;border:0;box-shadow:none}' +
    '.swo,.swa{background:#0E2747;color:#E6EEF8;border:1px solid rgba(255,255,255,.12);border-inline-start:4px solid #F5B547;border-radius:16px;padding:18px 20px}' +
    '.swo h2,.swa b{color:#FFD08A;margin:0 0 6px;font-size:21px}.swo p{color:#C9D6E6;line-height:1.8;margin:0}.swo p b{color:#fff}' +
    '.swa{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;text-decoration:none}.swa b{margin:0;font-size:17px}.swa span{font-weight:700}' +
    '.swg0{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-top:14px}' +
    '.swc{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px;text-align:center}.swc b{color:#fff}.swc span{font-size:13px;color:#9FB3CC}' +
    '.swc img,.swi{width:100%;height:220px;border-radius:12px;object-fit:cover;object-position:center top;background:#0A2140;display:grid;place-items:center;font-size:40px;color:#9FB3CC}' +
    '.swc .swg{background:transparent;border:1px solid rgba(255,255,255,.25);color:#E6EEF8}.swc button:first-of-type{margin-top:auto}';
  document.head.appendChild(css);
})();
