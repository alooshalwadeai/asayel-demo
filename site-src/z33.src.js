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
    if (s === 9) return '✅ تم تسليم العاملة';
    if (s === 5) return '📄 جاري إصدار تصريح السفر · بعده حجز الطيران';
    if (s === 4) return '🛂 تم التفييز' + (o.stamp_date ? ' بتاريخ <b>' + esc(day(o.stamp_date)) + '</b>' : '') + ' · الخطوة التالية تصريح السفر';
    if (s === 3) return '🩺 العاملة في مرحلة الفحص الطبي · الخطوة التالية التفييز';
    if (s === 2) return '📝 العقد في مساند' + (o.musaned_no ? ' · رقم العقد <b dir="ltr">' + esc(o.musaned_no) + '</b>' : '');
    if (s === 1) return '💳 تم السداد · الخطوة التالية العقد في مساند';
    return '⏳ الطلب محجوز وبانتظار السداد';
  }

  /* عميل له أكثر من عاملة (ولو على أكثر من جوال مربوط بحسابه): رقم لكل عاملة + بطاقات مختصرة أعلى الصفحة */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (c) { return AR[c]; }); }
  function multiPh(d) { var p = {}; d.orders.forEach(function (o) { if (o.phone) p[o.phone] = 1; }); return Object.keys(p).length > 1; }
  function summary(d) {
    return '<div class="z33sum">' + d.orders.map(function (o, i) {
      var s = Math.max(0, Math.min(9, +o.stage || 0));
      return '<a class="z33ch" href="#/RecMy" data-z33go="z33w' + i + '"><span>العاملة ' + ar(i + 1) + ' · طلب #' + esc(o.ref) + '</span><b>' + esc(o.worker) + '</b>' +
        '<strong>' + esc(o.stage_name || ST[s]) + '</strong><span class="z33bar" role="img" aria-label="المرحلة ' + ar(s + 1) + ' من ١٠"><i style="width:' + ((s + 1) * 10) + '%"></i></span>' +
        '<small>المرحلة ' + ar(s + 1) + ' من ١٠</small></a>';
    }).join('') + '</div>';
  }

  function card(o, i, all) {
    var s = Math.max(0, Math.min(9, +o.stage || 0)), many = all && all.orders.length > 1;
    var steps = ST.map(function (n, i) { return '<li class="' + (i < s ? 'd' : i === s ? 'n' : '') + '">' + (i < s ? '✓ ' : '') + esc(n) + '</li>'; }).join('');
    var showPh = all && o.phone && multiPh(all);
    return '<article class="z33c"' + (many ? ' id="z33w' + i + '"' : '') + '><p class="z33k">' + (many ? '<span class="z33n">العاملة ' + ar(i + 1) + '</span>' : '') + 'مرحلة عاملتك <b>' + esc(o.worker) + '</b> <small>' + esc(o.nat || '') + ' · طلب #' + esc(o.ref) + '</small></p>' +
      '<h3 class="z33s">' + esc(o.stage_name || ST[s]) + '</h3>' +
      '<p class="z33d">' + detail(o) + '</p>' +
      (startDate(o) ? '<p class="z33w">📅 تاريخ بداية عمل العاملة <b>' + esc(o.worker) + '</b> <span dir="ltr">' + dmy(startDate(o)) + '</span></p>' : '') +
      '<ol class="z33p">' + steps + '</ol>' +
      ((o.visa || o.musaned_no || o.ins_name || showPh) ? '<p class="z33m">' + [o.visa ? 'التأشيرة <b dir="ltr">' + esc(o.visa) + '</b>' : '', o.musaned_no ? 'عقد مساند <b dir="ltr">' + esc(o.musaned_no) + '</b>' : '', o.ins_name ? 'شركة التأمين <b>' + esc(o.ins_name) + '</b>' : '', showPh ? 'مسجّل على الجوال <b dir="ltr">' + esc(o.phone) + '</b>' : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      '</article>';
  }

  /* «السير الذاتية»: العميل الذي اختار عاملة (طلب جارٍ قبل التسليم) يرى سيرتها فقط */
  function norm(t) { return String(t || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function cvFor(o) {
    var C = (window.XP_U && window.XP_U.CANDS) || [], pp = norm(o.pp), nm = norm(o.worker), i;
    for (i = 0; i < C.length; i++) if (pp && norm(C[i].pp) === pp) return C[i];
    for (i = 0; i < C.length; i++) if (norm(C[i].n) === nm && (!o.nat || C[i].co === o.nat)) return C[i];
    return null;
  }
  function cvCard(o) {
    var c = cvFor(o) || {}, ph = c.ph || '';
    if (ph && !/^(https?:|data:)/.test(ph)) ph = SB + '/storage/v1/object/public/cvs/' + String(ph).replace(/^\/+/, '');
    var rows = [['الجنسية', c.co || o.nat], ['العمر', c.age ? c.age + ' سنة' : ''], ['الخبرة', c.ex != null && c.ex !== '' ? (+c.ex ? c.ex + ' سنوات' : 'جديدة') : ''],
      ['الديانة', c.rel || o.religion], ['اللغات', c.lg && c.lg !== '—' ? c.lg : ''], ['المهارات', c.sk]].filter(function (x) { return x[1]; });
    return '<article class="z33cv">' + (ph ? '<div class="z33ph" role="img" aria-label="صورة ' + esc(o.worker) + '" style="background-image:url(' + esc(ph) + ')"></div>' : '<div class="z33ph z33ini" aria-hidden="true">' + esc(String(o.worker || '?').charAt(0)) + '</div>') +
      '<div class="z33cvb"><p class="z33k">عاملتك <b>' + esc(o.worker) + '</b> <small>طلب #' + esc(o.ref) + '</small></p>' +
      '<dl>' + rows.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="z33m">المرحلة الحالية: <b>' + esc(o.stage_name || ST[+o.stage]) + '</b> · <a href="#/RecMy">تفاصيل طلبي ←</a></p></div></article>';
  }
  /* «➕ طلب جديد»: عميل مسجّل يبدأ استقدامًا جديدًا من رقم التأشيرة (بياناته موجودة) */
  function newVisa() { try { return sessionStorage.getItem('z33new') || ''; } catch (e) { return ''; } }
  function setNew(v) { try { v ? sessionStorage.setItem('z33new', v) : sessionStorage.removeItem('z33new'); } catch (e) { } }
  function navNew() {
    if (!tok()) return;
    document.querySelectorAll('header.rtop .rnav').forEach(function (n) {
      if (n.querySelector('.z33nw')) return;
      var a = document.createElement('a'); a.href = '#/RecCVs'; a.className = 'z33nw'; a.textContent = '➕ طلب جديد';
      var my = n.querySelector('a[href="#/RecMy"]'); n.insertBefore(a, my ? my.nextSibling : null);
    });
  }
  function newDialog() {
    var d = document.getElementById('z33dlg'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'z33dlg';
    d.innerHTML = '<form class="z33box" autocomplete="off"><b>➕ طلب استقدام جديد</b>' +
      '<p>بياناتك محفوظة عندنا (الاسم والهوية وتاريخ الميلاد والجوال)، فتبدأ مباشرة برقم التأشيرة الجديدة ثم تختار العاملة، وتمشي المراحل مثل أي طلب.</p>' +
      '<label>رقم التأشيرة الجديدة<input id="z33v" inputmode="numeric" dir="ltr" maxlength="14" placeholder="19xxxxxxxx" value="' + esc(newVisa()) + '"></label>' +
      '<em role="alert" id="z33ve"></em><div class="z33row"><button type="submit" class="xbt">متابعة لاختيار العاملة ←</button><button type="button" class="xbt ghost" data-z33close="1">إلغاء</button></div></form>';
    document.body.appendChild(d);
    setTimeout(function () { var i = document.getElementById('z33v'); i && i.focus(); }, 30);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    var go = t.closest && t.closest('[data-z33go]');
    if (go) { e.preventDefault(); var w = document.getElementById(go.dataset.z33go); if (w) { w.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); w.setAttribute('tabindex', '-1'); w.focus({ preventScroll: true }); } return; }
    if (t.closest && t.closest('.z33nw')) { e.preventDefault(); e.stopImmediatePropagation(); return newDialog(); }
    if (t.closest && t.closest('[data-z33endnew]')) { e.preventDefault(); setNew(''); S.at = 0; paint(true); return; }
    if (t.closest && (t.closest('[data-z33close]') || t.id === 'z33dlg')) { var d = document.getElementById('z33dlg'); d && d.remove(); }
  }, true);
  document.addEventListener('submit', function (e) {
    if (!e.target.closest || !e.target.closest('#z33dlg')) return;
    e.preventDefault();
    var v = String((document.getElementById('z33v') || {}).value || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/\D/g, ''), er = document.getElementById('z33ve');
    if (!/^19\d{8}$/.test(v)) { er.textContent = 'رقم التأشيرة يبدأ بـ 19 ومكوّن من 10 أرقام'; return; }
    if (S.data && S.data.orders.some(function (o) { return String(o.visa || '') === v; })) { er.textContent = 'هذه التأشيرة مسجّل عليها طلب سابق باسمك · اكتب رقم التأشيرة الجديدة'; return; }
    setNew(v); var d = document.getElementById('z33dlg'); d && d.remove();
    if (route() === 'RecCVs') paint(true); else location.hash = '#/RecCVs';
  }, true);
  function prefillVisa() {
    var v = newVisa(); if (!v) return;
    document.querySelectorAll('input[name="number"]').forEach(function (i) { if (!i.value && /visa|تأشير/i.test((i.closest('form') || {}).outerHTML || '')) { i.value = v; } });
  }

  function active() { return S.data ? S.data.orders.filter(function (o) { return +o.stage < 9; }) : []; }
  function paintCV() {
    var m = host(); if (!m) return;
    var A = active(), old = m.querySelector('.z33cvs'), nv = newVisa();
    if (nv && S.data && S.data.orders.some(function (o) { return String(o.visa || '') === nv; })) { setNew(''); nv = ''; }
    if (nv) {
      m.classList.remove('z33only'); if (old) old.remove();
      if (!m.querySelector('.z33nb')) {
        var nb = document.createElement('div'); nb.className = 'z33nb';
        nb.innerHTML = '➕ <b>طلب استقدام جديد</b> برقم التأشيرة <b dir="ltr">' + esc(nv) + '</b> · اختر العاملة واحجزها، وتبدأ مراحل طلبك الجديد. <a href="#/RecCVs" data-z33endnew="1">إلغاء الطلب الجديد</a>';
        var hb = m.querySelector('header.rtop'); m.insertBefore(nb, hb ? hb.nextSibling : m.firstChild);
      }
      return;
    }
    var onb = m.querySelector('.z33nb'); if (onb) onb.remove();
    if (!A.length) { if (old) old.remove(); m.classList.remove('z33only'); return; }
    m.classList.add('z33only');
    var key = A.map(function (o) { return o.ref + ':' + o.stage; }).join(',') + '|' + (((window.XP_U || {}).CANDS || []).length);
    if (old && old.dataset.k === key) return;
    if (old) old.remove();
    var el = document.createElement('section'); el.className = 'z33cvs'; el.dataset.k = key;
    el.innerHTML = '<h1 class="z33h">السيرة الذاتية لعاملتك</h1><p class="z33sub">هذه السيرة الذاتية للعاملة التي اخترتها' + (A.length > 1 ? 'ا' : '') + '</p>' + A.map(cvCard).join('');
    var tb = m.querySelector('header.rtop'); m.insertBefore(el, tb ? tb.nextSibling : m.firstChild);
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
    var r = route(); if (r === 'RecCVs') return paintCV();
    document.querySelectorAll('.z33only').forEach(function (x) { x.classList.remove('z33only'); });
    if (r !== 'RecMy' && r !== 'CustHome') return;
    var m = host(); if (!m) return;
    var old = m.querySelector('.z33my');
    if (!S.data || !S.data.orders.length) { if (old) old.remove(); return; }
    if (old && !force && old.dataset.r === r) return;
    if (old) old.remove();
    var d = S.data, el = document.createElement('section');
    el.className = 'z33my'; el.dataset.r = r;
    if (r === 'RecMy') {
      var n = d.orders.length;
      el.innerHTML = '<h2 class="z33h">مرحبًا ' + esc(first(d.name)) + ' 👋</h2>' +
        (n > 1 ? '<p class="z33sub">لديك <b>' + (n === 2 ? 'عاملتان' : ar(n) + ' عاملات') + '</b> · اضغط على أي عاملة لتنزل إلى تفاصيلها</p>' + summary(d) : '') +
        d.orders.map(function (o, i) { return card(o, i, d); }).join('');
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
    '.z33only>:not(header):not(.z33cvs){display:none!important}' +
    '.z33cvs{max-width:1010px;margin:18px auto;display:flex;flex-direction:column;gap:16px}.z33sub{margin:-6px 0 4px;color:#9fb3d9;font-size:16px}' +
    '.z33cv{display:flex;gap:22px;align-items:flex-start;background:linear-gradient(160deg,#16305c,#0f2142);border:1.5px solid #2f6fd6;border-radius:18px;padding:22px 24px;color:#e8eefb}' +
    '.z33ph{flex:0 0 150px;height:190px;border-radius:14px;background:#ffffff14 center/cover no-repeat}.z33ini{display:flex;align-items:center;justify-content:center;font-size:60px;font-weight:800;color:#ffd36a}' +
    '.z33cvb{flex:1;min-width:0}.z33cv dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 16px;margin:10px 0 0}.z33cv dt{font-size:13px;color:#9fb3d9}.z33cv dd{margin:2px 0 0;font-size:17px;font-weight:700}' +
    '.z33cv .z33m a{color:#7fb2ff}' +
    '@media(max-width:640px){.z33cv{flex-direction:column;align-items:stretch}.z33ph{flex-basis:auto;height:240px}}' +
    '.z33nw{font-weight:700;color:#5fd38a!important}' +
    '.z33nb{max-width:1010px;margin:16px auto 0;padding:14px 18px;border-radius:14px;background:#5fd38a1f;border:1.5px solid #5fd38a88;color:#e8eefb;font-size:16px}.z33nb b{color:#fff}.z33nb a{color:#9cc3ff;margin-inline-start:8px}' +
    '#z33dlg{position:fixed;inset:0;background:#0009;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#z33dlg .z33box{background:#fff;color:#1f2a24;border-radius:16px;padding:22px;width:100%;max-width:420px;display:flex;flex-direction:column;gap:10px;font-family:inherit}' +
    '#z33dlg b{font-size:19px}#z33dlg p{margin:0;color:#4b5a52;font-size:14px;line-height:1.7}#z33dlg label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:14px}' +
    '#z33dlg input{height:46px;border:1.5px solid #d4d9d6;border-radius:10px;padding:0 12px;font-size:18px;letter-spacing:1px}' +
    '#z33dlg em{font-style:normal;color:#b42318;font-size:13px;min-height:16px}#z33dlg .z33row{display:flex;gap:8px}#z33dlg .z33row .xbt{flex:1}' +
    '.z33m{margin:12px 0 0;font-size:14px;color:#9fb3d9}.z33m b{color:#e8eefb}' +
    '.z33b{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;background:linear-gradient(160deg,#16305c,#0f2142);border:1.5px solid #2f6fd6;border-radius:16px;padding:16px 20px;color:#e8eefb;text-decoration:none;font-size:18px}' +
    '.z33b b{color:#ffd36a}.z33b strong{font-size:26px;color:#5fd38a}.z33b em{font-style:normal;color:#7fb2ff;margin-inline-start:auto}' +
    '.z33my .z33sub b{color:#fff}.z33sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}' +
    '.z33ch{display:flex;flex-direction:column;gap:6px;padding:14px 18px;border-radius:14px;background:linear-gradient(160deg,#16305c,#0f2142);border:1.5px solid #2f6fd6;color:#e8eefb;text-decoration:none}' +
    '.z33ch:hover,.z33ch:focus-visible{border-color:#5fd38a;box-shadow:0 0 0 2px #5fd38a55;outline:none}' +
    '.z33ch span{font-size:14px;color:#9fb3d9}.z33ch b{font-size:19px;color:#ffd36a}.z33ch strong{font-size:20px;color:#5fd38a}.z33ch small{font-size:13px;color:#9fb3d9}' +
    '.z33bar{display:block;height:8px;border-radius:99px;background:#ffffff14;overflow:hidden}.z33bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(270deg,#2f6fd6,#5fd38a)}' +
    '.z33n{display:inline-block;font-size:13px;padding:3px 10px;border-radius:99px;background:#ffd36a26;color:#ffd36a;margin-inline-end:8px;vertical-align:middle}' +
    '.z33c{scroll-margin-top:90px}' +
    '@media(max-width:640px){.z33h{font-size:28px}.z33s{font-size:32px}.z33k{font-size:18px}.z33k b{font-size:20px}.z33d{font-size:17px}.z33c{padding:18px}}';
  (document.head || document.documentElement).appendChild(css);

  function tick() { navNew(); prefillVisa(); var r = route(); if (r === 'RecMy' || r === 'CustHome' || r === 'RecCVs') { load(); paint(false); } else document.querySelectorAll('.z33only').forEach(function (x) { x.classList.remove('z33only'); }); }
  new MutationObserver(function () { tick(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { S.at = 0; tick(); });
  tick();
})();
