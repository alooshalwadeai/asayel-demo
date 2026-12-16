/* trial/jiji.js · ربط جيجي ورسائل الواتساب بصفحة «الواتساب الذكي وجيجي» · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   XP_TPL: نصوص رسائل الواتساب الأربع من مكان واحد (site_settings.wa_tpl فوق النص الأصلي هنا)، وتسجيل من فتح الرسالة.
   XP_JJ: ردود جيجي المعدّلة والمضافة والمتوقفة (site_settings.bot_cfg)، والأسئلة بلا جواب، وطلب التحدث مع موظف.
   يُحمَّل قبل z12 و z19 (يعدّلهما). الأسعار وحالة الطلب تبقى من البرنامج مباشرة ولا تُكتب يدويًا. */
(function () {
  'use strict';
  if (window.XP_JJ) return;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function staff() { var o = json('asayel-chat'); return o && o.access_token || ''; }
  function norm(t) { return String(t || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?!.,،؛:]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function rpc(n, p, tk) {
    return fetch(SB + '/rest/v1/rpc/' + n, { method: 'POST', keepalive: true, headers: { apikey: K, Authorization: 'Bearer ' + (tk || K), 'Content-Type': 'application/json' }, body: JSON.stringify(p) })
      .then(function (r) { return r.text().then(function (s) { var d = s ? JSON.parse(s) : null; if (!r.ok) throw new Error(d && d.message || ''); return d; }); });
  }

  /* ---------- الإعدادات ---------- */
  var cfg = { over: {}, add: [] }, tpl = {}, at = 0, busy = 0;
  function setCfg(c) { cfg = { over: c && c.over || {}, add: c && c.add || [] }; }
  function load() {
    if (busy || Date.now() - at < 120000) return; busy = 1;
    fetch(SB + '/rest/v1/site_settings?select=key,value&key=in.(bot_cfg,wa_tpl)', { headers: { apikey: K, Authorization: 'Bearer ' + K } }).then(function (r) { return r.ok ? r.json() : []; }).then(function (d) {
      busy = 0; at = Date.now();
      (Array.isArray(d) ? d : []).forEach(function (r) { if (r.key === 'bot_cfg') setCfg(r.value); else tpl = r.value || {}; });
    }, function () { busy = 0; });
  }
  function need() { if (staff() || /^#\/(JijiChat|WhatsAppChat)/.test(location.hash)) load(); }
  need(); window.addEventListener('hashchange', need); setInterval(need, 60000);

  /* ---------- رسائل الواتساب ---------- */
  var DEF = {
    ticket: 'السلام عليكم ورحمة الله وبركاته\nشركة أصايل المنصورة للاستقدام\n\nمرحبًا {اسم العميل}،\nالعاملة {اسم العاملة} في مرحلة حجز التذكرة.\nنرجو سداد المبلغ المتبقي عليك: {المبلغ} ر.س، لكي يتم الحجز لها في أسرع وقت.\n\nوشكرًا.',
    swap: 'السلام عليكم ورحمة الله وبركاته\nشركة أصايل المنصورة للاستقدام\n\nمرحبًا {اسم العميل}،\nالعاملة {اسم العاملة} لم تجتز مرحلة الفحص الطبي، ولذلك نرغب منك التوجه للبرنامج واختيار عاملة أخرى، أو اطلب من الموظف تغييرها لك حسب المواصفات، وذلك لإتمام إجراءاتك في أسرع وقت.\n\nرابط البرنامج: {رابط البرنامج}\n\nوشكرًا.',
    arrive: 'السلام عليكم {اسم العميل}، معك شركة أصايل المنصورة للاستقدام بخصوص طلب الاستقدام رقم #{رقم الطلب}.\nالحمد لله على السلامة، وصلت العاملة {اسم العاملة} {المطار}.\n{طريقة الاستلام}\nالمتبقي عليك من قيمة العقد: {المبلغ} ر.س، نرجو سداده قبل استلام العاملة.\nللاستفسار: {رقم الاستفسار}',
    review: 'السلام عليكم {اسم العميل}، معك شركة أصايل المنصورة للاستقدام.\nنشكرك على ثقتك بنا، ونتمنى أن تكون العاملة {اسم العاملة} عند حسن ظنك.\nيسعدنا رأيك في خدمتنا، ويستغرق أقل من دقيقة: {رابط التقييم}\nوإذا عندك أي ملاحظة، رد علينا هنا.',
    deliver: 'السلام عليكم {اسم العميل}، معك شركة أصايل المنصورة للاستقدام بخصوص طلب الاستقدام رقم #{رقم الطلب}.\nنذكّرك بأن المتبقي عليك من قيمة العقد: {المبلغ} ر.س، نرجو سداده قبل استلام العاملة {اسم العاملة}.\nللاستفسار: {رقم الاستفسار}'
  };
  var WAY = {
    delivery: 'طريقة الاستلام: عن طريق شركة التسليم في مدينتك، وسنتواصل معك لتحديد الموعد والمكان.',
    office: 'طريقة الاستلام: من مكتبنا في نجران – حي الفيصلية، وسنبلغك بموعد الاستلام.',
    sat: 'طريقة الاستلام: نرسلها لك عن طريق النقل SAT، وسنرسل لك تفاصيل الرحلة وموعد الوصول.'
  };
  var sent = {}; /* نص الرسالة ← الطلب ونوعها، لتسجيل من فتحها */
  function fill(s, t, way) {
    var v = { 'اسم العميل': t.cust_name || '', 'اسم العاملة': t.worker_name || '', 'رقم الطلب': t.ref, 'المبلغ': money(t.cust_due), 'رابط البرنامج': location.origin + '/#/CustomerLogin', 'رابط التقييم': location.origin + '/?rate=1#/CustomerLogin', 'المطار': t.flight_city ? 'إلى مطار ' + t.flight_city : '', 'رقم الاستفسار': window.XP_SITE.ph(), 'طريقة الاستلام': WAY[way || t.receipt_method] || 'سنتواصل معك لتحديد طريقة الاستلام.' };
    /* لا باقٍ على العميل: لا يظهر سطر المبلغ */
    return s.split('\n').filter(function (l) { return +t.cust_due > 0 || l.indexOf('{المبلغ}') < 0; }).join('\n')
      .replace(/\{([^}]*)\}/g, function (m, k) { return k in v ? v[k] : m; }).replace(/ +([.،])/g, '$1').replace(/[ ]{2,}/g, ' ')
      .replace(/مكتب\s*أصايل\s*المنصورة(\s*للاستقدام)?/g, 'شركة أصايل المنصورة للاستقدام').replace(/مدير\s*المكتب/g, 'مدير الشركة'); /* كما يكتبها brand.js، فيبقى النص مطابقًا لما في الرابط */
  }
  function text(kind, t, way) { var m = fill(tpl[kind] || DEF[kind], t, way); if (t.id) sent[m] = { id: t.id, k: kind }; return m; }
  function href(ph, m) { return 'https://wa.me/' + String(ph || '').replace(/\D/g, '').replace(/^0/, '966') + '?text=' + encodeURIComponent(m); }
  window.XP_TPL = { DEF: DEF, text: text, fill: fill, href: href, cur: function (k) { return tpl[k] || DEF[k]; }, mine: function (k) { return !!tpl[k]; }, set: function (c) { tpl = c || {}; at = Date.now(); } };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); if (!a || !staff()) return;
    var m = ''; try { m = new URL(a.href).searchParams.get('text') || ''; } catch (x) { }
    var s = sent[m]; if (!s) return;
    rpc('wa_opened', { p_order: s.id, p_kind: s.k }, staff()).then(function () { if (window.XP_BOTR) window.XP_BOTR(); }, function () { });
  }, true);
  (MP.z19 = MP.z19 || []).push(
    ['function X(t,e){var a=', 'function X(t,e){return window.XP_TPL.text("arrive",t,e);var a='],
    ['function D33(t){return', 'function D33(t){return window.XP_TPL.text("deliver",t);return']);

  /* ---------- ردود جيجي ---------- */
  var LOCK = ['كم سعر الاستقدام؟', 'وين وصلت عاملتي؟', 'كم أسعار الإيجار؟', 'خدمة تفويض سائق أو عامل'], TALK = 'أبي أكلّم موظف';
  var STOP = ' هل الى الي من في على عن مع كم وش ايش متى وين كيف لو اذا ابي ابغى عندكم عندي انا انتم هذا هذه يا لكم لي او ما لا '; /* كلمات لا تميّز السؤال */
  var BTN = '<button type="button" class="jjc" data-jjcall="1">🙋 خلّ الموظف يتواصل معي</button>', lastQ = '', wait = null;
  function toText(h) {
    var d = document.createElement('div'); d.innerHTML = h;
    d.querySelectorAll('.z12wa,button').forEach(function (x) { x.remove(); });
    d.querySelectorAll('br').forEach(function (x) { x.replaceWith('\n'); });
    d.querySelectorAll('li').forEach(function (x) { var o = x.parentNode.tagName === 'OL'; x.textContent = '\n' + (o ? [].indexOf.call(x.parentNode.children, x) + 1 + '. ' : '• ') + x.textContent; });
    d.querySelectorAll('ul,ol').forEach(function (x) { x.after('\n'); });
    return d.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  }
  /* نص الموظف آمن دائمًا: الروابط الداخلية الأصلية والجوالات فقط تصير روابط */
  function toHtml(s, orig) {
    var h = esc(s).replace(/\n/g, '<br>').replace(/(^|\D)(05\d{8})(?!\d)/g, '$1<a href="tel:$2">$2</a>');
    if (orig) {
      var d = document.createElement('div'); d.innerHTML = orig;
      d.querySelectorAll('a[href^="#/"]').forEach(function (a) { h = h.replace(esc(a.textContent), function () { return '<a href="' + esc(a.getAttribute('href')) + '">' + esc(a.textContent) + '</a>'; }); });
      var w = d.querySelector('.z12wa'); if (w) h += '<br>' + w.outerHTML;
    }
    return h;
  }
  function score(it) {
    var qs = [it.q].concat(String(it.alt || '').split('\n')).map(norm).filter(Boolean);
    return function (n, e, O) {
      var best = 0;
      qs.forEach(function (q) {
        if (q === norm(n)) { best = 100; return; }
        var w = q.split(' ').filter(function (x) { return x.length > 2 && STOP.indexOf(' ' + x + ' ') < 0; }); if (!w.length) return;
        var r = w.filter(function (x) { return O(n, e, x) > 0; }).length / w.length;
        if (r >= .75) best = Math.max(best, 50 + r * 10);
      });
      return best;
    };
  }
  function off(q) { return !!(cfg.over[q] && cfg.over[q].off); }
  function list(y, raw) {
    if (raw != null && !window.XP_JJCAP) { flush(); if (raw !== TALK) lastQ = raw; }
    return y.filter(function (it) { return !off(it.q); }).map(function (it) {
      var o = cfg.over[it.q], f = it.a;
      if (o && o.a && LOCK.indexOf(it.q) < 0) f = function () { return toHtml(o.a, it.a('')); };
      if (it.q === TALK) { var g = f; f = function (n) { return g(n) + '<br>' + BTN; }; }
      return f === it.a ? it : Object.assign({}, it, { a: f });
    }).concat(cfg.add.filter(function (c) { return !c.off; }).map(function (c) { return { q: c.q, k: [], z: score(c), a: function () { return toHtml(c.a); } }; }));
  }
  function miss(t) {
    if (window.XP_JJCAP) return ''; /* تجربة الموظف لا تُسجَّل أسئلة بلا جواب */
    var n = norm(t); if (n.length < 4 || Object.keys(cfg.over).some(function (q) { return off(q) && norm(q) === n; })) return '';
    rpc('bot_miss', { p_q: String(t).slice(0, 200) }).catch(function () { }); return '';
  }
  /* «هل تقصد»: إن لم يختر العميل أحد الاقتراحات خلال دقيقة أو خرج، فالسؤال بلا جواب */
  function flush() { if (!wait) return; var w = wait; wait = null; clearTimeout(w.h); miss(w.t); }
  function mean(t) { if (window.XP_JJCAP) return ''; flush(); wait = { t: t, h: setTimeout(flush, 60000) }; return ''; }
  window.addEventListener('pagehide', flush);
  document.addEventListener('click', function (e) { if (wait && e.target.closest && e.target.closest('.z12mean [data-z12q]')) { clearTimeout(wait.h); wait = null; } }, true);
  window.XP_JJ = { LOCK: LOCK, TALK: TALK, BTN: BTN, list: list, miss: miss, mean: mean, off: off, toText: toText, cfg: function () { return cfg; }, set: function (c) { setCfg(c); at = Date.now(); }, rpc: rpc, norm: norm };
  (MP.z12 = MP.z12 || []).push(
    ['],q=["الطلب","العقد في مساند"', '],_jj=(window.XP_JJASK=P,window.XP_JJY=y,window.XP_JJSAY=function(t){h.push({b:1,h:t}),g(),d(),setTimeout((function(){var t=document.getElementById("z12m");t&&(t.scrollTop=t.scrollHeight)}),30)},0),q=["الطلب","العقد في مساند"'],
    ['var a=y.map((function(t){return{it:t,s:I(t,n,e)}}))', 'var _y=window.XP_JJ.list(y,t),a=_y.map((function(t){return{it:t,s:t.z?t.z(n,e,O):I(t,n,e)}}))'],
    ['var u=y.map(', 'var u=_y.map('],
    ['!/كيني|سواحيل/.test(n))return', '!/كيني|سواحيل/.test(n)&&!(window.XP_JJ.off(y[19].q)&&window.XP_JJ.off(y[20].q)))return'],
    ['"أبشر 🌷 هل تقصد:"+L([y[19],y[20]])', '"أبشر 🌷 هل تقصد:"+L([y[19],y[20]].filter(function(t){return!window.XP_JJ.off(t.q)}))'],
    /* صندوق الواتساب يأخذ الجواب نفسه دون أن يُكتب في محادثة جيجي */
    ['if(h.push({t:t}),r&&"function"==typeof r.then)', 'if(window.XP_JJCAP){E=0;window.XP_JJCAP(r);return}if(h.push({t:t}),r&&"function"==typeof r.then)'],
    ['if(a.length)return"ما فهمت قصدك بالضبط', 'if(a.length)return window.XP_JJ.mean(t)+"ما فهمت قصدك بالضبط'],
    ['if(u.length)return"ما فهمت قصدك بالضبط', 'if(u.length)return window.XP_JJ.mean(t)+"ما فهمت قصدك بالضبط'],
    [':"ما قدرت أفهم سؤالك 🌷 أحوّلك لموظف يخدمك:<br>"+', ':window.XP_JJ.miss(t)+"ما قدرت أفهم سؤالك 🌷 أحوّلك لموظف يخدمك:<br>"+window.XP_JJ.BTN+"<br>"+'],
    ['m.map((function(t){return\'<button type="button" data-z12q', 'm.filter((function(t){return!window.XP_JJ.off(t)})).map((function(t){return\'<button type="button" data-z12q']);

  /* ---------- «خلّ الموظف يتواصل معي» ---------- */
  function cust() { var c = json('asayel-ctok'), u = window.XP_U && XP_U.cust && XP_U.cust(); return c && u && c.ph === u.ph ? { t: c.t, n: u.name, ph: u.ph } : null; }
  function form() {
    var c = cust(), d = document.createElement('dialog'); d.className = 'jjd'; d.dir = 'rtl';
    d.innerHTML = '<form><h2>🙋 خلّ الموظف يتواصل معي</h2>' + (c ? '<p>بنتواصل معك على جوالك المسجّل <b dir="ltr">' + esc(c.ph) + '</b></p>' : '<label>اسمك<input name="n" maxlength="60" autocomplete="name"></label><label>رقم جوالك<input name="p" inputmode="tel" maxlength="20" dir="ltr" placeholder="05xxxxxxxx" autocomplete="tel"></label>') +
      '<label>سؤالك أو طلبك<textarea name="q" rows="3" maxlength="300">' + esc(lastQ) + '</textarea></label><p class="jje" role="alert"></p><div><button type="submit" class="xbt">إرسال الطلب</button><button type="button" class="xbt ghost" data-jjx="1">إلغاء</button></div></form>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-jjx]')) d.close(); });
    d.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, b = f.querySelector('[type=submit]'), er = d.querySelector('.jje'); if (b.disabled) return; b.disabled = true; er.textContent = '';
      rpc('bot_call', { p_token: c ? c.t : null, p_name: c ? c.n : f.n.value, p_phone: c ? c.ph : f.p.value, p_q: f.q.value }).then(function (r) {
        d.close(); if (wait) { clearTimeout(wait.h); wait = null; }
        window.XP_JJSAY && XP_JJSAY(r && r.again ? 'طلبك مسجّل عندنا من قبل 🌷 وبيتواصل معك الموظف في أوقات الدوام.' : '✅ وصل طلبك للموظفين 🌷 وبيتواصلون معك في أوقات الدوام.');
      }, function (x) { b.disabled = false; er.textContent = /[؀-ۿ]/.test(x.message) ? x.message : 'تعذّر الإرسال. تأكد من الإنترنت ثم حاول مرة ثانية.'; });
    });
    d.showModal();
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-jjcall]')) form(); });
  var css = document.createElement('style');
  css.textContent = '.jjc{border:0;background:#F2B544;color:#0B1B2E;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;margin-top:8px}.jjc:focus-visible{outline:3px solid #fff}' +
    '.jjd{border:0;border-radius:16px;padding:20px;width:min(440px,calc(100vw - 28px));box-sizing:border-box;color:#0B1F3A;background:#fff;font-family:"IBM Plex Sans Arabic",Tajawal,sans-serif}.jjd::backdrop{background:rgba(7,27,51,.65)}.jjd h2{margin:0 0 10px;font-size:19px;color:#0B1F3A}.jjd label{display:block;font-weight:700;margin-bottom:10px}.jjd input,.jjd textarea{display:block;width:100%;box-sizing:border-box;border:1.5px solid #B9C5D6;border-radius:10px;padding:10px 12px;font:inherit;font-weight:400;margin-top:4px;background:#fff;color:#0B1F3A}.jjd form>div{display:flex;gap:8px;flex-wrap:wrap}.jje{color:#A3201A;margin:0 0 8px;min-height:1.4em}';
  document.head.appendChild(css);
})();
