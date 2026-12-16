/* trial/site.js · ما يراه العميل من صفحة «الإعلانات والعروض ومن نحن» · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   XP_SITE: الرقم الرئيسي والدوام والعنوان والمدة ومن نحن وقصتنا، والعروض السارية، وموظفو التواصل، من مكان واحد (الدالة co_public).
   الفارغ في الإعدادات يعني النص الأصلي هنا. يُحمَّل بعد trial/jiji.js وقبل z12 و rec-office (يعدّلهما).
   الصفحات القديمة ترسم نصوصها بنفسها، فيُطبَّق الجديد بعد الرسم على صفحات العميل فقط (لا تُمس بيانات صفحات الموظف). */
(function () {
  'use strict';
  if (window.XP_SITE) return;
  var DB = window.XP_TRIAL_DB || 'https://rmhkmutxptwdvcorcfyy.supabase.co', KEY = 'asayel-co';
  var OLD = ['0555037427', '0597841939', '0533317417', '0533969799', '0546555548'];
  var DEF = {
    ph: '0554258559', am: '9:00 – 12:00', pm: '4:00 – 8:00', dur: 'من 30 إلى 90 يومًا', map: 'https://maps.app.goo.gl/FynhPrBTfJQC6oG27',
    addr: 'نجران – حي الفيصلية – شارع الملك فيصل بن عبدالعزيز آل سعود – مقابل بوابة تدريب حرس الحدود بالأملاح',
    h: 'أصايل المنصورة للاستقدام… خبرة تتجاوز 15 عامًا، لجودة الاختيار وراحة البال.',
    t: 'من قلب نجران، انطلقت شركة أصايل المنصورة للاستقدام لتكون من أوائل الجهات العاملة في مجال الاستقدام بالمنطقة، مستندةً إلى خبرة تمتد لأكثر من خمسة عشر عامًا، نخدم من خلالها عملاءنا في جميع مناطق المملكة العربية السعودية دون استثناء.\nنؤمن بأن الاستقدام مسؤولية تبدأ بفهم احتياج كل أسرة، وأن ثقة العميل تُبنى بالوضوح وحسن التعامل والمتابعة المستمرة. لذلك نحرص على تقديم تجربة منظمة وميسّرة، نساعد فيها عملاءنا على اختيار ما يناسب احتياجاتهم، ونوضح لهم الإجراءات ونواكب طلباتهم بعناية واهتمام.\nونعتز بحصولنا على التقييم الذهبي في منصة مساند، ونضع رضا عملائنا في مقدمة أولوياتنا، مع الحرص على تطوير خدماتنا والالتزام بالأنظمة والتعليمات المنظمة لقطاع الاستقدام، واحترام حقوق جميع الأطراف.\nفي أصايل المنصورة، نطمح إلى بناء علاقة طويلة الأمد مع كل عميل، أساسها الثقة والمصداقية؛ لنكون وجهتكم التي تعتمدون عليها، أينما كنتم في المملكة.',
    p: 'خبرة تتجاوز 15 عامًا في الاستقدام\nالتقييم الذهبي على مساند\nنخدم عملاءنا في جميع مناطق المملكة\nوضوح في الإجراءات ومتابعة مستمرة لطلبك\nالالتزام بأنظمة الاستقدام واحترام حقوق جميع الأطراف'
  };
  /* «قصتنا» الأصلية من j.js: الجزء الظاهر، ثم التكملة (العنوان يبدأ بـ #) */
  (function () {
    var d = document.createElement('div'); d.innerHTML = window.XP_STORY ? window.XP_STORY() : '';
    function tx(q) { return [].map.call(d.querySelectorAll(q), function (e) { return (e.tagName === 'H3' ? '# ' : '') + e.textContent.trim(); }).join('\n'); }
    DEF.s1 = tx('.lstb p'); DEF.s2 = tx('.lstm h3,.lstm p');
  })();

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function today() { return new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); }
  function dd(v) { return String(v || '').slice(0, 10).split('-').reverse().join('/'); }
  function read(s, k) { try { return JSON.parse(window[s].getItem(k) || 'null'); } catch (e) { return null; } }
  function write(s, k, v) { try { window[s].setItem(k, JSON.stringify(v)); } catch (e) { } }
  function isStaff() { var o = read('localStorage', 'asayel-chat'); return !!(o && o.access_token); }
  function pub() { return !document.querySelector('nav.xn'); } /* صفحات العميل بلا قائمة الموظف */

  /* ---------- البيانات ---------- */
  var D = { cfg: {}, offers: [], staff: [] }, at = 0, busy = false, ok = false;
  function set(v) { if (!v || !v.cfg) return; D = { cfg: v.cfg, offers: v.offers || [], staff: v.staff || [] }; }
  set(read('localStorage', KEY));
  function load(force) {
    if (busy || (!force && Date.now() - at < 120000)) return; busy = true;
    window.XP_JJ.rpc('co_public', {}).then(function (v) { busy = false; at = Date.now(); ok = true; set(v); write('localStorage', KEY, v); later(); }, function () { busy = false; at = Date.now() - 90000; ok = true; });
  }
  load(); setInterval(function () { if (!document.hidden) load(); }, 60000);
  function c(s, k) { return D.cfg[s] && D.cfg[s][k] || DEF[k]; }
  function ph() { return c('wa', 'ph'); }
  function wa9() { return '966' + ph().slice(1); }
  function offers(pl) { var t = today(); return D.offers.filter(function (o) { return o.from <= t && o.to >= t && (!pl || o.places.indexOf(pl) >= 0); }); }
  function alertNow() { var a = D.cfg.alert, t = today(); return a && a.t && a.from <= t && a.to >= t ? a.t : ''; }

  /* ---------- العرض ---------- */
  var BTN = { rec: 'ابدأ طلب الاستقدام', cv: 'شاهد السير الذاتية', wa: '💬 استفسر على واتساب' };
  function img(p) { return DB + '/storage/v1/object/public/brand/' + p; }
  function vid(p) { return DB + '/storage/v1/object/public/promo/' + p; }
  var CALM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* الفيديو يبدأ صامتًا (شرط المتصفحات)، وزر الصوت بجانبه. من أوقف الحركة في جهازه يشغّله بنفسه */
  function media(o, show) {
    var i = o.src || (o.img && img(o.img)), v = o.vsrc || (o.vid && vid(o.vid)), c = o.solo ? ' full' : '', l = o.solo ? esc(o.t) : '';
    if (v) return '<div class="co-vd"><video src="' + esc(v) + '"' + (i ? ' poster="' + esc(i) + '"' : '') + ' muted loop playsinline preload="metadata"' + (CALM || !window.IntersectionObserver ? ' controls' : show ? ' autoplay' : '') + ' aria-label="' + esc(o.t) + '"></video>' + (CALM || !window.IntersectionObserver ? '' : '<button type="button" data-cosnd="1" aria-label="تشغيل الصوت">🔇</button>') + '</div>';
    return i ? '<img class="co-im' + c + '" alt="' + l + '" src="' + esc(i) + '">' : '';
  }
  function after(o) { return Math.round(o.price * (100 - o.pct)) / 100; }
  function waHref(t) { return 'https://wa.me/' + wa9() + '?text=' + encodeURIComponent(t); }
  function ask(o) { return 'السلام عليكم، عندي استفسار عن العرض: ' + o.t; }
  function go(o) { var u = window.XP_U; return o.btn === 'wa' ? waHref(ask(o)) : o.btn === 'cv' && u && u.cust && u.cust() ? '#/RecCVs' : '#/CustomerLogin'; }
  function card(o, show) {
    var b = show ? '<span class="co-go">' + BTN[o.btn] + '</span>' : '<a class="co-go" data-cooff="' + esc(o.id) + '" href="' + esc(go(o)) + '"' + (o.btn === 'wa' ? ' target="_blank" rel="noopener"' : '') + '>' + BTN[o.btn] + '</a>';
    var M = media(o, show); if (o.solo && M) return '<article class="co-card solo">' + M + b + '</article>';
    return '<article class="co-card">' + (M || '<img class="co-lg" alt="شركة أصايل المنصورة للاستقدام" src="logo-mhr.webp?v=h1">') +
      '<h3>' + esc(o.t) + '</h3>' + (o.b ? '<p>' + esc(o.b) + '</p>' : '') + (o.price && o.pct ? '<p class="co-pr"><s>' + money(o.price) + ' ر.س</s> <b>' + money(after(o)) + ' ر.س</b></p>' : '') +
      '<p class="co-sm">' + (o.price && o.pct ? 'استقدام ' + esc(o.nat) + ' · قبل الضريبة والتأمين · ' : '') + 'حتى ' + dd(o.to) + '</p>' + b + '</article>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cosnd]'); if (!b) return; var v = b.parentNode.querySelector('video'); v.muted = !v.muted; if (v.paused) v.play();
    b.textContent = v.muted ? '🔇' : '🔊'; b.setAttribute('aria-label', v.muted ? 'تشغيل الصوت' : 'كتم الصوت');
  });
  /* يعمل الفيديو وهو ظاهر فقط */
  var vio = window.IntersectionObserver && !CALM ? new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) x.target.play().catch(function () { }); else x.target.pause(); }); }, { threshold: .25 }) : null;
  function watch(el) { if (vio) el.querySelectorAll('.co-vd video').forEach(function (v) { vio.observe(v); }); }
  function hit(id, click) {
    if (isStaff()) return;
    if (!click) { var s = read('sessionStorage', 'co-seen') || []; if (s.indexOf(id) >= 0) return; s.push(id); write('sessionStorage', 'co-seen', s); }
    window.XP_JJ.rpc('co_hit', { p_id: id, p_click: !!click }).catch(function () { });
  }
  function dialog(cls, html) {
    var d = document.createElement('dialog'); d.className = 'jjd co-x ' + cls; d.dir = 'rtl'; d.innerHTML = html;
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-cox],a[href^="#/"]')) d.close(); });
    d.showModal(); watch(d); return d;
  }
  /* نافذة العرض: مرة واحدة في كل زيارة، على الصفحة الرئيسية */
  function pop() {
    if (!ok || !document.querySelector('.lpg') || !/^(#\/?(Landing(Ad)?)?)?$/.test(location.hash) || document.querySelector('dialog[open]') || read('sessionStorage', 'co-pop')) return;
    var o = offers('pop')[0]; if (!o) return; write('sessionStorage', 'co-pop', 1);
    dialog('co-pop', card(o) + '<button type="button" class="co-cl" data-cox="1">إغلاق</button>'); hit(o.id);
  }

  /* ---------- مع من تريد التواصل؟ ---------- */
  function contact(text) {
    if (document.querySelector('.co-ct')) return;
    var q = '?text=' + encodeURIComponent(text || 'السلام عليكم، عندي استفسار');
    function row(ic, a, b, p, w, t, main) {
      return '<li' + (main ? ' class="m"' : '') + '><i aria-hidden="true">' + ic + '</i><div><b>' + esc(a) + '</b><small>' + b + '</small></div>' +
        (w ? '<a class="w" target="_blank" rel="noopener" aria-label="واتساب: ' + esc(a) + '" href="https://wa.me/966' + esc(p.slice(1)) + q + '">💬</a>' : '') + (t ? '<a class="t" aria-label="اتصال: ' + esc(a) + '" href="tel:' + esc(p) + '">📞</a>' : '') + '</li>';
    }
    dialog('co-ct', '<h2>مع من تريد التواصل؟</h2>' + (D.staff.length ? '<p>اختر الموظف حسب طلبك</p>' : '') + '<ul>' + D.staff.map(function (s) { return row(esc(s.spec.trim().charAt(0)), s.spec, esc(s.name), s.ph, s.wa, s.call); }).join('') +
      row('☎', 'الرقم الرئيسي', '<bdi dir="ltr">' + esc(ph()) + '</bdi>', ph(), true, false, true) + '</ul><p class="c">الدوام: ' + esc(c('info', 'am')) + ' · ' + esc(c('info', 'pm')) + '</p><button type="button" class="co-cl" data-cox="1">إغلاق</button>');
  }
  function textOf(h) { try { return new URL(h).searchParams.get('text') || ''; } catch (e) { return ''; } }
  function toMain(h) { var m = /^https:\/\/wa\.me\/(\d+)/.exec(h || ''); return !!m && (m[1] === wa9() || OLD.indexOf('0' + m[1].slice(3)) >= 0); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href],[data-coct]'); if (!a) return;
    if (a.dataset.cooff) hit(+a.dataset.cooff, true);
    if (!pub() || a.closest('.co-ct')) return;
    if (a.dataset.coct) { e.preventDefault(); contact(); return; }
    if (a.matches('.lmn [data-to=lct0]')) { e.preventDefault(); contact(); return; }
    if (D.staff.length && toMain(a.href)) { e.preventDefault(); e.stopPropagation(); var d = a.closest('dialog'); if (d) d.close(); contact(textOf(a.href)); }
  }, true);
  /* رسائل تُفتح بالكود إلى رقم المكتب */
  var open0 = window.open;
  window.open = function (u) {
    if (typeof u === 'string' && pub() && toMain(u)) {
      if (D.staff.length) { contact(textOf(u)); return null; }
      arguments[0] = u.replace(/wa\.me\/\d+/, 'wa.me/' + wa9());
    }
    return open0.apply(window, arguments);
  };

  /* ---------- تطبيق المعلومات على صفحات العميل ---------- */
  function mark(el, k) { if (!el || el.__co === k) return false; el.__co = k; return true; }
  function apply() {
    queued = false; if (!document.body || !pub()) return;
    var mine = D.staff.map(function (s) { return s.ph; }).concat(ph()), old = OLD.filter(function (n) { return mine.indexOf(n) < 0; });
    var rx = old.length ? new RegExp('(?:\\+?966|0)(' + old.map(function (n) { return n.slice(1); }).join('|') + ')(?!\\d)', 'g') : null;
    function num(t) { return rx ? t.replace(rx, function (m) { return m.charAt(0) === '0' ? ph() : (m.charAt(0) === '+' ? '+' : '') + wa9(); }) : t; }
    function fix(t) {
      t = num(t);
      if (t.indexOf('المتوقعة 90 يوم') >= 0) t = t.replace('المتوقعة 90 يوم', 'المتوقعة ' + c('info', 'dur'));
      if (D.cfg.info) { if (t.indexOf(DEF.addr) >= 0) t = t.replace(DEF.addr, c('info', 'addr')); t = t.replace('الفترة الصباحية ' + DEF.am, 'الفترة الصباحية ' + c('info', 'am')).replace('الفترة المسائية ' + DEF.pm, 'الفترة المسائية ' + c('info', 'pm')); }
      return t;
    }
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode && n.parentNode.closest('script,style,textarea,.co-x') ? 2 : 1; } }), n;
    while ((n = w.nextNode())) if (/\d/.test(n.nodeValue) || n.nodeValue.indexOf(DEF.addr) >= 0) { var v = fix(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    document.querySelectorAll('a[href^="https://wa.me/"],a[href^="tel:"]').forEach(function (a) { if (a.closest('.co-x')) return; var h = a.getAttribute('href'), i = h.indexOf('?'), g = i < 0 ? num(h) : num(h.slice(0, i)) + h.slice(i); if (g !== h) a.setAttribute('href', g); });

    var A = D.cfg.about || {}, p = document.querySelector('.lpg'); if (!p) return;
    var lab = document.getElementById('lab'), k = JSON.stringify([A.h, A.t, A.p]);
    if (lab && (A.h || A.t || A.p) && mark(lab, k)) {
      var L = lab.querySelector('.labl'); L.querySelectorAll('p').forEach(function (x) { x.remove(); });
      L.insertAdjacentHTML('beforeend', '<p class="labtg">' + esc(A.h || DEF.h) + '</p>' + lines(A.t || DEF.t).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join(''));
      lab.querySelector('.labp').innerHTML = lines(A.p || DEF.p).map(function (x) { return '<li><span>✓</span>' + esc(x) + '</li>'; }).join('');
    }
    var st = document.getElementById('lst');
    if (st && (A.s1 || A.s2) && mark(st, JSON.stringify([A.s1, A.s2]))) {
      if (A.s1) st.querySelector('.lstb').innerHTML = lines(A.s1).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
      if (A.s2) {
        var m = st.querySelector('.lstm'), h = '', o = false;
        lines(A.s2).forEach(function (x) { var t = x.charAt(0) === '#'; if (t || !o) { h += (o ? '</div>' : '') + '<div class="lstc">'; o = true; } h += t ? '<h3>' + esc(x.replace(/^#+\s*/, '')) + '</h3>' : '<p>' + esc(x) + '</p>'; });
        m.querySelectorAll(':scope>div').forEach(function (x) { x.remove(); }); m.insertAdjacentHTML('beforeend', h + '</div>');
      }
    }
    var tel = document.querySelector('#lct a[href^="tel:"]');
    if (tel && mark(tel.parentNode, ph())) tel.parentNode.innerHTML = '<a dir="ltr" href="tel:' + ph() + '">' + ph() + '</a><br><button type="button" class="co-ask" data-coct="1">مع من تريد التواصل؟</button>';
    var mp = document.getElementById('lmp'), my = D.cfg.info && D.cfg.info.map;
    if (mp && my && mark(mp, my)) {
      var ga = mp.querySelector('a[href*="google.com/maps"]'), fr = mp.querySelector('iframe'), g = /(?:@|[?&]q=|!3d)(-?\d+\.\d+)(?:,|%2C|!4d)(-?\d+\.\d+)/.exec(my); if (ga) ga.href = my;
      if (fr) { if (g) fr.src = 'https://maps.google.com/maps?q=' + g[1] + '%2C' + g[2] + '&z=15&output=embed'; else fr.style.display = 'none'; } /* الرابط المختصر لا يُعرض داخل الصفحة */
    }
    /* الشريط أعلى الصفحة: التنبيه ثم أول عرض */
    var al = alertNow(), bo = offers('bar')[0], bh = (al ? '<div class="co-bar al" role="status">📢 ' + esc(al) + '</div>' : '') + (bo ? '<div class="co-bar">🎁 <b>' + esc(bo.t) + '</b> <a data-cooff="' + bo.id + '" href="' + esc(go(bo)) + '"' + (bo.btn === 'wa' ? ' target="_blank" rel="noopener"' : '') + '>' + BTN[bo.btn].replace('💬 ', '') + '</a></div>' : '');
    var bx = p.querySelector('.co-bars'); if (!bx) { bx = document.createElement('div'); bx.className = 'co-bars co-x'; p.insertBefore(bx, p.firstChild); }
    if (mark(bx, bh)) bx.innerHTML = bh; if (bo && bh) hit(bo.id);
    /* قسم العروض: في الرئيسية وفي صفحة عروض الاستقدام */
    var S = offers('sec'), rec = /^#\/OffersRec/.test(location.hash), lof = document.getElementById('lof') || (rec && p.querySelector('.lohero')), sec = document.getElementById('cof');
    if (lof && S.length) {
      if (!sec) { sec = document.createElement('section'); sec.id = 'cof'; sec.className = 'lsec co-x'; lof.after(sec); }
      var sh = '<div class="lsh"><h2>عروضنا الحالية</h2></div><div class="co-g">' + S.map(function (x) { return card(x); }).join('') + '</div>';
      if (mark(sec, sh)) { sec.innerHTML = sh; watch(sec); if (window.IntersectionObserver) { var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { hit(S[[].indexOf.call(x.target.parentNode.children, x.target)].id); io.unobserve(x.target); } }); }); sec.querySelectorAll('.co-card').forEach(function (x) { io.observe(x); }); } }
    } else if (sec) sec.remove();
    var cnt = p.querySelector('.lohc'), old1 = rec && p.querySelector('.lobig');
    if (cnt && rec) { var N = String(old1.children.length + S.length); if (cnt.firstChild.nodeValue !== N) cnt.firstChild.nodeValue = N; }
    /* «العروض» في القائمة: القسم القديم مخفي، فتفتح القسم الجديد، وتختفي إن لم توجد عروض */
    p.querySelectorAll('.lmn [data-to=lof],.lmn [data-to=cof]').forEach(function (a) { if (a.dataset.to !== 'cof') a.dataset.to = 'cof'; var d = S.length ? '' : 'none'; if (a.style.display !== d) a.style.display = d; });
    pop();
  }
  var queued = false;
  function later() { if (!queued) { queued = true; requestAnimationFrame(apply); } }
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });

  /* ---------- جيجي ورسالة الوصول للمكتب ---------- */
  function hrs() { return D.cfg.info && (D.cfg.info.am || D.cfg.info.pm) ? 'أوقات الدوام: ' + c('info', 'am') + ' صباحًا، و ' + c('info', 'pm') + ' مساءً.' : 'أوقات الدوام من 9 إلى 12 ظهرًا، ومن 4 إلى 8 مساءً.'; }
  window.XP_SITE = {
    DEF: DEF, BTN: BTN, card: card, img: img, after: after, contact: contact, ph: ph, wa9: wa9, hrs: hrs, get: c, refresh: function () { load(true); },
    h: function (k) { return esc(c('info', k)); },
    hours: function () { return 'الفترة الصباحية ' + esc(c('info', 'am')) + ' · الفترة المسائية ' + esc(c('info', 'pm')); },
    nums: function () { return [ph()].concat(D.staff.filter(function (s) { return s.call; }).map(function (s) { return s.ph + ' (' + esc(s.spec) + ')'; })).join('<br>📞 '); }
  };
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z12 = MP.z12 || []).push(
    ['https://wa.me/966555037427?text=\'+', 'https://wa.me/\'+window.XP_SITE.wa9()+\'?text=\'+'],
    ['"📍 "+e+"<br>📞 "+i+"<br>🕘 "+r+"', '"📍 "+window.XP_SITE.h("addr")+"<br>📞 "+window.XP_SITE.nums()+"<br>🕘 "+window.XP_SITE.hours()+"'],
    ['أوقات الدوام: "+r+"', 'أوقات الدوام: "+window.XP_SITE.hours()+"'],
    ['"عادةً من 30 إلى 90 يومًا حسب', '"عادةً "+window.XP_SITE.h("dur")+" حسب']);
  (MP['rec-office'] = MP['rec-office'] || []).push(
    ["الموقع: https://maps.app.goo.gl/FynhPrBTfJQC6oG27'", "الموقع: ' + window.XP_SITE.get('info', 'map')"],
    ["'\\nأوقات الدوام من 9 إلى 12 ظهرًا، ومن 4 إلى 8 مساءً. الرجاء", "'\\n' + window.XP_SITE.hrs() + ' الرجاء"]);
  var Q = 'عندكم عروض؟';
  window.XP_JJ.LOCK.push(Q);
  (function add() {
    var y = window.XP_JJY; if (!y) { setTimeout(add, 50); return; }
    y.push({ q: Q, k: ['!عروض', '!عروضكم', '!خصم', '!خصومات', '!تخفيض', '!تخفيضات', 'عرض'], a: function () {
      var L = offers(); if (!L.length) return 'ما عندنا عروض سارية الحين 🌷 وأسعارنا تلقاها في الصفحة الرئيسية تحت «أسعار الاستقدام».';
      return 'أبشر 🌷 عروضنا السارية الحين:<ul>' + L.map(function (o) { return '<li><b>' + esc(o.t) + '</b>' + (o.b ? ' – ' + esc(o.b) : '') + (o.price && o.pct ? '<br>استقدام ' + esc(o.nat) + ' بـ <b>' + money(after(o)) + ' ريال</b> بدل ' + money(o.price) + '، قبل الضريبة والتأمين' : '') + '<br>حتى ' + dd(o.to) + '</li>'; }).join('') + '</ul><a class="z12wa" target="_blank" rel="noopener" href="' + esc(waHref('السلام عليكم، عندي استفسار عن العروض')) + '">💬 استفسر عن العرض</a>';
    } });
  })();

  var css = document.createElement('style');
  css.textContent = '.co-card{background:#0E2747;color:#fff;border-radius:18px;padding:20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere;font-family:"IBM Plex Sans Arabic",Tajawal,sans-serif}.co-card h3{margin:6px 0 0;font-size:21px;line-height:1.5;color:#fff}.co-card p{margin:0;color:#E6EEF8}.co-lg{height:64px;background:#fff;border-radius:12px;padding:6px 12px}.co-im{width:100%;max-height:260px;object-fit:cover;border-radius:12px}.co-im.full{object-fit:contain;max-height:64dvh}.co-card.solo{padding:10px 10px 16px;gap:12px}.co-vd{position:relative;width:100%}.co-vd video{display:block;width:100%;max-height:60dvh;object-fit:contain;background:#071B33;border-radius:12px}.co-vd button{position:absolute;bottom:10px;inset-inline-start:10px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(7,27,51,.75);color:#fff;font-size:19px;cursor:pointer}.co-pr s{color:#B4C4D8;margin-inline-end:8px}.co-pr b{color:#F2B544;font-size:24px}.co-card .co-sm{font-size:13.5px;color:#C9D6E6}' +
    '.co-card .co-go{display:inline-block;margin-top:auto;background:#1E5BB8;color:#fff!important;border-radius:10px;padding:9px 18px;font-weight:700;text-decoration:none}.co-card .co-go:focus-visible,.co-bar a:focus-visible{outline:3px solid #fff;outline-offset:2px}#cof .co-card{border:1px solid rgba(255,255,255,.12)}.co-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),340px));gap:16px}' +
    '.co-bar{background:#F2B544;color:#0B1B2E;padding:9px 14px;font-weight:600;text-align:center;overflow-wrap:anywhere;font-family:"IBM Plex Sans Arabic",Tajawal,sans-serif}.co-bar+.co-bar{border-top:1px solid #C98F22}.co-bar a{color:#0B1B2E!important;font-weight:700;text-decoration:underline;margin-inline-start:8px;white-space:nowrap}' +
    '.co-pop{padding:10px;max-height:calc(100dvh - 24px);overflow:auto}.co-cl{display:block;margin:12px auto 4px;background:#fff;border:1.5px solid #1E5BB8;color:#1E5BB8;border-radius:10px;padding:8px 22px;font:inherit;font-weight:700;cursor:pointer}.co-ct h2{margin:0}.co-ct p{margin:4px 0;color:#4A5A70}.co-ct p.c{text-align:center;margin-top:12px;font-size:14px}.co-ct ul{list-style:none;margin:8px 0 0;padding:0}' +
    '.co-ct li{display:flex;align-items:center;gap:9px;border:1px solid #DCE3EC;border-radius:14px;padding:10px 12px;margin-top:9px}.co-ct li.m{border-color:#1FA374}.co-ct i{width:42px;height:42px;flex:none;border-radius:50%;background:#E7EEF9;color:#1E4A8C;display:grid;place-items:center;font-style:normal;font-weight:800}.co-ct .m i{background:#E2F5EA;color:#14653B}.co-ct li div{flex:1;min-width:0;overflow-wrap:anywhere}.co-ct li b{display:block;font-size:16px}.co-ct small{color:#4A5A70;font-size:14px}' +
    '.co-ct li a{flex:none;min-width:46px;min-height:44px;box-sizing:border-box;display:grid;place-items:center;border-radius:11px;text-decoration:none;border:1.5px solid #1E5BB8;font-size:18px}.co-ct li a.w{background:#177A47;border-color:#177A47}.co-x :is(button,a):focus-visible{outline:3px solid #3D8BFF;outline-offset:1px}.co-ask{margin-top:6px;border:0;background:#1E5BB8;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}';
  document.head.appendChild(css);
})();
