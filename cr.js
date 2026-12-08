/* cr.js · «سجل العملاء» في لوحة الإدارة (#/Customers) يعرض حسابات العملاء الحقيقية.
   يقرأ من الدالة staff_cust_list (للموظفين فقط) بجلسة الموظف.
   z28 كان يُفرغ هذه الصفحة لأنها كانت تعرض أسماء تجريبية؛ نضع علامته .z28e مخفية حتى لا يُفرغها مرة ثانية.
   البحث والتصفية والتصدير (نسخ · Excel · طباعة) تعمل بنفس أدوات جداول البرنامج (data-search · data-chip · data-exp). */
(function () {
  'use strict';
  if (window.XP_CR) return; window.XP_CR = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var TID = 'xtcr', TTL = 60000;
  var S = { rows: null, at: 0, busy: false, err: '' };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function main() { return document.querySelector('#app main, #app .xmn'); }

  function load() {
    if (S.busy || !window.supabase || !window.supabase.createClient) return;
    S.busy = true; S.err = '';
    var cl = window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-cr' }, global: { headers: { Authorization: 'Bearer ' + token() } } });
    cl.rpc('staff_cust_list').then(function (r) {
      S.busy = false;
      if (r.error) { S.err = /JWT|jwt|expired|للموظفين/.test(r.error.message || '') ? 'انتهت جلسة الدخول · سجّل دخولك من جديد ثم افتح الصفحة' : 'تعذّر جلب العملاء · حدّث الصفحة وحاول مرة ثانية'; }
      else { S.rows = r.data || []; S.at = Date.now(); }
      paint(true);
    }, function () { S.busy = false; S.err = 'تعذّر الاتصال · تأكد من الإنترنت ثم حدّث الصفحة'; paint(true); });
  }

  function tag(c) { return '|' + (c.orders > 0 ? 'o' : 'n') + '|' + (c.legacy ? 'l' : 's') + '|' + (c.wa ? 'w' : '') + '|'; }
  function chip(v, l, n, on) { return '<button type="button" class="xfc' + (on ? ' on' : '') + '" data-chip="' + TID + '" data-v="' + v + '">' + l + ' <b>' + n + '</b></button>'; }
  function kpi(l, v, s, tone) { return '<div class="xkc' + (tone ? ' k-' + tone : '') + '"><span>' + l + '</span><strong class="v">' + v + '</strong><small>' + s + '</small></div>'; }

  function body() {
    if (S.err) return '<section class="xcd crx-msg"><p>' + esc(S.err) + '</p></section>';
    if (!S.rows) return '<section class="xcd crx-msg"><p>جارٍ جلب العملاء…</p></section>';
    var R = S.rows, n = R.length;
    var withO = R.filter(function (c) { return c.orders > 0; }).length;
    var legacy = R.filter(function (c) { return c.legacy; }).length;
    var wa = R.filter(function (c) { return c.wa; }).length;
    var k = '<section class="xk">' +
      kpi('إجمالي العملاء', n, 'كل الحسابات المسجلة') +
      kpi('لهم طلبات استقدام', withO, 'طلب واحد أو أكثر', 'g') +
      kpi('سجّلوا من الموقع', n - legacy, 'حسابات جديدة') +
      kpi('موافقون على عروض واتساب', wa, 'يمكن مراسلتهم بالعروض') + '</section>';
    var chips = '<div class="xf" role="group" aria-label="تصفية">' + chip('', 'الكل', n, true) + chip('|o|', 'لهم طلبات', withO) + chip('|n|', 'بدون طلبات', n - withO) +
      chip('|l|', 'من الطلبات القديمة', legacy) + chip('|s|', 'سجّلوا من الموقع', n - legacy) + chip('|w|', 'موافقون على الواتساب', wa) + '</div>';
    var tools = '<div class="xtb"><label class="xse"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
      '<input type="search" placeholder="ابحث بالاسم أو الجوال أو الهوية…" data-search="' + TID + '" aria-label="بحث في العملاء"></label><span class="xcount" id="' + TID + 'c">عرض ' + n + ' من ' + n + '</span>' +
      '<div class="xex" role="group" aria-label="تصدير"><button type="button" data-exp="copy" data-t="' + TID + '" title="نسخ الجدول">نسخ</button><button type="button" data-exp="xls" data-t="' + TID + '" title="تنزيل ملف Excel">Excel</button><button type="button" data-exp="print" data-t="' + TID + '" title="طباعة">طباعة</button></div></div>';
    var cols = ['#', 'الاسم', 'الجوال', 'رقم الهوية / الإقامة', 'تاريخ الميلاد', 'تاريخ التسجيل', 'المصدر', 'الطلبات', 'آخر مرحلة', 'عروض واتساب'];
    var th = '<thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead>';
    var tb = '<tbody>' + R.map(function (c, i) {
      var td = [i + 1, esc(c.name || '—'), '<span dir="ltr">' + esc(c.ph || '') + '</span>', '<span dir="ltr">' + esc(c.nid || '—') + '</span>', '<span dir="ltr">' + esc(c.dob || '—') + '</span>',
        '<span dir="ltr">' + esc(c.at || '—') + '</span>', c.legacy ? '<span class="crx-tag old">طلبات قديمة</span>' : '<span class="crx-tag new">الموقع</span>',
        c.orders > 0 ? '<b>' + c.orders + '</b>' + (c.last_ref ? ' <small class="crx-ref" dir="ltr">' + esc(c.last_ref) + '</small>' : '') : '<span class="crx-mut">—</span>',
        c.last_stage ? esc(c.last_stage) : '<span class="crx-mut">—</span>', c.wa ? 'نعم' : 'لا'];
      var lb = cols;
      return '<tr data-tag="' + tag(c) + '"' + (c.locked ? ' class="crx-lock" title="الحساب مقفل مؤقتًا بسبب محاولات دخول خاطئة"' : '') + '>' + td.map(function (v, j) { return '<td data-l="' + lb[j] + '">' + v + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>';
    return k + chips + tools + '<div class="xtw"><table class="xt" id="' + TID + '" data-title="سجل العملاء">' + th + tb + '</table><p class="xempty" hidden>لا توجد نتائج مطابقة</p></div>';
  }

  function paint(force) {
    if (route() !== 'Customers' || !staffIn()) return;
    var m = main(); if (!m) return;
    var box = m.querySelector('.crx');
    if (box && !force) return;
    var q = '', on = '';
    if (box) { var qi = box.querySelector('[data-search]'); q = qi ? qi.value : ''; var ch = box.querySelector('.xfc.on'); on = ch ? ch.dataset.v : ''; }
    var html = '<div class="crx"><i class="z28e" style="display:none" aria-hidden="true"></i>' +
      '<header class="xh"><div><h1>سجل العملاء</h1><p>كل حسابات العملاء المسجلة في البرنامج · الجديدة تظهر هنا تلقائيًا</p></div><div class="xha"><button type="button" class="xbt ghost" id="crxre">تحديث</button></div></header>' +
      body() + '</div>';
    m.innerHTML = html;
    var nb = m.querySelector('.crx');
    var re = nb.querySelector('#crxre'); if (re) re.onclick = function () { S.at = 0; load(); };
    /* تصفية وبحث خاصة بهذه الصفحة حتى تعمل أيًّا كانت الواجهة الحاضنة */
    nb.addEventListener('click', function (e) {
      var c = e.target.closest('.xfc[data-chip="' + TID + '"]'); if (!c) return;
      nb.querySelectorAll('.xfc[data-chip="' + TID + '"]').forEach(function (b) { b.classList.toggle('on', b === c); });
      filt(nb);
    });
    nb.addEventListener('input', function (e) { if (e.target.dataset.search === TID) filt(nb); });
    if (on || q) {
      nb.querySelectorAll('.xfc').forEach(function (b) { b.classList.toggle('on', b.dataset.v === on); });
      var qi2 = nb.querySelector('[data-search]'); if (qi2) qi2.value = q;
      filt(nb);
    }
  }

  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }); }
  function filt(nb) {
    var t = nb.querySelector('#' + TID); if (!t) return;
    var qi = nb.querySelector('[data-search="' + TID + '"]'), q = digits(qi ? qi.value.trim() : '');
    var ch = nb.querySelector('.xfc.on[data-chip="' + TID + '"]'), tg = ch ? ch.dataset.v : '';
    var rows = t.querySelectorAll('tbody tr'), shown = 0;
    rows.forEach(function (tr) { var ok = (!q || tr.textContent.indexOf(q) >= 0) && (!tg || (tr.dataset.tag || '').indexOf(tg) >= 0); tr.style.display = ok ? '' : 'none'; if (ok) shown++; });
    var c = nb.querySelector('#' + TID + 'c'); if (c) c.textContent = 'عرض ' + shown + ' من ' + rows.length;
    var em = t.parentNode.querySelector('.xempty'); if (em) em.hidden = shown > 0;
  }

  function tick() {
    if (route() !== 'Customers' || !staffIn()) return;
    if (!S.rows || Date.now() - S.at > TTL) load();
    paint(false);
  }

  var st = document.createElement('style');
  st.textContent = '.crx-msg p{margin:0;padding:18px;text-align:center}.crx-tag{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.crx-tag.old{background:#FFF4DC;color:#8A5A00}.crx-tag.new{background:#E6F0FF;color:#1D4F9A}.crx-ref{color:#6B7A90}.crx-mut{color:#9AA6B6}.crx-lock td{background:#FFF1F1}';
  document.head.appendChild(st);

  var t = 0;
  function sched() { if (t) return; t = setTimeout(function () { t = 0; tick(); }, 60); }
  window.addEventListener('hashchange', sched);
  function boot() { var app = document.getElementById('app'); if (!app) return setTimeout(boot, 100); new MutationObserver(sched).observe(app, { childList: true, subtree: true }); sched(); }
  boot();
})();
