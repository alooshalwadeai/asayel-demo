/* z33 · «طلبي» للعميل: مرحبًا + مرحلة كل عاملة من طلبات الاستقدام المسجلة على جواله (ومنها ما قبل البرنامج) */
(function () {
  'use strict';
  if (window.XP_Z33) return; window.XP_Z33 = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var ST = ['حجز', 'تم السداد', 'العقد في مساند', 'الفحص الطبي', 'التفييز', 'تصريح السفر', 'التذكرة', 'وصلت المطار', 'وصلت المكتب', 'تم التسليم'];
  var RM = { delivery: 'عن طريق شركة التسليم في مدينتك', office: 'من مكتبنا في نجران', sat: 'عن طريق النقل SAT' };
  var S = { tok: null, at: 0, data: null, busy: 0 };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function tok() { try { var o = JSON.parse(localStorage.getItem('asayel-ctok') || 'null'); return o && o.t ? o.t : null; } catch (e) { return null; } }
  function day(d) {
    if (!d) return '';
    var x = new Date(String(d).slice(0, 10) + 'T12:00:00');
    return isNaN(x) ? d : x.toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  /* تاريخ بداية عمل العاملة (= يوم وصولها) يظهر من المرحلة 7 ولمدة سنتين (مدة العقد) */
  function dmy(d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function startDate(o) {
    var d = +o.stage >= 7 ? (o.arrival_date || '') : ''; if (!d) return '';
    var end = new Date(String(d).slice(0, 10) + 'T00:00:00'); end.setFullYear(end.getFullYear() + 2);
    return Date.now() < end.getTime() ? d : '';
  }
  function first(n) {
    if (window.XP_GREET) return window.XP_GREET(n);
    var w = String(n || '').trim().split(/\s+/).filter(Boolean);
    if (w.length < 2) return w[0] || '';
    return w[0] + (w.length > 2 && /^(ال|آل|أل)$/.test(w[w.length - 2]) ? ' ' + w[w.length - 2] : '') + ' ' + w[w.length - 1];
  }

  function detail(o) {
    var s = +o.stage;
    if (s === 6 && o.flight_date) return '✈ حجز الطيران: <b>' + esc(day(o.flight_date)) + '</b>' + (o.flight_city ? ' · مطار <b>' + esc(o.flight_city) + '</b>' : '');
    if (s === 7) return '🧳 العاملة في طريقها إليك · سنتواصل معك لموعد الاستلام';
    if (s === 8) return '🏢 وصلت العاملة' + (o.receipt_method ? ' · الاستلام <b>' + esc(RM[o.receipt_method] || o.receipt_method) + '</b>' : '') + ' · سنتواصل معك لموعد الاستلام';
    if (s === 9) return '✅ تم تسليم العاملة' + (o.stage_at ? ' بتاريخ <b>' + esc(day(o.stage_at)) + '</b>' : '');
    if (s === 5) return '📄 جاري إصدار تصريح السفر · بعده حجز الطيران';
    if (s === 4) return '🛂 تم التفييز' + (o.stamp_date ? ' بتاريخ <b>' + esc(day(o.stamp_date)) + '</b>' : '') + ' · الخطوة التالية تصريح السفر';
    if (s === 3) return '🩺 العاملة في مرحلة الفحص الطبي · الخطوة التالية التفييز';
    if (s === 2) return '📝 العقد في مساند' + (o.musaned_no ? ' · رقم العقد <b dir="ltr">' + esc(o.musaned_no) + '</b>' : '');
    if (s === 1) return '💳 تم السداد · الخطوة التالية العقد في مساند';
    return '⏳ الطلب محجوز وبانتظار السداد';
  }

  function card(o) {
    var s = Math.max(0, Math.min(9, +o.stage || 0));
    var steps = ST.map(function (n, i) { return '<li class="' + (i < s ? 'd' : i === s ? 'n' : '') + '">' + (i < s ? '✓ ' : '') + esc(n) + '</li>'; }).join('');
    return '<article class="z33c"><p class="z33k">مرحلة عاملتك <b>' + esc(o.worker) + '</b> <small>' + esc(o.nat || '') + ' · طلب #' + esc(o.ref) + '</small></p>' +
      '<h3 class="z33s">' + esc(o.stage_name || ST[s]) + '</h3>' +
      '<p class="z33d">' + detail(o) + '</p>' +
      (startDate(o) ? '<p class="z33w">📅 تاريخ بداية عمل العاملة <b>' + esc(o.worker) + '</b> <span dir="ltr">' + dmy(startDate(o)) + '</span></p>' : '') +
      '<ol class="z33p">' + steps + '</ol>' +
      ((o.visa || o.musaned_no || o.ins_name) ? '<p class="z33m">' + (o.visa ? 'التأشيرة <b dir="ltr">' + esc(o.visa) + '</b>' : '') + (o.musaned_no ? ' · عقد مساند <b dir="ltr">' + esc(o.musaned_no) + '</b>' : '') + (o.ins_name ? ' · شركة التأمين <b>' + esc(o.ins_name) + '</b>' : '') + '</p>' : '') +
      '</article>';
  }

  function load() {
    var t = tok(); if (!t || S.busy) return;
    if (S.tok === t && Date.now() - S.at < 30000) return;
    S.busy = 1; S.tok = t;
    fetch(SB + '/rest/v1/rpc/cust_my_orders', { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: t }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { S.busy = 0; S.at = Date.now(); S.data = d && !d.error && d.orders ? d : null; paint(true); })
      .catch(function () { S.busy = 0; S.at = Date.now(); });
  }

  function host() { return document.querySelector('#app main') || document.querySelector('#app'); }

  function paint(force) {
    var r = route(); if (r !== 'RecMy' && r !== 'CustHome') return;
    var m = host(); if (!m) return;
    var old = m.querySelector('.z33my');
    if (!S.data || !S.data.orders.length) { if (old) old.remove(); return; }
    if (old && !force && old.dataset.r === r) return;
    if (old) old.remove();
    var d = S.data, el = document.createElement('section');
    el.className = 'z33my'; el.dataset.r = r;
    if (r === 'RecMy') {
      el.innerHTML = '<h2 class="z33h">مرحبًا ' + esc(first(d.name)) + ' 👋</h2>' + d.orders.map(card).join('');
      m.querySelectorAll('.rcd.rnarrow').forEach(function (x) { if (/لا يوجد حجز/.test(x.textContent)) x.style.display = 'none'; });
    } else {
      el.innerHTML = d.orders.map(function (o) {
        return '<a class="z33b" href="#/RecMy"><span>مرحلة عاملتك <b>' + esc(o.worker) + '</b></span><strong>' + esc(o.stage_name || ST[+o.stage]) + '</strong>' + (startDate(o) ? '<span class="z33bw">📅 بداية عملها <b dir="ltr">' + dmy(startDate(o)) + '</b></span>' : '') + '<em>التفاصيل ←</em></a>';
      }).join('');
    }
    var tb = m.querySelector('.rtop, header, nav');
    var anchor = tb && tb.parentNode === m ? tb.nextSibling : m.firstChild;
    m.insertBefore(el, anchor);
  }

  var css = document.createElement('style');
  css.textContent =
    '.z33my{max-width:1010px;margin:18px auto;display:flex;flex-direction:column;gap:16px}' +
    '.z33h{font-size:34px;font-weight:800;margin:4px 0 2px;color:#fff}' +
    '.z33c{background:linear-gradient(160deg,#16305c,#0f2142);border:1.5px solid #2f6fd6;border-radius:18px;padding:22px 24px;color:#e8eefb}' +
    '.z33k{font-size:22px;margin:0 0 6px}.z33k b{color:#ffd36a;font-size:24px}.z33k small{font-size:14px;color:#9fb3d9;margin-inline-start:6px}' +
    '.z33s{font-size:40px;font-weight:800;margin:4px 0 8px;color:#5fd38a}' +
    '.z33d{font-size:20px;margin:0 0 14px;line-height:1.7}.z33d b{color:#fff}' +
    '.z33p{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0}' +
    '.z33p li{font-size:13px;padding:5px 10px;border-radius:999px;background:#ffffff12;color:#9fb3d9}' +
    '.z33p li.d{background:#1f7a4a33;color:#8ee0b0}.z33p li.n{background:#5fd38a;color:#06210f;font-weight:800}' +
    '.z33w{font-size:22px;margin:0 0 14px;padding:12px 16px;border-radius:12px;background:#ffd36a1f;border:1px solid #ffd36a66;color:#fff}.z33w b{color:#ffd36a}.z33w span{font-weight:800;color:#fff;margin-inline-start:6px}' +
    '.z33bw{font-size:15px;color:#e8eefb}.z33bw b{color:#ffd36a}' +
    '.z33m{margin:12px 0 0;font-size:14px;color:#9fb3d9}.z33m b{color:#e8eefb}' +
    '.z33b{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;background:linear-gradient(160deg,#16305c,#0f2142);border:1.5px solid #2f6fd6;border-radius:16px;padding:16px 20px;color:#e8eefb;text-decoration:none;font-size:18px}' +
    '.z33b b{color:#ffd36a}.z33b strong{font-size:26px;color:#5fd38a}.z33b em{font-style:normal;color:#7fb2ff;margin-inline-start:auto}' +
    '@media(max-width:640px){.z33h{font-size:28px}.z33s{font-size:32px}.z33k{font-size:18px}.z33k b{font-size:20px}.z33d{font-size:17px}.z33c{padding:18px}}';
  (document.head || document.documentElement).appendChild(css);

  function tick() { var r = route(); if (r === 'RecMy' || r === 'CustHome') { load(); paint(false); } }
  new MutationObserver(function () { tick(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { S.at = 0; tick(); });
  tick();
})();
