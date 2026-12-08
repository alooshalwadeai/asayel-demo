/* z34 · صفحة دخول موحّدة للموظفين (المدير · الموظفون · مطوّر النظام) + تغيير كلمة المرور + XP_CAN + رابط «الرئيسية» في بوابة العملاء */
(function () {
  'use strict';
  if (window.XP_Z34) return; window.XP_Z34 = 1;
  var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', K = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
  var S = { mode: '', staff: null, busy: 0, err: '' };

  /* صلاحية من صلاحيات الإدارة الممنوحة للموظف (المدير يملك الكل) */
  window.XP_CAN = function (k) { var p = window.XP_MY18; return !!p && (p.indexOf('all') >= 0 || p.indexOf(k) >= 0); };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function route() { return ((location.hash || '').match(/^#\/([A-Za-z]+)/) || [])[1] || ''; }
  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }).replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 1776); }); }
  function token() { try { var o = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return o && o.access_token; } catch (e) { return null; } }
  function staffIn() { try { return sessionStorage.getItem('asayel-ok') === '1' && !!token(); } catch (e) { return false; } }
  function ready(fn) { if (window.supabase && window.supabase.createClient) return fn(); setTimeout(function () { ready(fn); }, 80); }
  var cl = null;
  function client() { return cl || (cl = window.supabase.createClient(SB, K, { auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-chat' } })); }
  function authed() { return window.supabase.createClient(SB, K, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-z34' }, global: { headers: { Authorization: 'Bearer ' + token() } } }); }

  /* ---------- صفحة الدخول ---------- */
  var IN = 'height:48px;border:1.5px solid #3A4740;border-radius:12px;padding:0 14px;font-family:inherit;font-size:16px;background:#26332C;color:#FFFFFF;width:100%;box-sizing:border-box';
  var LB = 'display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600';
  var TINT = { mgr: '#1F6B4F', staff: '#3B6FB0', dev: '#B8892E' };

  function root() {
    var a = document.querySelector('#app a[href="#/Accountant"], #app [data-z34m="staff"]');
    return a ? a.parentElement : null;
  }
  function loadStaff() {
    if (S.staff) return;
    S.staff = [];
    ready(function () {
      client().rpc('staff_logins').then(function (r) { S.staff = (r && r.data) || []; paintPanel(); });
    });
  }
  function transform(box) {
    if (box.dataset.z34done) return;
    box.dataset.z34done = '1';
    var f = box.querySelector('form'); if (f) f.style.display = 'none';
    [].forEach.call(box.children, function (el) {
      if (el.tagName === 'SPAN' && /النسخة الرسمية/.test(el.textContent)) el.style.display = 'none';
      if (el.tagName === 'DIV' && /اختر نوع الدخول/.test(el.textContent)) {
        el.classList.add('z34hint');
        [].forEach.call(el.childNodes, function (n) { if (n.nodeType === 3 && /اختر نوع الدخول/.test(n.nodeValue)) n.nodeValue = 'اختر نوع الدخول'; });
      }
    });
    var map = { '#/Dashboard': 'mgr', '#/Accountant': 'staff', '#/Staff': 'dev' };
    box.querySelectorAll('a[href]').forEach(function (a) {
      var m = map[a.getAttribute('href')];
      if (!m) return;
      a.dataset.z34m = m; a.setAttribute('href', '#/StaffLogin'); a.setAttribute('role', 'button');
      a.classList.add('z34opt');
      if (m === 'staff') { a.textContent = 'الموظفون'; }
    });
    var p = document.createElement('div'); p.id = 'z34p'; p.style.cssText = 'display:none;flex-direction:column;gap:12px';
    var hint = box.querySelector('.z34hint'); box.insertBefore(p, hint || box.children[2]);
    if (S.mode) open(S.mode);
  }
  function open(m) {
    S.mode = m; S.err = '';
    var box = root(); if (!box) return;
    box.querySelectorAll('.z34opt,.z34hint').forEach(function (e) { e.style.display = m ? 'none' : ''; });
    var p = document.getElementById('z34p'); if (!p) return;
    p.style.display = m ? 'flex' : 'none';
    if (m === 'staff') loadStaff();
    paintPanel();
    setTimeout(function () { var i = p.querySelector('select,input'); i && i.focus(); }, 30);
  }
  function paintPanel() {
    var p = document.getElementById('z34p'); if (!p || !S.mode) return;
    var m = S.mode, h = '';
    var title = { mgr: 'دخول المدير', staff: 'دخول الموظفين', dev: 'دخول مطوّر النظام' }[m];
    var sub = { mgr: 'أدخل الرمز الشخصي للمدير', staff: 'اختر اسمك ثم أدخل كلمة المرور', dev: 'بالبريد الإلكتروني وكلمة المرور' }[m];
    h += '<div style="text-align:center"><b style="font-size:20px">' + title + '</b><div style="font-size:13px;color:#B9C4BE;margin-top:2px">' + sub + '</div></div>';
    if (m === 'staff') {
      var cur = ''; try { cur = localStorage.getItem('asayel-who') || ''; } catch (e) { }
      h += '<label style="' + LB + '">اسم الموظف<select id="z34u" style="' + IN + '"><option value="">' + (S.staff && S.staff.length ? 'اختر اسمك' : 'جارٍ تحميل الأسماء…') + '</option>' +
        (S.staff || []).map(function (s) { return '<option value="' + esc(s.username) + '"' + (s.name === cur ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>';
    }
    if (m === 'dev') h += '<label style="' + LB + '">البريد الإلكتروني<input id="z34e" type="email" dir="ltr" autocomplete="username" style="' + IN + '"></label>';
    h += '<label style="' + LB + '">' + (m === 'mgr' ? 'الرمز الشخصي' : 'كلمة المرور') + '<input id="z34w" type="password" dir="ltr" autocomplete="current-password"' + (m === 'mgr' ? ' inputmode="numeric"' : '') + ' style="' + IN + '"></label>';
    h += '<em id="z34x" role="alert" style="font-style:normal;color:#FFB4A8;font-size:13px;min-height:18px;text-align:center">' + esc(S.err) + '</em>';
    h += '<button type="button" id="z34go" style="height:54px;border:0;border-radius:14px;background:' + TINT[m] + ';color:#fff;font-weight:700;font-size:16px;font-family:inherit;cursor:pointer">دخول</button>';
    h += '<a href="#/StaffLogin" id="z34back" style="text-align:center;color:#9CC3FF;font-size:13px">رجوع لاختيار نوع الدخول</a>';
    var keep = {}; ['z34u', 'z34e', 'z34w'].forEach(function (id) { var e = document.getElementById(id); if (e) keep[id] = e.value; });
    p.innerHTML = h;
    Object.keys(keep).forEach(function (id) { var e = document.getElementById(id); if (e && keep[id]) e.value = keep[id]; });
  }
  function msg(t) { S.err = t; var x = document.getElementById('z34x'); if (x) x.textContent = t; }
  function go() {
    if (S.busy) return;
    var m = S.mode, pw = digits((document.getElementById('z34w') || {}).value || '').trim(), em = '', who = 'المدير';
    if (m === 'mgr') em = 'manager@staff.asayel.app';
    else if (m === 'staff') {
      var u = document.getElementById('z34u'); if (!u || !u.value) return msg('اختر اسمك من القائمة');
      em = u.value + '@staff.asayel.app'; who = u.options[u.selectedIndex].text;
    } else {
      em = String((document.getElementById('z34e') || {}).value || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return msg('اكتب البريد الإلكتروني');
    }
    if (!pw) return msg(m === 'mgr' ? 'أدخل الرمز الشخصي' : 'أدخل كلمة المرور');
    S.busy = 1; msg('جارٍ الدخول…');
    var b = document.getElementById('z34go'); if (b) b.disabled = true;
    ready(function () {
      client().auth.signInWithPassword({ email: em, password: pw }).then(function (r) {
        S.busy = 0; if (b) b.disabled = false;
        if (r.error) {
          var t = r.error.message || '', w = document.getElementById('z34w'); if (w) w.value = '';
          return msg(/banned/i.test(t) ? 'هذا الحساب موقوف · راجع المدير' : /fetch|network/i.test(t) ? 'تعذّر الاتصال بالخادم · تحقق من الإنترنت' : m === 'dev' ? 'البريد أو كلمة المرور غير صحيحة' : m === 'mgr' ? 'الرمز غير صحيح' : 'كلمة المرور غير صحيحة');
        }
        var next = '#/Dashboard';
        try {
          localStorage.setItem('asayel-who', who); sessionStorage.setItem('asayel-ok', '1');
          var n = sessionStorage.getItem('z34next'); if (n && !/StaffLogin|Landing|CustomerLogin/.test(n)) next = n; sessionStorage.removeItem('z34next');
        } catch (e) { }
        location.hash = next; location.reload();
      }, function () { S.busy = 0; if (b) b.disabled = false; msg('تعذّر الاتصال بالخادم · تحقق من الإنترنت'); });
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-z34m],#z34go,#z34back');
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (a.id === 'z34go') return go();
    if (a.id === 'z34back') return open('');
    open(a.dataset.z34m);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && /^z34[uew]$/.test(e.target.id)) { e.preventDefault(); go(); }
  }, true);

  /* نافذة «اختر اسمك» القديمة لا تُستخدم: نحوّل لصفحة الدخول الموحّدة */
  function pinGuard() {
    var pin = document.getElementById('pin');
    if (!pin || !pin.classList.contains('show')) return;
    var r = route();
    if (r === 'StaffLogin') { pin.classList.remove('show'); return; }
    try { sessionStorage.setItem('z34next', location.hash); } catch (e) { }
    pin.classList.remove('show');
    location.hash = '#/StaffLogin';
  }

  /* ---------- تغيير كلمة المرور ---------- */
  function pwButton() {
    if (!staffIn()) return;
    document.querySelectorAll('a.xout, a.logout').forEach(function (out) {
      if (out.previousElementSibling && out.previousElementSibling.classList.contains('z34pw')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'z34pw'; b.textContent = '🔑 تغيير كلمة المرور';
      out.parentNode.insertBefore(b, out);
    });
  }
  function pwDialog() {
    var d = document.getElementById('z34dlg'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'z34dlg';
    d.innerHTML = '<form class="z34box" autocomplete="off"><b>🔑 تغيير كلمة المرور</b>' +
      '<label>كلمة المرور الحالية<input id="z34o" type="password" dir="ltr" autocomplete="current-password"></label>' +
      '<label>كلمة المرور الجديدة<input id="z34n" type="password" dir="ltr" autocomplete="new-password"></label>' +
      '<label>تأكيد كلمة المرور الجديدة<input id="z34c" type="password" dir="ltr" autocomplete="new-password"></label>' +
      '<small>6 أرقام أو أحرف على الأقل (رمز المدير 4 على الأقل). احفظها ولا تشاركها مع أحد.</small>' +
      '<em role="alert" id="z34pe"></em><div class="z34row"><button type="submit" class="xbt">حفظ</button><button type="button" class="xbt ghost" data-z34close="1">إلغاء</button></div></form>';
    document.body.appendChild(d);
    setTimeout(function () { var i = document.getElementById('z34o'); i && i.focus(); }, 30);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest && t.closest('.z34pw')) { e.preventDefault(); return pwDialog(); }
    if (t.closest && (t.closest('[data-z34close]') || t.id === 'z34dlg')) { var d = document.getElementById('z34dlg'); d && d.remove(); }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.closest || !e.target.closest('#z34dlg')) return;
    e.preventDefault();
    var v = function (id) { return digits((document.getElementById(id) || {}).value || '').trim(); };
    var o = v('z34o'), n = v('z34n'), c = v('z34c'), er = document.getElementById('z34pe'), btn = e.target.querySelector('button[type=submit]');
    if (!o || !n) { er.textContent = 'أكمل الخانات'; return; }
    if (n !== c) { er.textContent = 'تأكيد كلمة المرور غير مطابق'; return; }
    btn.disabled = true; er.textContent = 'جارٍ الحفظ…';
    ready(function () {
      authed().rpc('staff_change_my_password', { p_old: o, p_new: n }).then(function (r) {
        btn.disabled = false;
        if (r.error) { var m = r.error.message || ''; er.textContent = /jwt|expired/i.test(m) ? 'انتهت الجلسة · سجّل الدخول من جديد ثم غيّرها' : m.replace(/^.*?ERROR:\s*/, ''); return; }
        var d = document.getElementById('z34dlg'); d && d.remove();
        var h = window.XP_HOST; h && h.toast ? h.toast('✅ تغيّرت كلمة المرور · استخدمها في الدخول القادم') : alert('تغيّرت كلمة المرور');
      }, function () { btn.disabled = false; er.textContent = 'تعذّر الاتصال بالخادم'; });
    });
  }, true);

  /* ---------- بوابة العملاء: رجوع للصفحة الرئيسية ---------- */
  function homeLink() {
    document.querySelectorAll('header.rtop').forEach(function (h) {
      if (h.querySelector('.z34home')) return;
      var a = document.createElement('a'); a.href = '#/Landing'; a.className = 'z34home'; a.textContent = '🏠 الرئيسية';
      var nav = h.querySelector('.rnav');
      if (nav) nav.insertBefore(a, nav.firstChild); else h.appendChild(a);
    });
  }

  var css = document.createElement('style');
  css.textContent =
    '#pin.show{display:none!important}' +
    '.z34opt{cursor:pointer}' +
    '.z34pw{display:block;width:100%;text-align:start;background:none;border:1px solid #ffffff2e;color:inherit;border-radius:10px;padding:9px 12px;margin:6px 0;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer}' +
    '.z34pw:hover{background:#ffffff14}' +
    '#z34dlg{position:fixed;inset:0;background:#0009;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#z34dlg .z34box{background:#fff;color:#1f2a24;border-radius:16px;padding:22px;width:100%;max-width:380px;display:flex;flex-direction:column;gap:10px;font-family:inherit}' +
    '#z34dlg b{font-size:19px}#z34dlg label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:14px}' +
    '#z34dlg input{height:44px;border:1.5px solid #d4d9d6;border-radius:10px;padding:0 12px;font-size:16px}' +
    '#z34dlg small{color:#5b6b63}#z34dlg em{font-style:normal;color:#b42318;font-size:13px;min-height:16px}' +
    '#z34dlg .z34row{display:flex;gap:8px}#z34dlg .z34row .xbt{flex:1}' +
    '.z34home{font-weight:700;white-space:nowrap}';
  (document.head || document.documentElement).appendChild(css);

  function tick() {
    var r = route();
    if (r === 'StaffLogin') { var b = root(); if (b) transform(b); }
    else if (S.mode) S.mode = '';
    pinGuard(); pwButton(); homeLink();
  }
  new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', tick);
  tick();
})();
