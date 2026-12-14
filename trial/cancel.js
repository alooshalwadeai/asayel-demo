/* trial/cancel.js · إلغاء العقد بعلامة ✕ في «متابعة الاستقدام» وصفحة «العقود الملغاة» (#/Cancelled) ضمن «الإدارة» · طلب علي 14/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   يُحمَّل قبل z17 و z18 و z19 (يعدّل الصلاحيات والقائمة وبطاقة الطلب). الصلاحية: rec_cancel ضمن «مراحل الاستقدام» (تتحقق منها القاعدة أيضًا).
   الدوال: staff_rec_cancel · staff_rec_cancels */
(function () {
  'use strict';
  if (window.XP_CNL) return; window.XP_CNL = 1;
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z18 = MP.z18 || []).push(['["Reports","التقارير والطباعة",["pg_reports"]]', '["Cancelled","العقود الملغاة",["rec_cancel"]],["Reports","التقارير والطباعة",["pg_reports"]]']);
  (MP.z17 = MP.z17 || []).push(['["v9","تسليم العاملة للعميل"]', '["v9","تسليم العاملة للعميل"],["rec_cancel","إلغاء العقد (✕) ورؤية العقود الملغاة"]']);
  (MP.z19 = MP.z19 || []).push(
    ['+h(A(t.stage_at))+"</span>":"")+"</div>"', '+h(A(t.stage_at))+"</span>":"")+window.XP_CNLB(t,C()||F("rec_cancel",t.nat))+"</div>"'],
    ['function I(t,e){return t.error?', 'window.XP_Z19Q=function(){q(!0);W()};function I(t,e){return t.error?']);

  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', ROW = {}, saving = false;
  var S = { d: null, busy: false, asked: false, err: '', q: '' };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on() { return /^#\/Cancelled(?![A-Za-z])/.test(location.hash || ''); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else alert(m); }
  function digits(t) { return String(t == null ? '' : t).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); }
  function norm(t) { return digits(t).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim(); }
  function amt(t) { var s = digits(t).trim().replace(/٫/g, '.').replace(/[٬\s]/g, ''); if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, ''); return s === '' ? 0 : /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN; }
  function fmt(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-cnl' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function msg(e, d) { var m = (e && (e.hint || e.message)) || ''; return /JWT|jwt|expired/.test(m) ? 'انتهت جلسة الدخول · سجّل دخولك من جديد' : /[\u0600-\u06FF]/.test(m) ? m : d; }

  /* زر ✕ في بطاقة الطلب */
  window.XP_CNLB = function (t, ok) {
    if (!ok || t.status !== 'paid' || t.stage >= 9) return '';
    ROW[t.id] = t;
    return '<button type="button" class="cnl-x" data-cnl="' + esc(t.id) + '" title="إلغاء العقد" aria-label="إلغاء عقد الطلب رقم ' + esc(t.ref) + '">✕</button>';
  };
  /* سؤال التأكيد أولًا: «لا» تغلق ويبقى الطلب في مرحلته، و«نعم» تفتح خانة السبب */
  function sure(t) {
    window.XP_U.drawer('إلغاء العقد · طلب #' + t.ref, '<div class="z15f"><p class="full cnl-q">هل أنت متأكد من إلغاء عقد <b>' + esc(t.cust_name) + '</b> للعاملة <b>' + esc(t.worker_name) + '</b>؟</p><div class="full cnl-yn"><button type="button" class="xbt danger" data-cnly="' + esc(t.id) + '">نعم</button><button type="button" class="xbt ghost" data-cnln>لا</button></div></div>');
    setTimeout(function () { var x = document.querySelector('[data-cnln]'); if (x) x.focus(); }, 60);
  }
  function ask(t) {
    var known = Number(t.total) > 0, paid = Math.max(Number(t.total || 0) - Number(t.cust_due || 0), 0), no = t.med_fail_at ? 'لم تجتز الفحص الطبي' : t.stage >= 7 ? 'وصلت إلى المملكة' : '';
    window.XP_U.drawer('✕ إلغاء العقد · طلب #' + t.ref, '<form class="z15f" data-cnlf="' + esc(t.id) + '"><p class="full">العميل <b>' + esc(t.cust_name) + '</b> · العاملة <b>' + esc(t.worker_name) + '</b></p>' +
      '<label class="full">سبب الإلغاء *<textarea data-r rows="3" maxlength="500"></textarea></label>' +
      (known ? '<p class="full">المبلغ الذي يُسترد للعميل: <b>' + fmt(paid) + ' ر.س</b>' + (Number(t.cust_due) > 0 ? ' (القيمة ' + fmt(t.total) + '، والباقي عليه ' + fmt(t.cust_due) + ')' : '') + '</p>'
        : '<label class="full">المبلغ الذي دفعه العميل ويُسترد له (ر.س)<input data-a inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0"></label><p class="mut sm full">قيمة هذا العقد غير مسجّلة في البرنامج. اتركها فارغة إذا لم يدفع.</p>') +
      '<label class="full cnl-c"><input type="checkbox" data-b' + (no ? '' : ' checked') + '> ترجع العاملة ضمن المرشحات ليختارها عميل آخر</label>' + (no ? '<p class="mut sm full">لم نضع العلامة لأن العاملة ' + no + '.</p>' : '') +
      '<p class="mut sm full">يخرج الطلب من المتابعة والحسابات، ويبقى في «العقود الملغاة» ضمن الإدارة. البرنامج يسجّل الاسترداد فقط، وتحويل المبلغ للعميل تنفّذونه بأنفسكم.</p>' +
      '<p class="z15e full" role="alert"></p><button type="submit" class="xbt full danger">إلغاء العقد</button></form>');
    setTimeout(function () { var x = document.querySelector('[data-cnlf] [data-r]'); if (x) x.focus(); }, 60);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cnl],[data-cnx],[data-cnly],[data-cnln]'); if (!b) return;
    if (b.dataset.cnl) { e.preventDefault(); if (ROW[b.dataset.cnl]) sure(ROW[b.dataset.cnl]); } else if (b.dataset.cnly) ask(ROW[b.dataset.cnly]); else if ('cnln' in b.dataset) { var d = document.getElementById('xdr'); if (d) d.classList.remove('show'); } else exp(b.dataset.cnx);
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.dataset || !f.dataset.cnlf) return; e.preventDefault(); if (saving) return;
    var t = ROW[f.dataset.cnlf], er = f.querySelector('.z15e'), r = f.querySelector('[data-r]').value.trim(), i = f.querySelector('[data-a]'), a = i ? amt(i.value) : null, b = f.querySelector('button[type=submit]');
    if (r.length < 3) { er.textContent = 'اكتب سبب الإلغاء'; f.querySelector('[data-r]').focus(); return; }
    if (i && !(a >= 0)) { er.textContent = 'اكتب المبلغ بالأرقام'; i.focus(); return; }
    saving = true; b.disabled = true; er.textContent = '';
    client().rpc('staff_rec_cancel', { p_id: t.id, p_reason: r, p_refund: a, p_back: f.querySelector('[data-b]').checked }).then(function (x) {
      saving = false; b.disabled = false;
      if (x.error) { er.textContent = msg(x.error, 'تعذّر الإلغاء · حدّث الصفحة وحاول مرة ثانية'); return; }
      var d = document.getElementById('xdr'); if (d) d.classList.remove('show');
      S.d = null; S.asked = false; toast('أُلغي عقد ' + (t.cust_name || '') + ' · تجده في «العقود الملغاة»'); if (window.XP_Z19Q) window.XP_Z19Q();
    }, function () { saving = false; b.disabled = false; er.textContent = 'تعذّر الاتصال · تأكد من الإنترنت ثم اضغط مرة ثانية'; });
  });

  /* صفحة «العقود الملغاة» */
  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return; S.busy = true; S.asked = true;
    client().rpc('staff_rec_cancels').then(function (r) { S.busy = false; if (r.error) S.err = msg(r.error, 'تعذّر جلب العقود الملغاة · حدّث الصفحة وحاول مرة ثانية'); else { S.err = ''; S.d = r.data || []; } paint(true); },
      function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }
  function shown() { var q = norm(S.q).split(' '); return S.d.filter(function (o) { var t = norm([o.ref, o.cust, o.phone, o.nid, o.visa, o.musaned, o.worker, o.passport, o.reason, o.by].join(' ')); return q.every(function (x) { return t.indexOf(x) >= 0; }); }); }
  function sum(L) { return L.reduce(function (a, o) { return a + Number(o.refund); }, 0); }
  function l(k, v) { return v ? '<small>' + k + ' <bdi dir="ltr">' + esc(v) + '</bdi></small>' : ''; }
  function table(L) {
    return '<table class="cnl-t"><thead><tr>' + ['الطلب', 'العميل', 'العاملة', 'سبب الإلغاء', 'المسترد (ر.س)', 'ألغاه'].map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (o) {
      return '<tr><td data-l="الطلب"><span><b>#' + esc(o.ref) + '</b>' + l('عقد مساند', o.musaned) + '<small>كان في: ' + esc(o.stage) + '</small></span></td>' +
        '<td data-l="العميل"><span><b>' + esc(o.cust) + '</b>' + l('الجوال', o.phone) + l('الهوية', o.nid) + l('التأشيرة', o.visa) + (o.city ? '<small>' + esc(o.city) + '</small>' : '') + '</span></td>' +
        '<td data-l="العاملة"><span>' + esc(o.worker) + '<small>' + esc(o.nat) + '</small>' + l('الجواز', o.passport) + '<small class="' + (o.back ? 'g' : '') + '">' + (o.back ? 'رجعت ضمن المرشحات' : 'لم ترجع للمرشحات') + '</small></span></td>' +
        '<td data-l="سبب الإلغاء" class="w">' + esc(o.reason) + '</td><td data-l="المسترد (ر.س)" class="n"><b>' + (Number(o.refund) ? fmt(o.refund) : 'لا يوجد') + '</b></td><td data-l="ألغاه"><span>' + esc(o.by) + '<small><bdi dir="ltr">' + esc(o.at) + '</bdi></small></span></td></tr>';
    }).join('') + '</tbody></table>';
  }
  function body() {
    if (S.err) return '<section class="cnl-p cnl-e">' + esc(S.err) + '</section>'; if (!S.d) return '<section class="cnl-p cnl-e">جارٍ جلب العقود الملغاة…</section>';
    var L = shown();
    return '<section class="cnl-p"><div class="cnl-h"><p>' + L.length + ' من ' + S.d.length + ' · مجموع المسترد للعملاء <b>' + fmt(sum(L)) + ' ر.س</b></p><input id="cnlq" type="search" aria-label="بحث" placeholder="بحث بالعميل أو الهوية أو العقد أو العاملة" value="' + esc(S.q) + '"></div>' +
      (L.length ? '<div class="cnl-w">' + table(L) + '</div>' : '<div class="cnl-e">' + (S.d.length ? 'لا توجد نتائج للبحث' : 'لا توجد عقود ملغاة · عند إلغاء عقد من «متابعة الاستقدام» يظهر هنا') + '</div>') + '</section>';
  }
  function paint(force) {
    if (!on() || !staffIn()) return; var m = main(); if (!m || m.querySelector('.z18lock')) return; if (m.querySelector('.cnl') && !force) return;
    var ae = document.activeElement, f = ae && ae.id === 'cnlq', ps = f ? ae.selectionStart : 0;
    m.innerHTML = '<div class="cnl"><i class="z28e" style="display:none" aria-hidden="true"></i><header class="xh"><div><h1>العقود الملغاة</h1><p>العملاء الذين أُلغيت عقودهم، وسبب الإلغاء، ومن ألغاها</p></div><div class="xha"><button type="button" class="xbt ghost" data-cnx="xls">Excel</button><button type="button" class="xbt" data-cnx="print">طباعة</button></div></header>' + body() + '</div>';
    if (f) { var x = document.getElementById('cnlq'); if (x) { x.focus(); x.setSelectionRange(ps, ps); } }
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'cnlq') { S.q = e.target.value; paint(true); } });

  function exp(kind) {
    if (!S.d) return; var L = shown(), day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Riyadh' }), T = 'العقود الملغاة';
    if (kind === 'xls') {
      var C = [['الطلب', 'ref'], ['عقد مساند', 'musaned'], ['العميل', 'cust'], ['الجوال', 'phone'], ['الهوية', 'nid'], ['التأشيرة', 'visa'], ['المدينة', 'city'], ['العاملة', 'worker'], ['الجواز', 'passport'], ['الجنسية', 'nat'], ['الوكيل', 'agent'], ['المرحلة عند الإلغاء', 'stage'], ['سبب الإلغاء', 'reason'], ['المسترد', 'refund'], ['ألغاه', 'by'], ['التاريخ', 'at']];
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO + ' · ' + T) + '</h3><table border="1"><tr>' + C.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr>' + L.map(function (o) { return '<tr>' + C.map(function (c) { return '<td>' + esc(o[c[1]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>'], { type: 'application/vnd.ms-excel' }));
      a.download = T + ' ' + day + '.xls'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return toast('تم تنزيل ملف Excel');
    }
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(f);
    var d = f.contentDocument; d.open();
    d.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + T + '</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:#0B1F3A;margin:0}h1{font-size:17px;margin:8px 0}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0E2747;color:#fff;padding:6px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:6px;border-bottom:1px solid #D6DEE8;vertical-align:top}small{display:block}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body><b>' +
      (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><h1>' + T + ' · ' + day.replace(/-/g, '/') + '</h1>' + table(L) + '<p><b>مجموع المسترد للعملاء: ' + fmt(sum(L)) + ' ر.س</b></p></body></html>'); d.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّرت الطباعة'); } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  var st = document.createElement('style');
  st.textContent = '.cnl-x{flex:none;width:34px;height:34px;border:1px solid #E7B4AE;border-radius:10px;background:#fff;color:#B42318;font:inherit;font-size:16px;font-weight:700;line-height:1;cursor:pointer;margin-inline-start:auto}.z19t+.cnl-x{margin-inline-start:8px}.cnl-q{font-size:17px}.cnl-yn{display:flex;gap:10px}.cnl-yn .xbt{flex:1;justify-content:center;min-height:46px}.cnl-x:hover{background:#B42318;color:#fff}.cnl-x:focus-visible,.cnl :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}.cnl-c{display:flex!important;flex-direction:row!important;align-items:center;gap:8px}.cnl-c input{width:20px!important;height:20px!important;flex:none}[data-cnlf] textarea{width:100%;box-sizing:border-box;font:inherit}' +
    '.cnl{color:#0B1F3A}.cnl>.xh{margin-bottom:14px}.cnl-p{background:#fff;border:1px solid #DCE3EC;border-radius:16px;padding:16px 18px}.cnl-h{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.cnl-h p{margin:0}#cnlq{width:340px;max-width:100%;box-sizing:border-box;height:42px;border:1px solid #C9D3E0;border-radius:10px;padding:0 12px;font:inherit;background:#fff;color:#0B1F3A}.cnl-w{overflow-x:auto}.cnl-e{padding:30px;text-align:center;color:#4A5A70}' +
    '.cnl-t{width:100%;border-collapse:collapse;font-size:14px}.cnl-t th{background:#0E2747;color:#fff;text-align:start;padding:9px;white-space:nowrap}.cnl-t td{padding:10px 9px;border-bottom:1px solid #E6EBF2;vertical-align:top;color:#0B1F3A}.cnl-t small{display:block;font-size:12px;color:#5B6A80}.cnl-t small.g{color:#16794A}.cnl-t .w{min-width:180px;overflow-wrap:anywhere}.cnl-t .n{white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '@media(max-width:640px){.z19t+.cnl-x{margin-inline-start:auto}.cnl-t thead{display:none}.cnl-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:8px 0}.cnl-t td{display:flex;justify-content:space-between;gap:14px;border:0;padding:5px 2px}.cnl-t td::before{content:attr(data-l);font-weight:700;color:#5B6A80;white-space:nowrap}#cnlq{width:100%}}';
  document.head.appendChild(st);

  function reg() {
    var P = window.XP_U && window.XP_U.P; if (!P) return setTimeout(reg, 80);
    P.Cancelled = { t: 'العقود الملغاة', r: function () { return '<header class="xh"><div><h1>العقود الملغاة</h1></div></header>'; } };
    if (on()) { var h = window.XP_HOST; if (h && h.reopen) try { h.reopen(); } catch (e) { } }
  }
  function tick() { if (!on()) { S.asked = false; return; } if (!staffIn()) return; if (!S.asked) load(); paint(false); }
  var t = 0; function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  (function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); })();
  reg();
})();
