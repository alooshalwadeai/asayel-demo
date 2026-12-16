/* trial/ads.js · صفحة «الإعلانات والعروض ومن نحن» (#/AdsAdmin) · طلب علي 16/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   ثلاثة أقسام: العروض، ومعلومات الشركة، وموظفو التواصل. ما يراه العميل في trial/site.js.
   يُحمَّل بعد trial/bot.js (يستخدم شكله .bt-*) وقبل trial/one.js الذي يسجّل الصفحة. الصلاحية: marketing.
   الدوال: co_page · co_offer_save · co_offer_on · co_offer_del · co_staff_save · co_staff_on · co_staff_del · co_move · co_cfg_save */
(function () {
  'use strict';
  if (window.XP_ADS) return;
  var J = window.XP_JJ, X = window.XP_SITE, SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var PL = { pop: 'نافذة عند فتح الموقع', bar: 'شريط أعلى الصفحة', sec: 'قسم العروض' }, BT = { rec: 'طلب الاستقدام', cv: 'السير الذاتية', wa: 'واتساب برسالة جاهزة' };
  var SPEC = ['الاستقدام والعقود', 'متابعة الطلبات', 'التأشيرات', 'الإيواء', 'نقل الكفالة', 'الحسابات', 'الشكاوى'];
  var S = { d: null, err: '', busy: false, at: 0, tab: 'of', sig: '', of: null, st: null, dirty: false };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on() { return /^#\/AdsAdmin(?![A-Za-z])/.test(location.hash || ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else alert(m); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function iso(d) { return new Date(+d + 3 * 36e5).toISOString().slice(0, 10); }
  function today() { return S.d && S.d.today || iso(Date.now()); }
  function plus(n, d) { return new Date(Date.parse(d || today()) + n * 864e5).toISOString().slice(0, 10); }
  function dd(v) { return String(v || '').slice(0, 10).split('-').reverse().join('/'); }
  function left(v) { var n = Math.round((Date.parse(v) - Date.parse(today())) / 864e5); return n === 0 ? 'آخر يوم اليوم' : 'باقي ' + (n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n + (n <= 10 ? ' أيام' : ' يومًا')); }
  function errm(e) { var m = e && e.message || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول. سجّل دخولك من جديد.' : /[؀-ۿ]/.test(m) ? m : 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مرة ثانية.'; }

  function load() {
    if (S.busy || !token()) return; S.busy = true;
    J.rpc('co_page', {}, token()).then(function (r) {
      S.busy = false; S.at = Date.now(); S.err = ''; S.d = r; var g = JSON.stringify(r); if (g !== S.sig) { S.sig = g; paint(); }
    }, function (e) { S.busy = false; S.at = Date.now(); if (!S.d) { S.err = errm(e); paint(); } });
  }
  function lock(v) { S.saving = v; document.querySelectorAll('.ad-w [data-bsave]').forEach(function (b) { b.disabled = v; }); }
  function act(fn, p, okm, done) {
    if (S.saving) return; lock(true);
    J.rpc(fn, p, token()).then(function (r) { lock(false); toast(okm); if (done) done(r); S.sig = ''; S.force = true; X.refresh(); load(); }, function (e) { lock(false); toast('⚠ ' + errm(e)); });
  }

  /* ---------- العروض ---------- */
  function blank() { return { id: null, t: '', b: '', from: today(), to: plus(14), nat: '', pct: '', img: null, vid: null, solo: false, places: ['pop', 'sec'], btn: 'rec', tp: 0 }; }
  /* مواعيد القوالب: الهجرية من تقويم أم القرى، والوطنية ثابتة */
  function hijri(mo, n) {
    var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', timeZone: 'UTC' }), a = '';
    for (var i = 0; i < 400; i++) { var d = plus(i), p = {}; f.formatToParts(new Date(d + 'T12:00:00Z')).forEach(function (x) { p[x.type] = +x.value; }); if (p.month === mo && (n ? p.day === 1 : true)) { a = d; break; } }
    if (!a) return null; if (n) return [a, plus(n - 1, a)];
    var z = a; for (var j = 1; j < 31; j++) { var e = plus(j, a), q = f.formatToParts(new Date(e + 'T12:00:00Z')).filter(function (x) { return x.type === 'month'; })[0]; if (+q.value !== mo) break; z = e; }
    return [a, z];
  }
  function fixed(md, n) { var y = +today().slice(0, 4), d = y + md; if (d < today()) d = (y + 1) + md; return [d, plus(n, d)]; }
  var TP = [
    ['فارغ', '', '', function () { return [today(), plus(14)]; }],
    ['رمضان', 'عرض رمضان', 'رمضان مبارك، عرض خاص طوال الشهر الكريم', function () { return hijri(9, 0); }],
    ['العيد', 'عرض العيد', 'كل عام وأنتم بخير، عرض خاص بمناسبة العيد', function () { return hijri(10, 7); }],
    ['اليوم الوطني', 'عرض اليوم الوطني', 'دام عزك يا وطن، عرض خاص بمناسبة اليوم الوطني', function () { return fixed('-09-23', 6); }],
    ['يوم التأسيس', 'عرض يوم التأسيس', 'عرض خاص بمناسبة يوم التأسيس', function () { return fixed('-02-22', 6); }]];
  function state(o) { var t = today(); return o.to < t ? ['انتهى', 'r', 'انتهى ' + dd(o.to)] : !o.on ? ['متوقف', 'o', dd(o.from) + ' – ' + dd(o.to)] : o.from > t ? ['مجدول', 'u', 'يبدأ ' + dd(o.from)] : ['يعمل', 'v', 'حتى ' + dd(o.to) + '<small>' + left(o.to) + '</small>']; }
  function chip(t, c) { return '<span class="bt-c ' + c + '">' + t + '</span>'; }
  function mv(k, id, i, n) { return '<button type="button" class="bt-b l" data-bsave data-amv="' + k + '" data-id="' + id + '" data-dir="-1" aria-label="تقديم في الترتيب"' + (i ? '' : ' disabled') + '>▲</button><button type="button" class="bt-b l" data-bsave data-amv="' + k + '" data-id="' + id + '" data-dir="1" aria-label="تأخير في الترتيب"' + (i < n - 1 ? '' : ' disabled') + '>▼</button>'; }
  function pick(k, m, sel) { return '<div class="ad-pk">' + Object.keys(m).map(function (x) { return '<button type="button" data-apk="' + k + '" data-v="' + esc(x) + '" aria-pressed="' + (sel.indexOf(x) >= 0) + '">' + m[x] + '</button>'; }).join('') + '</div>'; }
  function shown() { var f = S.of, n = S.d.nats.filter(function (x) { return x.nat === f.nat; })[0]; return Object.assign({}, f, { t: f.t || 'عنوان العرض', price: n && n.price, pct: +f.pct || 0 }); }
  function offers() {
    var L = S.d.offers, f = S.of || (S.of = blank());
    var h = '<section class="bt-p"><div class="bt-h"><div><h2>🎁 العروض</h2><p>الترتيب هنا هو ترتيب ظهورها للعميل · يبدأ العرض وينتهي وحده</p></div><button type="button" class="bt-b" data-anew="1">＋ عرض جديد</button></div>' +
      (L.length ? '<table class="bt-t"><thead><tr><th>العرض</th><th>الحالة</th><th>المدة</th><th>النتائج</th><th><span class="bt-sr">الإجراء</span></th></tr></thead><tbody>' + L.map(function (o, i) {
        var s = state(o); return '<tr><td><b>' + esc(o.t) + '</b><small>' + (o.vid ? '🎬 فيديو · ' : o.img ? '📷 صورة · ' : '') + o.places.map(function (p) { return PL[p]; }).join(' · ') + '</small></td><td>' + chip(s[0], s[1]) + '</td><td>' + s[2] + '</td><td><b>' + money(o.seen) + '</b> شاهدوه<small>' + money(o.clicks) + ' ضغطوا عليه</small></td><td class="a">' + mv('offer', o.id, i, L.length) +
          '<button type="button" class="bt-b l" data-aed="' + o.id + '">تعديل</button>' + (s[0] === 'انتهى' ? '' : '<button type="button" class="bt-b l" data-bsave data-aon="' + o.id + '">' + (o.on ? 'إيقاف' : 'تشغيل') + '</button>') + '<button type="button" class="bt-b l" data-aim="' + o.id + '">🖼 صورة للنشر</button></td></tr>';
      }).join('') + '</tbody></table>' : '<div class="bt-n">لا توجد عروض بعد · اكتب أول عرض من الأسفل</div>') + '</section>';
    h += '<div class="bt-2"><form class="bt-p hot ad-f" data-aof="1"><h2>✏ ' + (f.id ? 'تعديل العرض' : 'عرض جديد') + '</h2>' + (f.id ? '' : '<div class="w"><b>ابدأ من قالب</b><div class="ad-pk">' + TP.map(function (t, i) { return '<button type="button" data-atp="' + i + '" aria-pressed="' + (f.tp === i) + '">' + t[0] + '</button>'; }).join('') + '</div></div>') +
      '<label class="w">العنوان<input name="t" maxlength="80" value="' + esc(f.t) + '" placeholder="مثال: خصم على استقدام جنسية معيّنة"></label><label class="w">الوصف<textarea name="b" rows="2" maxlength="300">' + esc(f.b) + '</textarea></label>' +
      '<label>يبدأ<input type="date" name="from" value="' + esc(f.from) + '"></label><label>ينتهي<input type="date" name="to" value="' + esc(f.to) + '"></label>' +
      '<label>الجنسية<select name="nat"><option value="">بدون خصم على السعر</option>' + S.d.nats.map(function (n) { return '<option' + (n.nat === f.nat ? ' selected' : '') + ' value="' + esc(n.nat) + '">' + esc(n.nat) + ' · ' + money(n.price) + ' ر.س</option>'; }).join('') + '</select></label><label>الخصم ٪<input type="number" name="pct" min="1" max="90" step="any" inputmode="decimal" value="' + esc(f.pct == null ? '' : f.pct) + '"></label>' +
      '<div class="w"><b>صورة أو فيديو ترويجي (اختياري)</b><div class="ad-md"><label class="ad-up">📷 ' + (has(f) && !isV(f) ? 'تغيير الصورة' : 'صورة') + '<input type="file" accept="image/*" data-aup="img"></label><label class="ad-up">🎬 ' + (isV(f) ? 'تغيير الفيديو' : 'فيديو حتى 10 ثوانٍ') + '<input type="file" accept="video/mp4,video/quicktime,video/webm,video/*" data-aup="vid"></label>' + (has(f) ? '<button type="button" class="bt-b l" data-aux="1">حذف ' + (isV(f) ? 'الفيديو' : 'الصورة') + '</button>' : '') + '</div>' +
      (has(f) ? '<label class="ad-so"><input type="checkbox" data-aso1="1"' + (f.solo ? ' checked' : '') + '> إظهار ' + (isV(f) ? 'الفيديو' : 'الصورة') + ' فقط بدون كتابة (العنوان يظهر في ردود جيجي وشريط أعلى الصفحة فقط)</label>' : '') + '</div>' +
      '<div class="w"><b>أين يظهر</b>' + pick('places', PL, f.places) + '</div><div class="w"><b>زر العرض يفتح</b>' + pick('btn', BT, [f.btn]) + '</div>' +
      '<p class="w">جيجي تخبر العميل بالعروض السارية فقط. إرسال العرض للعملاء بالواتساب يُفعَّل بعد ربط الرقم الرسمي.</p><div class="w"><button type="submit" class="bt-b" data-bsave value="1">نشر العرض</button> <button type="submit" class="bt-b l" data-bsave value="0">حفظ بدون نشر</button>' +
      (f.id ? ' <button type="button" class="bt-b l" data-anew="1">إلغاء التعديل</button> <button type="button" class="bt-b l x" data-bsave data-adel="' + f.id + '">حذف العرض</button>' : '') + '</div></form>' +
      '<section class="bt-p"><h2>👁 كما يراه العميل</h2><div data-apv="1">' + X.card(shown(), true) + '</div><p style="margin-top:10px">السعر قبل الخصم يأتي من «أسعار الاستقدام»، فإذا تغيّر السعر تغيّر العرض معه.</p></section></div>';
    return h;
  }
  function has(f) { return !!(f.img || f.src || isV(f)); }
  function isV(f) { return !!(f.vid || f.vsrc); }
  function preview() {
    var e = document.querySelector('[data-apv]'); if (!e) return; var v = e.querySelector('video'), n; e.innerHTML = X.card(shown(), true);
    n = e.querySelector('video'); if (v && n && v.src === n.src) { n.replaceWith(v); if (v.autoplay) v.play().catch(function () { }); } /* الكتابة لا تعيد الفيديو من أوله */
  }

  /* الصورة تُصغَّر قبل الرفع */
  function shrink(file, done) {
    var u = URL.createObjectURL(file), i = new Image();
    i.onload = function () { var r = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * r); c.height = Math.round(i.height * r); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(done, 'image/jpeg', .85); };
    i.onerror = function () { URL.revokeObjectURL(u); done(null); }; i.src = u;
  }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, function (c) { return (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16); }); }
  /* الفيديو: حتى 10 ثوانٍ و25 ميجابايت، وتؤخذ منه لقطة تظهر قبل تشغيله */
  function clip(file, done) {
    if (file.size > 25 * 1048576) return done('حجم الفيديو ' + Math.ceil(file.size / 1048576) + ' ميجابايت · الحد 25 ميجابايت');
    var u = URL.createObjectURL(file), v = document.createElement('video'), end = 0, tm = setTimeout(function () { fin('تعذّر فتح هذا الفيديو · جرّب فيديو آخر بصيغة MP4'); }, 15000);
    function fin(m, b) { if (end) return; end = 1; clearTimeout(tm); if (m) URL.revokeObjectURL(u); done(m, b, u); }
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onerror = function () { fin('تعذّر فتح هذا الفيديو · جرّب فيديو آخر بصيغة MP4'); };
    var len = 0;
    function check() {
      if (len > 10.9) return fin('مدة الفيديو ' + Math.round(len) + ' ثانية · الحد 10 ثوانٍ، قصّه من جوالك ثم اختره');
      v.currentTime = Math.min(.5, len / 2);
    }
    v.onloadeddata = function () { if (!v.videoWidth) return fin('الملف ليس فيديو'); if (isFinite(v.duration)) { len = v.duration; check(); } else v.currentTime = 1e7; }; /* بعض الفيديوهات لا تذكر مدتها: تُعرف من آخرها */
    v.onseeked = function () { if (!len) { len = v.currentTime || .1; return check(); } var r = Math.min(1, 1200 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * r); c.height = Math.round(v.videoHeight * r); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(function (b) { fin('', b); }, 'image/jpeg', .85); };
    v.src = u;
  }
  function upload(b, v) {
    var ty = v ? (/quicktime|webm/.exec(b.type) || ['mp4'])[0] : 'jpeg', p = 'offers/' + uuid() + '.' + ({ quicktime: 'mov', jpeg: 'jpg' }[ty] || ty);
    return fetch(SB + '/storage/v1/object/' + (v ? 'promo' : 'brand') + '/' + p, { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + token(), 'Content-Type': (v ? 'video/' : 'image/') + ty, 'Cache-Control': 'max-age=31536000' }, body: b }).then(function (r) { if (!r.ok) throw new Error(v ? 'تعذّر رفع الفيديو. حاول مرة ثانية.' : 'تعذّر رفع الصورة. حاول مرة ثانية.'); return p; });
  }
  function save(pub) {
    var f = S.of; if (S.saving) return;
    var m = !f.t.trim() ? 'اكتب عنوان العرض' : !f.from || !f.to ? 'حدّد بداية العرض ونهايته' : f.to < f.from ? 'نهاية العرض قبل بدايته' : pub && f.to < today() ? 'تاريخ نهاية العرض مضى · اختر تاريخًا قادمًا' : !!f.nat !== !!+f.pct ? 'اختر الجنسية واكتب نسبة الخصم معًا، أو اتركهما فارغين' : !f.places.length ? 'اختر مكان ظهور العرض' : '';
    if (m) return toast('⚠ ' + m);
    lock(true); if (f.vblob) toast('جارٍ رفع الفيديو… لا تغلق الصفحة');
    Promise.all([f.blob ? upload(f.blob) : f.img, f.vblob ? upload(f.vblob, true) : f.vid]).then(function (R) {
      var img = f.img = R[0]; f.vid = R[1]; f.blob = f.vblob = null; lock(false);
      act('co_offer_save', { p_id: f.id, p: { t: f.t, b: f.b, from: f.from, to: f.to, nat: f.nat, pct: String(+f.pct || ''), img: img || '', vid: f.vid || '', solo: !!f.solo, places: f.places, btn: f.btn, on: pub } }, pub ? (f.from > today() ? '✅ حُفظ العرض، ويبدأ وحده في ' + dd(f.from) : '✅ نُشر العرض') : '✅ حُفظ العرض بدون نشر', function () { S.of = null; S.dirty = false; });
    }, function (e) { lock(false); toast('⚠ ' + errm(e)); });
  }

  /* ---------- صورة للنشر ---------- */
  function pic(src) { return fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return new Promise(function (y, n) { var i = new Image(); i.onload = function () { y(i); }; i.onerror = n; i.src = URL.createObjectURL(b); }); }); }
  function poster(o) {
    var F = '"IBM Plex Sans Arabic",Tajawal,"Segoe UI",Tahoma,sans-serif', W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    return Promise.all([pic('logo-mhr.webp?v=h1'), o.img ? pic(X.img(o.img)).catch(function () { return null; }) : null, document.fonts ? Promise.all(['700 70px ' + F, '400 40px ' + F].map(function (f) { return document.fonts.load(f, 'عرض').catch(function () { }); })) : null]).then(function (R) {
      var logo = R[0], im = R[1], z = im ? 1 : 1.3, y;
      g.fillStyle = '#0E2747'; g.fillRect(0, 0, W, H); g.fillStyle = '#E3B24C'; g.fillRect(0, 0, W, 14); g.direction = 'rtl'; g.textAlign = 'center';
      function box(x, t, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, t, w, h, r); else g.rect(x, t, w, h); }
      function put(t, size, wt, col, gap, max) {
        size = Math.round(size * z);
        g.font = wt + ' ' + size + 'px ' + F; g.fillStyle = col; var L = [], l = ''; t.split(/\s+/).forEach(function (w) { var n = l ? l + ' ' + w : w; if (g.measureText(n).width > 940 && l) { L.push(l); l = w; } else l = n; }); if (l) L.push(l);
        L.slice(0, max || 3).forEach(function (x) { y += size * 1.4; g.fillText(x, W / 2, y); }); y += gap;
      }
      var lh = im ? 120 : 220, lw = lh * logo.width / logo.height; g.fillStyle = '#fff'; box(W / 2 - lw / 2 - 30, 60, lw + 60, lh + 36, 28); g.fill(); g.drawImage(logo, W / 2 - lw / 2, 78, lw, lh); y = 60 + lh + 36 + 30;
      if (im) { var bw = 940, bh = 440, r = Math.max(bw / im.width, bh / im.height), sw = bw / r, sh = bh / r; g.save(); box(70, y, bw, bh, 30); g.clip(); g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 70, y, bw, bh); g.restore(); y += bh; } else y += 70;
      put(o.t, 68, 700, '#fff', 10, 2); if (o.b) put(o.b, 38, 400, '#E6EEF8', 16, 3);
      if (o.price && o.pct) {
        var s = money(o.price) + ' ر.س'; put('بدل ' + s, 38, 400, '#B4C4D8', 0); put(money(X.after(o)) + ' ر.س', 84, 700, '#F2B544', 4); put('استقدام ' + o.nat + ' · قبل الضريبة والتأمين', 32, 400, '#C9D6E6', 0);
      }
      put('حتى ' + dd(o.to), 34, 400, '#C9D6E6', 0);
      g.fillStyle = '#E3B24C'; g.fillRect(0, H - 170, W, 170); y = H - 178; z = 1; put('شركة أصايل المنصورة للاستقدام', 42, 700, '#0B1B2E', 0); put('واتساب ' + X.ph(), 44, 700, '#0B1B2E', 0);
      return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
    });
  }
  var making = false;
  function share(o) {
    if (making) return; making = true; toast('جارٍ تجهيز الصورة…');
    poster(o).then(function (b) {
      making = false;
      var u = URL.createObjectURL(b), name = 'عرض-' + o.t.replace(/[\\/:*?"<>|\s]+/g, '-') + '.png', file = new File([b], name, { type: 'image/png' }), can = navigator.canShare && navigator.canShare({ files: [file] });
      var d = document.createElement('dialog'); d.className = 'jjd ad-sh'; d.dir = 'rtl';
      d.innerHTML = '<h2>🖼 صورة للنشر</h2><img alt="صورة العرض: ' + esc(o.t) + '" src="' + u + '"><div><a class="xbt" download="' + esc(name) + '" href="' + u + '">تحميل الصورة</a>' + (can ? '<button type="button" class="xbt ghost" data-s="1">مشاركة</button>' : '') + '<button type="button" class="xbt ghost" data-x="1">إغلاق</button></div>';
      document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); URL.revokeObjectURL(u); });
      d.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-s]')) navigator.share({ files: [file] }).catch(function () { }); });
      d.showModal();
    }, function () { making = false; toast('⚠ تعذّر تجهيز الصورة. حاول مرة ثانية.'); });
  }

  /* ---------- معلومات الشركة ---------- */
  function cv(s, k) { var c = S.d.cfg[s]; return c && c[k] || X.DEF[k] || ''; }
  function info() {
    var a = S.d.cfg.alert || {}, t = today(), st = !a.t ? '' : a.to < t ? chip('انتهى', 'r') : a.from > t ? chip('مجدول', 'u') : chip('ظاهر الآن', 'v');
    function ta(k, l, r) { return '<label class="w">' + l + '<textarea name="' + k + '" rows="' + r + '">' + esc(cv('about', k)) + '</textarea></label>'; }
    function inp(s, k, l, c) { return '<label' + (c ? ' class="' + c + '"' : '') + '>' + l + '<input name="' + k + '" value="' + esc(cv(s, k)) + '"></label>'; }
    function og(s) { return S.d.cfg[s] ? ' <button type="button" class="bt-b l" data-bsave data-aorg="' + s + '">النص الأصلي</button>' : ''; }
    return '<div class="bt-2"><form class="bt-p ad-f" data-acf="about"><h2>🏢 من نحن</h2>' + inp('about', 'h', 'السطر الأول', 'w') + ta('t', 'النص (كل فقرة في سطر)', 8) + ta('p', 'النقاط (كل نقطة في سطر)', 5) + ta('s1', 'قصتنا (الجزء الظاهر)', 6) + ta('s2', 'تكملة القصة (تظهر عند الضغط على «اقرأ القصة كاملة»، والعنوان يبدأ بعلامة #)', 8) +
      '<div class="w"><button type="submit" class="bt-b" data-bsave>حفظ</button>' + og('about') + '</div></form><div><form class="bt-p hot" data-acf="wa"><h2>📱 رقم الواتساب الرئيسي</h2><p>يظهر في الموقع وعند جيجي وفي قوالب الرسائل</p><input class="ad-ph" name="ph" inputmode="tel" dir="ltr" maxlength="20" aria-label="رقم الواتساب الرئيسي" value="' + esc(cv('wa', 'ph')) + '"><button type="submit" class="bt-b" data-bsave>حفظ</button></form>' +
      '<form class="bt-p ad-f" data-acf="info"><h2>🕘 الدوام والموقع</h2>' + inp('info', 'am', 'الفترة الصباحية') + inp('info', 'pm', 'الفترة المسائية') + inp('info', 'dur', 'مدة الاستقدام المتوقعة', 'w') + '<label class="w">العنوان<textarea name="addr" rows="3" maxlength="300">' + esc(cv('info', 'addr')) + '</textarea></label><label class="w">رابط الخريطة<input name="map" dir="ltr" value="' + esc(cv('info', 'map')) + '"></label><p class="w">تتغير في الموقع وعند جيجي معًا</p><div class="w"><button type="submit" class="bt-b" data-bsave>حفظ</button>' + og('info') + '</div></form></div></div>' +
      '<form class="bt-p" data-acf="alert"><div class="bt-h"><div><h2>📢 تنبيه مؤقت</h2><p>شريط أعلى الموقع يظهر ويختفي في تاريخه</p></div>' + st + '</div><div class="ad-f ad-al"><label>النص<input name="t" maxlength="300" placeholder="مثال: موعد إجازة أو تغيير مؤقت في الدوام" value="' + esc(a.t || '') + '"></label><label>يبدأ<input type="date" name="from" value="' + esc(a.from || t) + '"></label><label>ينتهي<input type="date" name="to" value="' + esc(a.to || plus(3)) + '"></label><div><button type="submit" class="bt-b" data-bsave>حفظ</button>' + (a.t ? ' <button type="button" class="bt-b l" data-bsave data-aorg="alert">حذف التنبيه</button>' : '') + '</div></div></form>';
  }
  function saveCfg(f) {
    var s = f.dataset.acf, p = {}; [].forEach.call(f.elements, function (e) { if (e.name) p[e.name] = e.value.replace(/\r/g, '').trim(); });
    if (s === 'alert' && !p.t) return toast('⚠ اكتب نص التنبيه');
    if (s === 'alert' && p.to < today()) return toast('⚠ تاريخ نهاية التنبيه مضى · اختر تاريخًا قادمًا');
    if (s !== 'alert') Object.keys(p).forEach(function (k) { if (p[k] === X.DEF[k]) p[k] = ''; }); /* ما لم يتغيّر يبقى على النص الأصلي */
    act('co_cfg_save', { p_sec: s, p: p }, '✅ تم الحفظ', function () { S.dirty = false; });
  }

  /* ---------- موظفو التواصل ---------- */
  function person() { return { id: null, name: '', ph: '', spec: '', wa: true, call: true }; }
  function people() {
    var L = S.d.staff, f = S.st || (S.st = person()), w = []; if (f.wa) w.push('wa'); if (f.call) w.push('call');
    var h = '<form class="bt-p hot" data-ast="1"><h2>' + (f.id ? '✏ تعديل الموظف' : '＋ إضافة موظف') + '</h2><div class="ad-f ad-al"><label>اسم الموظف<input name="name" maxlength="60" placeholder="اكتب الاسم" value="' + esc(f.name) + '"></label><label>رقم الجوال<input name="ph" inputmode="tel" dir="ltr" maxlength="20" placeholder="05xxxxxxxx" value="' + esc(f.ph) + '"></label><label>التخصص<input name="spec" maxlength="60" placeholder="مثال: الاستقدام والعقود" value="' + esc(f.spec) + '"></label><div><button type="submit" class="bt-b" data-bsave>' + (f.id ? 'حفظ' : 'إضافة') + '</button>' + (f.id ? ' <button type="button" class="bt-b l" data-asn="1">إلغاء</button>' : '') + '</div></div>' +
      '<div class="ad-r"><b>اختيار سريع للتخصص</b><div class="ad-pk">' + SPEC.map(function (s) { return '<button type="button" data-asp="' + s + '" aria-pressed="' + (f.spec === s) + '">' + s + '</button>'; }).join('') + '</div></div><div class="ad-r"><b>طرق التواصل معه</b>' + pick('way', { wa: '💬 واتساب', call: '📞 اتصال' }, w) + '</div></form>';
    return h + '<section class="bt-p"><div class="bt-h"><div><h2>👥 الموظفون الظاهرون للعميل</h2><p>بهذا الترتيب تظهر للعميل عند الضغط على «تواصل معنا»</p></div><button type="button" class="bt-b l" data-acv="1">👁 كما يراها العميل</button></div>' + (L.length ? '<table class="bt-t"><thead><tr><th>الاسم</th><th>الجوال</th><th>التخصص</th><th>الحالة</th><th><span class="bt-sr">الإجراء</span></th></tr></thead><tbody>' + L.map(function (s, i) {
      return '<tr' + (s.on ? '' : ' class="dn"') + '><td><b>' + esc(s.name) + '</b></td><td><bdi dir="ltr">' + esc(s.ph) + '</bdi><small>' + [s.wa && 'واتساب', s.call && 'اتصال'].filter(Boolean).join(' · ') + '</small></td><td>' + esc(s.spec) + '</td><td>' + (s.on ? chip('ظاهر', 'v') : chip('مخفي', 'o')) + '</td><td class="a">' + mv('staff', s.id, i, L.length) + '<button type="button" class="bt-b l" data-ase="' + s.id + '">تعديل</button><button type="button" class="bt-b l" data-bsave data-aso="' + s.id + '">' + (s.on ? 'إخفاء' : 'إظهار') + '</button><button type="button" class="bt-b l x" data-bsave data-asd="' + s.id + '">حذف</button></td></tr>';
    }).join('') + '</tbody></table>' : '<div class="bt-n">لم تضف موظفين بعد</div>') + '<p style="margin-top:12px">إذا لم يكن هناك موظف ظاهر، يتواصل العميل مع الرقم الرئيسي <bdi dir="ltr">' + esc(cv('wa', 'ph')) + '</bdi>.</p></section>';
  }

  /* ---------- الرسم ---------- */
  function html() {
    var h = '<i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>الإعلانات والعروض ومن نحن</h1><p class="mut">عروض الشركة، ومعلوماتها، ومن يتواصل مع العميل</p></div></header>'; /* z28 يُفرغ الصفحة إن لم يجد علامته */
    if (!S.d) return h + '<section class="bt-p bt-n"' + (S.err ? ' role="alert"' : '') + '>' + (S.err ? esc(S.err) : 'جارٍ تجهيز البيانات…') + '</section>';
    function tb(k, t) { return '<button type="button" role="tab" aria-selected="' + (S.tab === k) + '" data-atab="' + k + '">' + t + '</button>'; }
    return h + '<div class="bt-tabs" role="tablist">' + tb('of', 'العروض') + tb('in', 'معلومات الشركة') + tb('st', 'موظفو التواصل') + '</div>' + (S.tab === 'of' ? offers() : S.tab === 'in' ? info() : people());
  }
  /* لا تُعاد الصفحة وفيها كتابة لم تُحفظ إلا بعد عمل من الموظف نفسه */
  function paint(force) {
    var el = document.querySelector('.ad-w'); if (!on() || !el) return;
    if (!force && !S.force && S.dirty) { S.sig = ''; return; }
    S.force = false; el.innerHTML = html();
  }
  window.XP_ADS = { t: 'الإعلانات والعروض ومن نحن', r: function () { if (Date.now() - S.at > 3000) setTimeout(load, 0); return '<div class="bt-w ad-w">' + html() + '</div>'; } };
  setInterval(function () { if (on() && !document.hidden && !S.dirty) load(); }, 60000);

  /* ---------- الأحداث ---------- */
  function find(k, id) { return S.d[k].filter(function (x) { return x.id === +id; })[0]; }
  function top(q) { var e = document.querySelector(q); if (e) { e.scrollIntoView({ block: 'center' }); var i = e.querySelector('input[name]'); if (i) i.focus({ preventScroll: true }); } }
  function leave() { return !S.dirty || confirm('في الصفحة كتابة لم تُحفظ. هل تريد تركها؟'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ad-w button'); if (!b || b.disabled) return; var d = b.dataset, f = S.of, o;
    if (d.atab) { if (d.atab === S.tab || !leave()) return; S.dirty = false; S.of = S.st = null; S.tab = d.atab; paint(true); }
    else if (d.anew) { if (!leave()) return; S.dirty = false; S.of = null; paint(true); top('[data-aof]'); }
    else if (d.aed) { if (!leave()) return; o = find('offers', d.aed); S.dirty = false; S.of = Object.assign({}, o, { nat: o.nat || '', places: o.places.slice() }); paint(true); top('[data-aof]'); }
    else if (d.aon) { o = find('offers', d.aon); act('co_offer_on', { p_id: o.id, p_on: !o.on }, o.on ? '✅ أُوقف العرض' : '✅ اشتغل العرض', function () { if (f && f.id === o.id) S.of = null; }); }
    else if (d.adel) { if (confirm('حذف العرض «' + f.t + '» نهائيًا؟')) act('co_offer_del', { p_id: +d.adel }, '✅ حُذف العرض', function () { S.of = null; S.dirty = false; }); }
    else if (d.aim) share(find('offers', d.aim));
    else if (d.amv) act('co_move', { p_kind: d.amv, p_id: +d.id, p_dir: +d.dir }, '✅ تغيّر الترتيب');
    else if (d.atp) { var t = TP[+d.atp], r = t[3]() || [today(), plus(14)]; f.tp = +d.atp; f.t = t[1]; f.b = t[2]; f.from = r[0]; f.to = r[1]; S.dirty = !!+d.atp; paint(true); }
    else if (d.aux) { f.img = f.vid = f.blob = f.vblob = null; f.src = f.vsrc = ''; f.solo = false; S.dirty = true; paint(true); }
    else if (d.apk) {
      if (d.apk === 'btn') f.btn = d.v; else if (d.apk === 'places') { var i = f.places.indexOf(d.v); if (i < 0) f.places.push(d.v); else f.places.splice(i, 1); } else S.st[d.v] = !S.st[d.v];
      S.dirty = true; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', d.apk === 'btn' ? f.btn === x.dataset.v : d.apk === 'places' ? f.places.indexOf(x.dataset.v) >= 0 : S.st[x.dataset.v]); }); if (d.apk !== 'way') preview();
    }
    else if (d.aorg) { if (confirm(d.aorg === 'alert' ? 'حذف التنبيه؟' : 'إرجاع النص الأصلي؟ يُحذف ما كتبته في هذا القسم.')) act('co_cfg_save', { p_sec: d.aorg, p: {} }, d.aorg === 'alert' ? '✅ حُذف التنبيه' : '✅ رجع النص الأصلي', function () { S.dirty = false; }); }
    else if (d.asp) { S.st.spec = d.asp; S.dirty = true; document.querySelector('[data-ast]').spec.value = d.asp; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
    else if (d.asn) { S.st = null; S.dirty = false; paint(true); }
    else if (d.ase) { if (!leave()) return; S.dirty = false; S.st = Object.assign({}, find('staff', d.ase)); paint(true); top('[data-ast]'); }
    else if (d.aso) { o = find('staff', d.aso); act('co_staff_on', { p_id: o.id, p_on: !o.on }, o.on ? '✅ أُخفي عن العميل' : '✅ ظهر للعميل'); }
    else if (d.asd) { o = find('staff', d.asd); if (confirm('حذف «' + o.name + '» من موظفي التواصل؟')) act('co_staff_del', { p_id: o.id }, '✅ حُذف الموظف', function () { if (S.st && S.st.id === o.id) S.st = null; }); }
    else if (d.acv) X.contact();
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.closest || !f.closest('.ad-w')) return; e.preventDefault();
    if (f.dataset.aof) save(!(e.submitter && e.submitter.value === '0'));
    else if (f.dataset.acf) saveCfg(f);
    else if (f.dataset.ast) {
      var s = S.st, m = !s.name.trim() ? 'اكتب اسم الموظف' : !s.ph.trim() ? 'اكتب رقم الجوال' : !s.spec.trim() ? 'اكتب تخصص الموظف' : !s.wa && !s.call ? 'اختر واتساب أو اتصال' : '';
      if (m) return toast('⚠ ' + m);
      act('co_staff_save', { p_id: s.id, p_name: s.name, p_ph: s.ph, p_spec: s.spec, p_wa: s.wa, p_call: s.call }, s.id ? '✅ حُفظ التعديل' : '✅ أُضيف الموظف', function () { S.st = null; S.dirty = false; });
    }
  });
  function typed(e) {
    var t = e.target, f = t.closest && t.closest('.ad-w form'); if (!f) return;
    if (t.dataset.aup) {
      if (e.type !== 'change' || !t.files[0]) return; var fi = t.files[0], o = S.of;
      if (t.dataset.aup === 'vid') { t.value = ''; toast('جارٍ تجهيز الفيديو…'); clip(fi, function (m, b, u) { if (m) return toast('⚠ ' + m); o.vblob = fi; o.vsrc = u; o.blob = b; o.src = b ? URL.createObjectURL(b) : ''; o.img = o.vid = null; S.dirty = true; paint(true); }); return; }
      shrink(t.files[0], function (b) { if (!b) return toast('⚠ الملف ليس صورة صالحة'); o.blob = b; o.src = URL.createObjectURL(b); o.vid = o.vblob = null; o.vsrc = ''; S.dirty = true; paint(true); }); return;
    }
    if (t.dataset.aso1) { S.of.solo = t.checked; S.dirty = true; preview(); return; }
    if (!t.name) return; S.dirty = true;
    if (f.dataset.aof) { S.of[t.name] = t.value; preview(); }
    if (f.dataset.ast) { S.st[t.name] = t.value; if (t.name === 'spec') f.querySelectorAll('[data-asp]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.asp === t.value.trim()); }); }
  }
  document.addEventListener('input', typed); document.addEventListener('change', typed);

  var css = document.createElement('style');
  css.textContent = '.ad-w .bt-c{white-space:nowrap}.ad-f{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 14px}.ad-f>h2,.ad-f .w{grid-column:1/-1}.ad-f .w,.ad-f p{margin:0}.ad-w label{font-weight:700;font-size:14.5px;display:block}.ad-w form b{font-size:14.5px}.ad-md{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ad-w .ad-so{display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:400}.ad-w .ad-so input{width:20px;height:20px;min-height:0;margin:0;flex:none}.ad-w input:not([type=file]):not([type=checkbox]),.ad-w textarea,.ad-f select{font:inherit;font-weight:400;font-size:15px;color:#0B1F3A;background:#fff;border:1.5px solid #B9C5D6;border-radius:10px;padding:9px 12px;box-sizing:border-box;width:100%;display:block;margin-top:4px;min-height:44px}.ad-w textarea{line-height:1.8}' +
    '.ad-al{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) auto;align-items:end}.ad-al .bt-b{min-height:44px}.ad-r{margin-top:12px}.ad-pk{display:flex;gap:7px;flex-wrap:wrap;margin-top:5px}.ad-pk button{border:1.5px solid #B9C5D6;border-radius:999px;padding:6px 15px;font:inherit;font-weight:700;font-size:14px;background:#fff;color:#0B1F3A;cursor:pointer}.ad-pk [aria-pressed=true]{background:#E7EEF9;border-color:#1E5BB8;color:#1E4A8C}' +
    '.ad-w .ad-up{display:inline-block;border:1.5px dashed #7F93AE;border-radius:10px;padding:9px 16px;cursor:pointer;margin-top:5px}.ad-up input{position:absolute;width:1px;height:1px;opacity:0}.ad-up:focus-within{outline:3px solid #3D8BFF}.ad-w input.ad-ph{font-weight:800;font-size:20px;text-align:center;margin:6px 0 10px}.ad-w .bt-b.x{color:#A3201A!important;border-color:#D98F8A}.ad-w [data-apv] p{color:#E6EEF8;font-size:15px;margin:0}.ad-w [data-apv] .co-sm{font-size:13.5px}.ad-w .bt-p>h2{margin-bottom:6px}' +
    '.ad-sh{width:min(460px,calc(100vw - 28px));max-height:calc(100dvh - 24px);overflow:auto}.ad-sh img{width:100%;border-radius:12px;display:block;margin-bottom:12px}.ad-sh div{display:flex;gap:8px;flex-wrap:wrap}.ad-sh a.xbt{display:inline-flex;align-items:center;text-decoration:none}@media(max-width:800px){.ad-al{grid-template-columns:minmax(0,1fr)}}';
  document.head.appendChild(css);
})();
