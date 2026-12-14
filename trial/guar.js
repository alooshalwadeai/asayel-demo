/* trial/guar.js · «داخل الضمان» (#/Guarantee) و«خارج الضمان» (#/GuaranteeOut) · طلب علي 14/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   العاملة تظهر من وصولها المطار، والضمان 90 يومًا من تاريخ الوصول. لكل وكيل صفحة خاصة: #/Guarantee?w=اسم الوكيل
   يُحمَّل قبل z18 (يعدّل القائمة). الدالة: staff_guarantee */
(function () {
  'use strict';
  if (window.XP_GUAR) return; window.XP_GUAR = 1;
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z18 = MP.z18 || []).push(['["🛡","فترة الضمان",[["Guarantee","فترة الضمان",["pg_guarantee"]]],"one"]',
    '["🛡","فترة الضمان",[["Guarantee","داخل الضمان",["pg_guarantee"]],["GuaranteeOut","خارج الضمان",["pg_guarantee"]]]]']);

  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', NOAG = 'بدون وكيل', SOON = 10, TTL = 60000;
  var S = { d: null, at: 0, busy: false, err: '', q: '' };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function on() { var r = route(); return r === 'Guarantee' || r === 'GuaranteeOut'; }
  function out() { return route() === 'GuaranteeOut'; }
  function agent() { var m = (location.hash || '').match(/[?&]w=([^&]*)/); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function href(isOut, ag) { return '#/' + (isOut ? 'GuaranteeOut' : 'Guarantee') + (ag ? '?w=' + encodeURIComponent(ag) : ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function day(v) { return v ? String(v).slice(0, 10).replace(/-/g, '/') : '-'; }
  function ag(r) { return r.agent || NOAG; }
  function soon(r) { return r.inside && r.left <= SOON; }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true;
    window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-guar' }, global: { headers: { Authorization: 'Bearer ' + token() } } })
      .rpc('staff_guarantee').then(function (r) {
        S.busy = false; S.at = Date.now();
        if (r.error) { var m = r.error.message || ''; S.err = /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : /صلاحية/.test(m) ? 'ليس لديك صلاحية «فترة الضمان» · اطلبها من المدير' : 'تعذّر جلب بيانات الضمان · حدّث الصفحة وحاول مرة ثانية'; }
        else { S.err = ''; S.d = r.data; }
        paint(true);
      }, function () { S.busy = false; S.at = Date.now(); S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }

  /* البحث: الأرقام العربية كالإنجليزية، ولا فرق بين أ/ا و ة/ه و ى/ي، وكل كلمة تُطابق وحدها */
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function rowsOf(isOut, a) { return S.d.rows.filter(function (r) { return r.inside === !isOut && (!a || ag(r) === a); }); }
  function shown() {
    var q = norm(S.q).split(' '), L = rowsOf(out(), agent()).filter(function (r) { var t = norm([r.ref, r.cust, r.phone, r.nid, r.worker, r.passport, r.agent, r.nat].join(' ')); return q.every(function (w) { return t.indexOf(w.replace(/^#/, '')) >= 0; }); });
    /* داخل الضمان: الأقرب انتهاءً أولًا · خارج الضمان: الأحدث خروجًا أولًا */
    return L.sort(function (x, y) { return out() ? y.left - x.left : x.left - y.left; });
  }
  function agents() {
    var o = {}; S.d.agents.forEach(function (a) { o[a.name] = { name: a.name, country: a.country, i: 0, o: 0, s: 0 }; });
    S.d.rows.forEach(function (r) { var k = ag(r); o[k] = o[k] || { name: k, country: r.nat, i: 0, o: 0, s: 0 }; if (r.inside) o[k].i++; else o[k].o++; if (soon(r)) o[k].s++; });
    return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return (b.i + b.o) - (a.i + a.o); });
  }
  function days(n) { return n === 1 ? '1 يوم' : n === 2 ? 'يومان' : n + (n >= 3 && n <= 10 ? ' أيام' : ' يومًا'); }
  function leftTxt(r) { return r.inside ? (r.left === 0 ? 'آخر يوم اليوم' : 'باقي ' + days(r.left)) : 'انتهى قبل ' + days(-r.left); }
  function kpi(l, v, c, s) { return '<div class="gux-kc"><span>' + l + '</span><strong class="' + (c || '') + '">' + v + '</strong><small>' + s + '</small></div>'; }

  function body() {
    if (S.err) return '<section class="gux-p gux-msg">' + esc(S.err) + '</section>';
    if (!S.d) return '<section class="gux-p gux-msg">جارٍ تجهيز بيانات الضمان…</section>';
    var a = agent(), isOut = out(), I = rowsOf(false, a), O = rowsOf(true, a), L = shown(), all = isOut ? O : I, h = '';
    if (a) h += '<div class="gux-tabs"><a class="gux-tab back" href="' + href(isOut) + '">كل الوكلاء</a><a class="gux-tab' + (isOut ? '' : ' on') + '" href="' + href(false, a) + '"' + (isOut ? '' : ' aria-current="page"') + '>داخل الضمان <b>' + I.length + '</b></a><a class="gux-tab' + (isOut ? ' on' : '') + '" href="' + href(true, a) + '"' + (isOut ? ' aria-current="page"' : '') + '>خارج الضمان <b>' + O.length + '</b></a></div>';
    h += '<div class="gux-k">' + kpi('داخل الضمان', I.length, 'g', 'خلال 90 يومًا من الوصول') + kpi('تنتهي قريبًا', I.filter(soon).length, 'a', 'خلال ' + SOON + ' أيام أو أقل') +
      kpi('لم تُسلَّم للعميل بعد', I.filter(function (r) { return !r.delivered; }).length, 'b', 'وصلت والضمان محسوب') + kpi('خارج الضمان', O.length, 'r', 'مضى أكثر من 90 يومًا') + '</div>';
    if (!a) h += '<section class="gux-p"><h2>صفحات الوكلاء</h2><p class="s">اضغط على الوكيل لفتح صفحته الخاصة</p><div class="gux-cards">' + agents().map(function (x) {
      return '<a class="gux-card" href="' + href(isOut, x.name) + '"><b>' + esc(x.name) + '</b><small>' + esc(x.country || '') + '</small><span><i class="g">داخل الضمان <em>' + x.i + '</em></i><i class="r">خارج الضمان <em>' + x.o + '</em></i></span>' + (x.s ? '<u>' + x.s + ' تنتهي قريبًا</u>' : '') + '</a>'; }).join('') + '</div></section>';
    var tb = L.map(function (r) {
      var used = Math.max(0, Math.min(100, (90 - r.left) / 90 * 100)), c = !r.inside ? 'r' : soon(r) ? 'a' : 'g';
      return '<tr><td class="n" data-l="الطلب">#' + esc(r.ref) + '</td><td data-l="العميل"><span>' + esc(r.cust) + '<small dir="ltr">' + esc(r.phone) + '</small></span></td><td data-l="العاملة"><span>' + esc(r.worker) + '<small dir="ltr">' + esc(r.passport) + '</small></span></td><td data-l="الجنسية">' + esc(r.nat) + '</td>' +
        (a ? '' : '<td data-l="الوكيل"><a href="' + href(isOut, ag(r)) + '">' + esc(ag(r)) + '</a></td>') + '<td class="n" data-l="تاريخ الوصول">' + day(r.arrival) + '</td>' +
        '<td data-l="التسليم">' + (r.delivered ? '<span>تم التسليم<small dir="ltr">' + day(r.delivered_at) + '</small></span>' : '<span class="gux-w">لم تُسلَّم · ' + esc(r.stage) + '</span>') + '</td>' +
        '<td class="n" data-l="آخر يوم للضمان">' + day(r.end) + '</td><td data-l="الضمان"><span class="gux-left"><b class="' + c + '">' + leftTxt(r) + '</b><i class="gux-bar"><i class="' + c + '" style="width:' + used + '%"></i></i></span></td></tr>';
    }).join('');
    return h + '<section class="gux-p"><div class="gux-ph"><div><h2>' + (isOut ? 'العاملات خارج الضمان' : 'العاملات داخل الضمان') + (a ? ' · ' + esc(a) : '') + '</h2><p class="s">' + L.length + ' من ' + all.length + (isOut ? ' · الأحدث خروجًا من الضمان أولًا' : ' · الأقرب انتهاءً أولًا') + '</p></div>' +
      '<input id="guxq" type="search" aria-label="بحث" placeholder="بحث باسم العميل أو رقم الهوية أو الجوال أو العاملة أو رقم الطلب" value="' + esc(S.q) + '"></div>' +
      (L.length ? '<div class="gux-tw"><table class="gux-t"><thead><tr><th>الطلب</th><th>العميل</th><th>العاملة</th><th>الجنسية</th>' + (a ? '' : '<th>الوكيل</th>') + '<th>تاريخ الوصول</th><th>التسليم</th><th>آخر يوم للضمان</th><th>الضمان</th></tr></thead><tbody>' + tb + '</tbody></table></div>'
        : '<div class="gux-empty">' + (all.length ? 'لا توجد نتائج للبحث' : isOut ? 'لا توجد عاملات خارج الضمان · تنتقل العاملة هنا تلقائيًا بعد 90 يومًا من وصولها' : 'لا توجد عاملات داخل الضمان · تظهر العاملة هنا بعد تأكيد وصولها المطار') + '</div>') + '</section>';
  }

  var last = '';
  function paint(force) {
    if (!on() || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    if (m.querySelector('.gux') && !force && last === location.hash) return;
    if (last !== location.hash) S.q = '';
    last = location.hash;
    var ae = document.activeElement, qf = ae && ae.id === 'guxq', qs = qf ? ae.selectionStart : 0, a = agent(), t = out() ? 'خارج الضمان' : 'داخل الضمان';
    /* z28e: علامة تمنع z28 من استبدال الصفحة برسالة «لا توجد بيانات بعد» */
    m.innerHTML = '<div class="gux"><i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>' + t + (a ? ' · الوكيل ' + esc(a) : '') + '</h1><p>الضمان 90 يومًا من تاريخ وصول العاملة إلى المملكة</p></div>' +
      '<div class="xha"><button type="button" class="xbt ghost" data-gx="xls">Excel</button><button type="button" class="xbt" data-gx="print">طباعة</button></div></header>' + body() + '</div>';
    var q = m.querySelector('#guxq');
    if (q) { q.oninput = function () { S.q = q.value; paint(true); }; if (qf) { q.focus(); try { q.setSelectionRange(qs, qs); } catch (e) { } } }
    m.querySelectorAll('[data-gx]').forEach(function (b) { b.onclick = function () { exp(b.dataset.gx); }; });
  }

  function exp(kind) {
    if (!S.d) return;
    var a = agent(), title = (out() ? 'خارج الضمان' : 'داخل الضمان') + (a ? ' · الوكيل ' + a : '');
    var H = ['الطلب', 'العميل', 'الجوال', 'العاملة', 'الجواز', 'الجنسية', 'الوكيل', 'تاريخ الوصول', 'التسليم', 'آخر يوم للضمان', 'الضمان'];
    var tbl = '<table><thead><tr>' + H.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + shown().map(function (r) {
      return '<tr>' + ['#' + r.ref, r.cust, r.phone, r.worker, r.passport, r.nat, ag(r), day(r.arrival), r.delivered ? 'تم التسليم ' + day(r.delivered_at) : 'لم تُسلَّم', day(r.end), leftTxt(r)].map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    if (kind === 'xls') {
      var l = document.createElement('a');
      l.href = URL.createObjectURL(new Blob(['\ufeff<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO + ' · ' + title) + '</h3>' + tbl + '</body></html>'], { type: 'application/vnd.ms-excel' }));
      l.download = title.replace(/ · /g, ' ') + ' ' + S.d.today + '.xls'; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); l.remove(); }, 1000); return;
    }
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(f);
    var doc = f.contentDocument; doc.open();
    doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>@page{size:A4 landscape;margin:10mm}body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:#0B1F3A;margin:0}h1{font-size:17px;margin:8px 0}table{width:100%;border-collapse:collapse;font-size:11px}th{background:#0E2747;color:#fff;padding:5px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:4px 5px;border-bottom:1px solid #D6DEE8}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><b>' +
      (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><h1>' + esc(title) + ' · ' + day(S.d.today) + '</h1>' + tbl + '</body></html>');
    doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  var st = document.createElement('style');
  st.textContent = '.gux{color:#0B1F3A}.gux>.xh{margin-bottom:14px}.gux .g{color:#16794A}.gux .r{color:#B42318}.gux .a{color:#8A5A00}.gux .b{color:#1D5FA8}.gux :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}' +
    '.gux-p{background:#fff;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px;margin-bottom:14px}.gux-msg{text-align:center;padding:34px}.gux-p h2{margin:0 0 2px;font-size:17px;color:#0B1F3A}.gux-p .s{margin:0 0 12px;color:#5B6A80;font-size:13px}' +
    '.gux-k{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}.gux-kc{background:#fff;border:1px solid #DCE3EC;border-radius:14px;padding:14px 16px}.gux-kc span,.gux-kc small{display:block;font-size:13px;color:#5B6A80}.gux-kc strong{display:block;font-size:26px;margin:2px 0}' +
    '.gux-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.gux-card{display:block;border:1px solid #DCE3EC;border-radius:14px;padding:14px;background:#FBFCFE;color:#0B1F3A;text-decoration:none}.gux-card:hover{border-color:#1D5FA8;background:#F3F7FD}.gux-card b{display:block;font-size:16px}.gux-card small{color:#5B6A80}' +
    '.gux-card span{display:block;margin-top:8px}.gux-card i{display:flex;justify-content:space-between;font-style:normal;font-size:14px;padding:4px 0}.gux-card em{font-style:normal;font-weight:800}.gux-card u{display:inline-block;margin-top:6px;text-decoration:none;font-size:12px;font-weight:700;background:#FFF4DB;color:#8A5A00;border-radius:99px;padding:2px 10px}' +
    '.gux-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px}.gux-tab{padding:9px 16px;border-radius:10px;border:1px solid #C9D3E0;background:#fff;color:#0B1F3A;font-weight:700;text-decoration:none}.gux-tab.on{background:#1D5FA8;border-color:#1D5FA8;color:#fff}.gux-tab.back{background:transparent;color:#1D5FA8}' +
    '.gux-ph{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}#guxq{height:38px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit;font-size:14px;min-width:430px;margin-bottom:12px;background:#fff;color:#0B1F3A}' +
    '.gux-tw{overflow-x:auto}.gux-t{width:100%;border-collapse:collapse;font-size:14px}.gux-t th{background:#0E2747;color:#fff;text-align:start;padding:9px;white-space:nowrap}.gux-t td{padding:9px;border-bottom:1px solid #EEF2F7;color:#0B1F3A;vertical-align:middle}.gux-t td.n{white-space:nowrap;font-variant-numeric:tabular-nums}.gux-t td small{display:block;font-size:12px;color:#5B6A80;text-align:right}.gux-t td a{color:#1D5FA8;font-weight:700}' +
    '.gux-w{font-size:13px;color:#8A5A00;font-weight:700}.gux-left{display:block;min-width:130px}.gux-left b{font-size:13px}.gux-bar{display:block;height:6px;border-radius:99px;background:#E6ECF4;overflow:hidden;margin-top:5px}.gux-bar i{display:block;height:100%;background:#16794A}.gux-bar i.a{background:#D9930D}.gux-bar i.r{background:#B42318}' +
    '.gux-empty{padding:24px;text-align:center;color:#4A5A70;background:#F6F8FB;border-radius:12px}' +
    '@media(max-width:900px){.gux-k{grid-template-columns:repeat(2,1fr)}}@media(max-width:640px){.gux-t thead{display:none}.gux-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:8px 0}.gux-t td{display:flex;justify-content:space-between;gap:12px;border:0;padding:5px 2px}.gux-t td::before{content:attr(data-l);font-weight:700;color:#5B6A80;white-space:nowrap}#guxq{min-width:0;width:100%}}';
  document.head.appendChild(st);

  /* تسجيل الصفحتين في البرنامج (خارج الضمان صفحة جديدة) */
  function page(t) { return { t: t, r: function () { return '<header class="xh"><div><h1>' + t + '</h1></div></header>'; }, gux: 1 }; }
  function reg() {
    var P = window.XP_U && window.XP_U.P; if (!P) return setTimeout(reg, 80);
    P.Guarantee = page('داخل الضمان'); P.GuaranteeOut = page('خارج الضمان');
    if (on()) { var h = window.XP_HOST; if (h && h.reopen) try { h.reopen(); } catch (e) { } }
  }
  function tick() { if (!on() || !staffIn()) return; var ae = document.activeElement; if (!S.at || (Date.now() - S.at > TTL && !(ae && ae.id === 'guxq'))) load(); paint(false); }
  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  (function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); })();
  reg();
})();
