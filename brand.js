/* الشعار الرسمي واسم الشركة في كل البرنامج (بطلب علي 2026-12-09).
   - يستبدل شعار القطرة القديم (M.H.R) بالشعار الرسمي أينما ظهر.
   - يغيّر «مكتب أصايل المنصورة» إلى «شركة أصايل المنصورة للاستقدام» في النصوص ورسائل واتساب.
   - يضع الشعار أعلى أوراق الطباعة التي تفتحها الصفحات في نافذة جديدة.
   الوحدات المشتركة بين الموقعين لا تُعدَّل؛ هذا الملف يعمل فوقها، فيبقى لكل موقع قراره.
   نسخة التجريبي (طلب علي 14/12/2026): الشعار الجديد (الحصان والكرة الأرضية) من trial/logo، وفي كل المطبوعات.
   tools/make-trial.py يضعها مكان brand.js والصور القديمة. */
(function () {
  if (window.XP_BRAND) return; window.XP_BRAND = 1;
  var CO = 'شركة أصايل المنصورة للاستقدام';
  var RX = /مكتب\s*أصايل\s*المنصورة(\s*للاستقدام)?/g;
  var MARK = 'logo-mark.webp?v=h1', FULL = 'logo-mhr.webp?v=h1', PRINT = 'logo-print.webp?v=h1';
  var printSrc = new URL(PRINT, location.href).href;

  /* «مدير المكتب» اسم حساب موظف يظهر أسفل التقارير؛ يُعرض «مدير الشركة» (بطلب علي) */
  function fix(s) { return typeof s === 'string' && s.indexOf('مكتب') >= 0 ? s.replace(RX, CO).replace(/مدير\s*المكتب/g, 'مدير الشركة') : s; }
  function fixUrl(u) {
    if (typeof u !== 'string' || u.indexOf('%') < 0) return fix(u);
    try { return u.replace(/([?&]text=)([^&#]*)/, function (m, k, v) { return k + encodeURIComponent(fix(decodeURIComponent(v))); }); } catch (e) { return u; }
  }

  /* صورة الطباعة تُقرأ مسبقًا لتظهر فورًا في نافذة الطباعة */
  try { fetch(PRINT).then(function (r) { return r.blob(); }).then(function (b) { b = new Blob([b], { type: 'image/webp' }); var fr = new FileReader(); fr.onload = function () { printSrc = fr.result; }; fr.readAsDataURL(b); }).catch(function () { }); } catch (e) { }

  window.XP_LOGO_PRINT = function (h) { return '<img src="' + printSrc + '" alt="" style="height:' + (h || 56) + 'px;vertical-align:middle;margin-inline-end:10px">'; };

  /* طباعة أي جدول من زر «طباعة» العام: كانت بلا شعار */
  /* أوراق الطباعة داخل إطار مخفي: يُجهَّز مستند الإطار لحظة فتحه */
  try {
    var cd = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentDocument');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentDocument', { configurable: true, get: function () {
      var d = cd.get.call(this); if (d && !this.getAttribute('src')) try { patchDoc(d); } catch (e) { } return d; } });
  } catch (e) { }
  /* طباعة الصفحة نفسها (مثل تقرير الاستقدام): رأس بالشعار يظهر على الورق فقط */
  window.addEventListener('beforeprint', function () {
    if (document.getElementById('brdph') || !/^#\/(?!Landing|Customer|Cust|Home)/.test(location.hash)) return;
    var d = document.createElement('div'); d.id = 'brdph'; d.innerHTML = window.XP_LOGO_PRINT(64) + '<b>' + CO + '</b>';
    document.body.insertBefore(d, document.body.firstChild);
  });
  window.addEventListener('afterprint', function () { var d = document.getElementById('brdph'); if (d) d.remove(); });

  /* ---------- الشعار ---------- */
  function img(sz) {
    var i = document.createElement('img'); i.alt = CO; i.className = 'brd-logo'; i.decoding = 'async';
    if (sz >= 48) { i.src = FULL; i.style.height = Math.round(sz * 1.25) + 'px'; }
    else { i.src = MARK; i.style.height = Math.max(28, Math.round(sz * 1.5)) + 'px'; }
    return i;
  }
  function isOld(svg) {
    if (svg.getAttribute('viewBox') === '0 0 100 118') return true;
    var t = svg.querySelector('text'); return !!(t && t.textContent.replace(/\s/g, '') === 'M.H.R');
  }
  function swapLogos(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('svg').forEach(function (s) {
      if (!s.isConnected || !isOld(s)) return;
      var w = parseFloat(s.getAttribute('width')) || s.getBoundingClientRect().width || 30;
      s.replaceWith(img(w));
    });
    document.querySelectorAll('.z28rl').forEach(function (d) {
      if (d.querySelector('img')) return;
      d.textContent = ''; var i = document.createElement('img'); i.src = FULL; i.alt = CO; i.className = 'brd-logo'; i.style.height = '96px'; d.appendChild(i);
      d.classList.add('brd-z28');
    });
  }

  /* ---------- النصوص ---------- */
  function fixText(root) {
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n, hit = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('مكتب') >= 0 && fix(n.nodeValue) !== n.nodeValue) hit.push(n);
    hit.forEach(function (t) { t.nodeValue = fix(t.nodeValue); });
    (root || document).querySelectorAll('a[href*="wa.me"],a[href*="whatsapp"]').forEach(function (a) {
      var h = a.getAttribute('href'), f = fixUrl(h); if (f !== h) a.setAttribute('href', f);
    });
    (root || document).querySelectorAll('textarea,input[type=text]').forEach(function (el) {
      if (el.value && el.value.indexOf('مكتب') >= 0) { var v = fix(el.value); if (v !== el.value) el.value = v; }
    });
  }

  var queued = false;
  function run() { queued = false; if (!document.body) return; swapLogos(document); fixText(document.body); }
  function later() { if (!queued) { queued = true; requestAnimationFrame(run); } }

  /* رسائل واتساب التي تُبنى لحظة الضغط */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href'), f = fixUrl(h); if (f !== h) a.setAttribute('href', f);
  }, true);
  var open0 = window.open;
  window.open = function (u) {
    var args = [].slice.call(arguments); args[0] = fixUrl(u);
    var w = open0.apply(window, args);
    if (w && (!u || u === 'about:blank')) try { patchDoc(w.document); } catch (e) { }
    return w;
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      var cw = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = function (t) { return cw(fix(t)); };
    }
  } catch (e) { }

  /* أوراق الطباعة في نافذة جديدة: الشعار في أعلاها والاسم الصحيح */
  function patchDoc(d) {
    if (!d || d.__brd) return; d.__brd = 1;
    var w0 = d.write.bind(d), done = false;
    d.write = function () {
      var s = fix([].join.call(arguments, ''));
      if (!done && /<body[^>]*>/i.test(s)) {
        if (s.indexOf(printSrc) >= 0 || s.indexOf('logo-print') >= 0) { done = true; return w0(s); } /* الشعار موجود أصلًا */
        done = true;
        s = s.replace(/<body[^>]*>/i, function (b) {
          if (s.indexOf('<header><div class="co">') >= 0) return b; /* تقارير الإيواء والأرشيف: الشعار في رأس كل صفحة */
          return b + '<div style="text-align:center;margin:0 0 10px"><img src="' + printSrc + '" alt="' + CO + '" style="height:78px">' +
            (s.indexOf('أصايل') < 0 ? '<div style="font-weight:700;font-size:15px">' + CO + '</div>' : '') + '</div>';
        }).split('<header><div class="co">').join('<header><img src="' + printSrc + '" alt="" style="height:52px;display:block;margin:0 auto 2px"><div class="co">');
      }
      return w0(s);
    };
    d.writeln = function () { return d.write([].join.call(arguments, '') + '\n'); };
  }

  window.XP_BRAND_DOC = patchDoc;

  /* أيقونة المتصفح */
  function icon() {
    var l = document.querySelector('link[rel="icon"]');
    if (l && l.getAttribute('href').indexOf('logo-icon') < 0) l.setAttribute('href', 'logo-icon.png?v=h1');
  }

  function boot() {
    var st = document.createElement('style');
    /* خلفية بيضاء خلف الشعار: ألوانه (كحلي وذهبي) لا تُقرأ على الخلفيات الداكنة */
    st.textContent = '#brdph{display:none}@media print{#brdph{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 0 8px;font-size:18px;color:#0E2747}}.brd-logo{display:block;width:auto;max-width:100%;flex:none;object-fit:contain;background:#fff;border-radius:9px;padding:3px 6px;box-sizing:content-box}' +
      /* أعلى الصفحة الرئيسية: الشعار أعرض من القديم، فكان اسم الشركة يتمدد فوق أزرار القائمة */
      /* اسم الشركة كاملًا يظهر دائمًا؛ تحت 1840px لا تتسع أزرار القائمة بجانبه فتُجمع في زر «القائمة» (نفس شكل الشاشات الصغيرة) */
      '.lbr .brd-logo{height:48px!important}@media (max-width:640px){.lbr .brd-logo{height:40px!important}}@media (min-width:1181px){.lbr{flex-shrink:0}}' +
      '@media (min-width:641px) and (max-width:1840px){.ltop{flex-wrap:wrap}}' +
      '@media (min-width:1181px) and (max-width:1840px){.lmh{display:inline-block;margin-inline-start:auto;order:2}.lpg .ltop .lbr{order:1}.lpg .ltop .lact{order:3}' +
      '.lmn{order:4;display:none;width:100%;flex-direction:column;align-items:stretch;gap:6px;margin:4px 0 6px;padding:10px;background:#0E2747;border:1px solid rgba(255,255,255,.1);border-radius:18px}.lmn.open{display:flex}' +
      '.lmb{width:100%;justify-content:flex-start;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.04);font-size:16px}.lmb i{margin-inline-start:auto;font-size:14px}.lmi{display:inline}' +
      '.lmp{position:static;min-width:0;box-shadow:none;border:0;background:transparent;padding:4px 6px 6px 0;margin-inline-start:14px;border-inline-start:2px solid rgba(61,139,255,.35);border-radius:0}.lmp::before{display:none}}' +
      '.labl .brd-logo,.ladd .brd-logo,.rlockp .brd-logo{padding:8px 12px;border-radius:14px;margin-inline:auto}' +
      '.brd-z28{background:#fff!important;border-radius:14px;padding:8px 14px;width:auto!important;height:auto!important;display:inline-flex!important;align-items:center;justify-content:center}';
    document.head.appendChild(st);
    icon(); run();
    new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
