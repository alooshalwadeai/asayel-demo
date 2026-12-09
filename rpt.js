/* rpt.js · «التقارير والطباعة» في لوحة الإدارة (#/Reports) من بيانات البرنامج الحقيقية.
   يقرأ من الدالة staff_reports (لمن يملك صلاحية صفحة التقارير) بجلسة الموظف.
   خمسة تقارير: طلبات الاستقدام · الوصول · العملاء · المستحقات · الإيواء (الأخير لمن يملك صلاحية الإيواء).
   لكل تقرير تصفية وبحث، وطباعة على A4 بشعار الشركة، وتنزيل Excel، ونسخ.
   z28 كان يُفرغ هذه الصفحة لأنها كانت تعرض تقارير تجريبية؛ نضع علامته .z28e مخفية حتى لا يُفرغها. */
(function () {
  'use strict';
  if (window.XP_RPT) return; window.XP_RPT = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var CO = 'شركة أصايل المنصورة للاستقدام', TTL = 60000;
  var SH = { shelter: 'في الإيواء', wants_transfer: 'ترغب في تجربة النقل', transfer: 'تحت إجراءات النقل', exit: 'تحت إجراءات الخروج من المملكة', returned: 'للإصلاح والعودة إلى الكفيل' };
  var S = { d: null, at: 0, busy: false, err: '', tab: 'orders', f: {} };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }
  function client() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-rpt' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }
  function toast(m) { var h = window.XP_HOST; if (h && h.toast) h.toast(m); else { var d = document.createElement('div'); d.className = 'rpx-toast'; d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); } }
  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }); }
  function day(v) { return v ? String(v).slice(0, 10).replace(/-/g, '/') : ''; }
  function money(n) { return (+n || 0).toLocaleString('en-US') + ' ر.س'; }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return iso(d); }
  function days(from) { if (!from) return ''; var a = new Date(String(from).slice(0, 10) + 'T00:00:00'); return isNaN(a) ? '' : Math.max(0, Math.round((Date.now() - a.getTime()) / 864e5)); }
  function uniq(L, k) { var o = {}; L.forEach(function (r) { if (r[k]) o[r[k]] = 1; }); return Object.keys(o).sort(); }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    client().rpc('staff_reports').then(function (r) {
      S.busy = false;
      if (r.error) S.err = /JWT|jwt|expired/.test(r.error.message || '') ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : (/صلاحية/.test(r.error.message || '') ? r.error.message : 'تعذّر جلب التقارير · حدّث الصفحة وحاول مرة ثانية');
      else { S.d = r.data; S.at = Date.now(); }
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }

  /* ---------- تعريف التقارير ---------- */
  function F(k) { return S.f[S.tab] && S.f[S.tab][k] != null ? S.f[S.tab][k] : ''; }
  function inRange(v, a, b) { v = String(v || '').slice(0, 10); if (a && (!v || v < a)) return false; if (b && (!v || v > b)) return false; return true; }
  function hit(r, keys) { var q = digits(F('q')).trim().toLowerCase(); if (!q) return true; return keys.some(function (k) { return String(r[k] == null ? '' : r[k]).toLowerCase().indexOf(q) >= 0; }); }
  function sel(k, label, opts) { return '<label>' + label + '<select data-rf="' + k + '"><option value="">' + opts[0] + '</option>' + opts.slice(1).map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(F(k)) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>'; }
  function date(k, label) { return '<label>' + label + '<input type="date" data-rf="' + k + '" value="' + esc(F(k)) + '"></label>'; }
  function q(ph) { return '<label class="rpx-q">بحث<input type="search" data-rf="q" placeholder="' + ph + '" value="' + esc(F('q')) + '"></label>'; }
  function tag(t, tone) { return '<span class="rpx-st' + (tone ? ' ' + tone : '') + '">' + esc(t) + '</span>'; }

  var R = {
    orders: {
      t: 'طلبات الاستقدام', s: 'أين وصلت كل عاملة', h: 'طلبات الاستقدام حسب المرحلة',
      n: function (d) { return d.orders.length; },
      flt: function (d) { return date('from', 'آخر تحديث من') + date('to', 'إلى') + sel('stage', 'المرحلة', ['كل المراحل'].concat(stages(d.orders))) + sel('nat', 'الجنسية', ['كل الجنسيات'].concat(uniq(d.orders, 'nat'))) + q('اسم العميل أو العاملة أو الجوال أو رقم الطلب'); },
      rows: function (d) { return d.orders.filter(function (r) { return inRange(r.stage_at, F('from'), F('to')) && (F('stage') === '' || String(r.stage) === String(F('stage'))) && (!F('nat') || r.nat === F('nat')) && hit(r, ['ref', 'cust', 'worker', 'ph', 'visa']); }); },
      cols: [['رقم الطلب', function (r) { return r.ref; }], ['العميل', function (r) { return r.cust; }], ['الجوال', function (r) { return r.ph; }, 'ltr'], ['العاملة', function (r) { return r.worker; }], ['الجنسية', function (r) { return r.nat; }],
        ['المرحلة', function (r) { return r.stage_name; }, 'tag'], ['آخر تحديث', function (r) { return day(r.stage_at); }, 'ltr']],
      top: function (L) { return dist(L); }
    },
    arrivals: {
      t: 'الوصول', s: 'من وصلت في فترة تختارها', h: 'العاملات الواصلات',
      n: function (d) { var a = ago(30); return d.orders.filter(function (r) { return r.arrival && String(r.arrival) >= a; }).length; }, nl: 'آخر 30 يومًا',
      def: function () { return { from: ago(30), to: '' }; },
      flt: function (d) { return date('from', 'تاريخ الوصول من') + date('to', 'إلى') + sel('nat', 'الجنسية', ['كل الجنسيات'].concat(uniq(d.orders, 'nat'))) + q('اسم العميل أو العاملة أو الجوال'); },
      rows: function (d) { return d.orders.filter(function (r) { return r.arrival && inRange(r.arrival, F('from'), F('to')) && (!F('nat') || r.nat === F('nat')) && hit(r, ['ref', 'cust', 'worker', 'ph']); }).sort(function (a, b) { return String(b.arrival).localeCompare(String(a.arrival)); }); },
      cols: [['رقم الطلب', function (r) { return r.ref; }], ['العميل', function (r) { return r.cust; }], ['الجوال', function (r) { return r.ph; }, 'ltr'], ['العاملة', function (r) { return r.worker; }], ['الجنسية', function (r) { return r.nat; }],
        ['تاريخ الوصول', function (r) { return day(r.arrival); }, 'ltr'], ['المرحلة', function (r) { return r.stage_name; }, 'tag']],
      empty: 'لا توجد عاملات واصلات في هذه الفترة · غيّر التاريخ لترى فترة أطول'
    },
    customers: {
      t: 'العملاء', s: 'الحسابات المسجلة', h: 'العملاء المسجلون',
      n: function (d) { return d.customers.length; },
      flt: function () { return date('from', 'تاريخ التسجيل من') + date('to', 'إلى') + sel('src', 'المصدر', ['كل المصادر', ['l', 'من الطلبات القديمة'], ['s', 'سجّلوا من الموقع']]) + sel('ord', 'الطلبات', ['الكل', ['y', 'لهم طلبات'], ['n', 'بدون طلبات']]) + q('الاسم أو الجوال'); },
      rows: function (d) { return d.customers.filter(function (r) { return inRange(r.at, F('from'), F('to')) && (!F('src') || (F('src') === 'l') === !!r.legacy) && (!F('ord') || (F('ord') === 'y') === (r.orders > 0)) && hit(r, ['name', 'ph']); }); },
      cols: [['الاسم', function (r) { return r.name; }], ['الجوال', function (r) { return r.ph; }, 'ltr'], ['تاريخ التسجيل', function (r) { return day(r.at); }, 'ltr'], ['المصدر', function (r) { return r.legacy ? 'الطلبات القديمة' : 'الموقع'; }],
        ['الطلبات', function (r) { return r.orders; }], ['عروض واتساب', function (r) { return r.wa ? 'نعم' : 'لا'; }], ['الحالة', function (r) { return r.blocked ? 'محظور' : 'نشط'; }, 'tag']]
    },
    dues: {
      t: 'المستحقات', s: 'مبالغ على العملاء', h: 'المبالغ المستحقة على العملاء',
      n: function (d) { return money(dues(d).reduce(function (s, r) { return s + (+r.due || 0); }, 0)); },
      flt: function () { return date('from', 'تاريخ التسجيل من') + date('to', 'إلى') + q('اسم العميل أو العاملة أو الجوال أو رقم الطلب'); },
      rows: function (d) { return dues(d).filter(function (r) { return inRange(r.due_at, F('from'), F('to')) && hit(r, ['ref', 'cust', 'worker', 'ph', 'due_note']); }); },
      cols: [['رقم الطلب', function (r) { return r.ref; }], ['العميل', function (r) { return r.cust; }], ['الجوال', function (r) { return r.ph; }, 'ltr'], ['العاملة', function (r) { return r.worker; }],
        ['المبلغ', function (r) { return money(r.due); }], ['الملاحظة', function (r) { return r.due_note || ''; }], ['تاريخ التسجيل', function (r) { return day(r.due_at); }, 'ltr']],
      total: function (L) { return 'الإجمالي: <b>' + money(L.reduce(function (s, r) { return s + (+r.due || 0); }, 0)) + '</b> على ' + L.length + ' طلب'; },
      empty: 'لا توجد مبالغ مستحقة على العملاء'
    },
    shelter: {
      t: 'الإيواء', s: 'المقيمات حاليًا', h: 'تقرير الإيواء',
      n: function (d) { return d.shelter.filter(function (r) { return !r.archived; }).length; },
      def: function () { return { arc: 'now' }; },
      flt: function (d) { return sel('arc', 'السجل', ['الحاليات والأرشيف', ['now', 'المقيمات حاليًا'], ['arc', 'الأرشيف']]) + sel('status', 'الحالة', ['كل الحالات'].concat(Object.keys(SH).map(function (k) { return [k, SH[k]]; }))) + sel('office', 'المكتب', ['كل المكاتب'].concat(uniq(d.shelter, 'office'))) + q('اسم العاملة أو الجواز أو الكفيل'); },
      rows: function (d) { return d.shelter.filter(function (r) { return (F('arc') === '' || (F('arc') === 'arc') === !!r.archived) && (!F('status') || r.status === F('status')) && (!F('office') || r.office === F('office')) && hit(r, ['name', 'pp', 'sponsor']); }); },
      cols: [['العاملة', function (r) { return r.name; }], ['الجنسية', function (r) { return r.nat || ''; }], ['الجواز', function (r) { return r.pp || ''; }, 'ltr'], ['الكفيل', function (r) { return r.sponsor || ''; }], ['المكتب', function (r) { return r.office || ''; }],
        ['الحالة', function (r) { return r.archived ? 'في الأرشيف' : (SH[r.status] || r.status || ''); }, 'tag'], ['تاريخ الإيواء', function (r) { return day(r.since); }, 'ltr'], ['الأيام', function (r) { return r.archived ? '' : days(r.since); }]],
      empty: 'لا توجد سجلات مطابقة'
    }
  };
  function dues(d) { return d.orders.filter(function (r) { return (+r.due || 0) > 0; }); }
  function stages(L) { var o = {}; L.forEach(function (r) { o[r.stage] = r.stage_name; }); return Object.keys(o).sort(function (a, b) { return a - b; }).map(function (k) { return [k, o[k]]; }); }
  function dist(L) {
    var o = {}, mx = 0; L.forEach(function (r) { var k = r.stage; o[k] = o[k] || { n: r.stage_name, c: 0 }; o[k].c++; });
    var ks = Object.keys(o).sort(function (a, b) { return a - b; }); ks.forEach(function (k) { mx = Math.max(mx, o[k].c); });
    if (!ks.length) return '';
    return '<div class="rpx-dist" aria-label="عدد الطلبات في كل مرحلة">' + ks.map(function (k) { return '<div class="rpx-row"><span>' + esc(o[k].n) + '</span><span class="rpx-tr"><i style="width:' + Math.max(2, o[k].c / mx * 100) + '%"></i></span><b>' + o[k].c + '</b></div>'; }).join('') + '</div>';
  }
  function tabs() { return Object.keys(R).filter(function (k) { return k !== 'shelter' || S.d.shelter_ok; }); }

  /* ---------- الرسم ---------- */
  function results() {
    var r = R[S.tab], L = r.rows(S.d);
    var th = '<thead><tr>' + r.cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr></thead>';
    var tb = '<tbody>' + L.map(function (x) { return '<tr>' + r.cols.map(function (c) { var v = c[1](x); return '<td data-l="' + c[0] + '"' + (c[2] === 'ltr' ? ' dir="ltr"' : '') + '>' + (c[2] === 'tag' && v ? tag(v) : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    return (r.top ? r.top(L) : '') +
      (L.length ? '<div class="rpx-tw"><table class="rpx-t">' + th + tb + '</table></div>' : '<p class="rpx-empty">' + (r.empty || 'لا توجد نتائج مطابقة') + '</p>') +
      '<p class="rpx-foot">' + (r.total && L.length ? r.total(L) + ' · ' : '') + 'عدد الصفوف ' + L.length + '</p>';
  }
  function body() {
    if (S.err) return '<section class="xcd rpx-msg"><p>' + esc(S.err) + '</p></section>';
    if (!S.d) return '<section class="xcd rpx-msg"><p>جارٍ تجهيز التقارير…</p></section>';
    var T = tabs(); if (T.indexOf(S.tab) < 0) S.tab = T[0];
    if (!S.f[S.tab]) S.f[S.tab] = R[S.tab].def ? R[S.tab].def() : {};
    var r = R[S.tab];
    return '<div class="rpx-tabs" role="tablist" aria-label="التقارير">' + T.map(function (k) {
      var x = R[k]; return '<button type="button" role="tab" class="rpx-tab' + (k === S.tab ? ' on' : '') + '" aria-selected="' + (k === S.tab) + '" data-rtab="' + k + '"><b>' + x.t + '</b><span>' + (x.nl || x.s) + '</span><strong>' + esc(x.n(S.d)) + '</strong></button>';
    }).join('') + '</div>' +
      '<section class="rpx-panel"><div class="rpx-ph"><div><h2>' + r.h + '</h2><p>بيانات البرنامج حتى ' + esc(day(S.d.at)) + ' ' + esc(String(S.d.at).slice(11)) + '</p></div>' +
      '<div class="rpx-ex" role="group" aria-label="تصدير"><button type="button" class="pr" data-rexp="print">طباعة</button><button type="button" data-rexp="xls">Excel</button><button type="button" data-rexp="copy">نسخ</button></div></div>' +
      '<div class="rpx-flt">' + r.flt(S.d) + '<button type="button" class="rpx-clr" data-rclear="1">مسح التصفية</button></div>' +
      '<div class="rpx-res" aria-live="polite">' + results() + '</div></section>';
  }

  function paint(force) {
    if (route() !== 'Reports' || !staffIn()) return;
    var m = main(); if (!m || m.querySelector('.z18lock')) return;
    if (m.querySelector('.rpx') && !force) return;
    m.innerHTML = '<div class="rpx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>التقارير والطباعة</h1><p>تقارير من بيانات البرنامج الحقيقية · كل تقرير يُطبع أو يُحفظ Excel</p></div><div class="xha"><button type="button" class="xbt ghost" id="rpxre">تحديث</button></div></header>' +
      body() + '</div>';
    var nb = m.querySelector('.rpx');
    var re = nb.querySelector('#rpxre'); if (re) re.onclick = function () { S.at = 0; load(); };
    nb.addEventListener('click', function (e) {
      var t = e.target.closest('[data-rtab]');
      if (t) { if (S.tab !== t.dataset.rtab) { S.tab = t.dataset.rtab; paint(true); var b = main().querySelector('[data-rtab="' + S.tab + '"]'); if (b) b.focus(); } return; }
      if (e.target.closest('[data-rclear]')) { S.f[S.tab] = R[S.tab].def ? R[S.tab].def() : {}; paint(true); return; }
      var x = e.target.closest('[data-rexp]'); if (x) exp(x.dataset.rexp);
    });
    function upd(e) {
      var k = e.target.dataset && e.target.dataset.rf; if (!k) return;
      S.f[S.tab] = S.f[S.tab] || {}; S.f[S.tab][k] = e.target.value;
      var res = nb.querySelector('.rpx-res'); if (res) res.innerHTML = results();
    }
    nb.addEventListener('input', upd); nb.addEventListener('change', upd);
  }

  /* ---------- التصدير ---------- */
  function data() { var r = R[S.tab], L = r.rows(S.d); return { r: r, head: r.cols.map(function (c) { return c[0]; }), rows: L.map(function (x) { return r.cols.map(function (c) { var v = c[1](x); return v == null ? '' : String(v); }); }), L: L }; }
  function fsum() {
    var p = [], f = S.f[S.tab] || {}, root = main();
    Object.keys(f).forEach(function (k) {
      if (!f[k] || k === 'q') return;
      var el = root && root.querySelector('[data-rf="' + k + '"]'), lb = el && el.closest('label') ? el.closest('label').firstChild.textContent : k;
      var v = el && el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : day(f[k]);
      p.push(lb + ': ' + v);
    });
    if (f.q) p.push('بحث: ' + f.q);
    return p.join(' · ');
  }
  function exp(kind) {
    var D = data(); if (!D.rows.length) return toast('لا توجد صفوف للتصدير');
    if (kind === 'copy') {
      var tsv = [D.head].concat(D.rows).map(function (r) { return r.map(function (c) { return c.replace(/\s+/g, ' '); }).join('\t'); }).join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(tsv) : Promise.reject()).then(function () { toast('تم نسخ ' + D.rows.length + ' صف · الصقه في Excel أو الواتساب'); }, function () { toast('تعذّر النسخ من المتصفح'); });
      return;
    }
    var title = D.r.h, now = day(S.d.at), fl = fsum();
    var tbl = '<table><thead><tr>' + D.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      D.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    if (kind === 'xls') {
      var html = '<html dir="rtl"><head><meta charset="utf-8"><style>td{mso-number-format:"\\@"}</style></head><body><h3>' + esc(CO) + ' · ' + esc(title) + '</h3><p>' + esc(now) + (fl ? ' · ' + esc(fl) : '') + '</p>' + tbl + '</body></html>';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' }));
      a.download = title + ' ' + now.replace(/\//g, '-') + '.xls';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('تم تنزيل ملف Excel');
      return;
    }
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    document.body.appendChild(f);
    var doc = f.contentDocument;
    doc.open();
    doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      '@page{size:A4 ' + (D.head.length > 6 ? 'landscape' : 'portrait') + ';margin:12mm}body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:#0B1F3A;margin:0}' +
      '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0E2747;padding-bottom:8px;margin-bottom:10px}.hd b{font-size:18px}.hd span{font-size:12px;color:#4A5A70}' +
      'h1{font-size:17px;margin:0 0 4px}.fl{font-size:12px;color:#4A5A70;margin:0 0 10px}table{width:100%;border-collapse:collapse;font-size:11.5px}' +
      'th{background:#0E2747;color:#fff;padding:6px;text-align:start;-webkit-print-color-adjust:exact;print-color-adjust:exact}td{padding:5px 6px;border-bottom:1px solid #D6DEE8}tr:nth-child(even) td{background:#F4F7FB;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'thead{display:table-header-group}tr{page-break-inside:avoid}.ft{margin-top:8px;font-size:12px}</style></head><body>' +
      '<div class="hd"><b>' + (window.XP_LOGO_PRINT ? window.XP_LOGO_PRINT(56) : '') + esc(CO) + '</b><span>تاريخ الطباعة ' + esc(now) + '</span></div><h1>' + esc(title) + '</h1>' + (fl ? '<p class="fl">' + esc(fl) + '</p>' : '') + tbl +
      '<p class="ft">' + (D.r.total ? D.r.total(D.L).replace(/<[^>]+>/g, '') + ' · ' : '') + 'عدد الصفوف ' + D.rows.length + '</p></body></html>');
    doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('تعذّرت الطباعة'); } setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  function tick() {
    if (route() !== 'Reports' || !staffIn()) return;
    if (!S.d || Date.now() - S.at > TTL) load();
    paint(false);
  }

  var st = document.createElement('style');
  st.textContent = '.rpx-msg p{margin:0;padding:18px;text-align:center}' +
    '.rpx-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:4px 0 16px}' +
    '.rpx-tab{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:start;font:inherit;background:#fff;color:#0B1F3A;border:1.5px solid #DCE3EC;border-radius:14px;padding:12px 14px;cursor:pointer}' +
    '.rpx-tab b{font-size:15px}.rpx-tab span{font-size:13px;color:#6B7A90}.rpx-tab strong{font-size:22px;color:#1D5FA8}' +
    '.rpx-tab:hover{border-color:#1D5FA8}.rpx-tab.on{background:#1D5FA8;border-color:#1D5FA8;color:#fff}.rpx-tab.on span{color:#D6E4F7}.rpx-tab.on strong{color:#fff}' +
    '.rpx-tab:focus-visible,.rpx-ex button:focus-visible,.rpx-flt :focus-visible{outline:2px solid #3D8BFF;outline-offset:2px}' +
    '.rpx-panel{background:#fff;color:#0B1F3A;border:1px solid #DCE3EC;border-radius:16px;padding:18px 20px}' +
    '.rpx-ph{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px}.rpx-ph h2{margin:0;font-size:20px;color:#0B1F3A}.rpx-ph p{margin:4px 0 0;color:#6B7A90;font-size:14px}' +
    '.rpx-ex{display:flex;gap:6px}.rpx-ex button{border:1px solid #C9D3E0;background:#fff;color:#0B1F3A;border-radius:10px;padding:8px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.rpx-ex button:hover{background:#F3F6FA}.rpx-ex button.pr{background:#0E2747;color:#fff;border-color:#0E2747}' +
    '.rpx-flt{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding:12px;border-radius:12px;background:#F6F8FB;margin-bottom:16px}' +
    '.rpx-flt label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700;color:#4A5A70}' +
    '.rpx-flt input,.rpx-flt select{height:38px;border:1px solid #C9D3E0;border-radius:9px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:#0B1F3A;min-width:140px;box-sizing:border-box}' +
    '.rpx-q{flex:1;min-width:200px}.rpx-q input{width:100%}.rpx-clr{height:38px;border:0;background:transparent;color:#1D5FA8;font:inherit;font-weight:700;cursor:pointer;padding:0 6px}' +
    '.rpx-dist{display:flex;flex-direction:column;gap:8px;margin-bottom:18px}.rpx-row{display:grid;grid-template-columns:130px 1fr 44px;align-items:center;gap:10px;font-size:14px}' +
    '.rpx-tr{height:14px;background:#EEF2F7;border-radius:99px;overflow:hidden}.rpx-tr i{display:block;height:100%;background:#1D5FA8;border-radius:99px}.rpx-row b{text-align:end}' +
    '.rpx-tw{overflow-x:auto}.rpx-t{width:100%;border-collapse:collapse;font-size:14px}.rpx-t th{background:#0E2747;color:#fff;text-align:start;padding:10px;font-weight:700;white-space:nowrap}' +
    '.rpx-t td{padding:10px;border-bottom:1px solid #EEF2F7;color:#0B1F3A}.rpx-t td[dir=ltr]{text-align:end}.rpx-t tbody tr:hover td{background:#F6F8FB}' +
    '.rpx-st{display:inline-block;padding:2px 10px;border-radius:99px;background:#E6F0FF;color:#1D4F9A;font-weight:700;font-size:12px;white-space:nowrap}' +
    '.rpx-empty{margin:0;padding:26px;text-align:center;color:#4A5A70;background:#F6F8FB;border-radius:12px}.rpx-foot{margin:10px 0 0;color:#6B7A90;font-size:13px}.rpx-foot b{color:#0B1F3A}' +
    '.rpx-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10000;background:#0E2747;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700}' +
    '@media(max-width:760px){.rpx-t thead{display:none}.rpx-t tr{display:block;border-bottom:1px solid #DCE3EC;padding:6px 0}.rpx-t td{display:flex;justify-content:space-between;gap:10px;border:0;padding:5px 4px}.rpx-t td::before{content:attr(data-l);font-weight:700;color:#6B7A90}.rpx-row{grid-template-columns:100px 1fr 36px}}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
