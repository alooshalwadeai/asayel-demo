(function () {
'use strict';
/* كلمة مرور العميل: أرقام وأحرف إنجليزية (صغيرة أو كبيرة) ورموز، 6 خانات على الأقل (حتى 64)، بدون مسافات.
   يطابق private.cust_pw_ok في القاعدة. يعدّل r.js (عبر XP_RPATCH) وz24 (عبر XP_MPATCH في محمّل p.js). */
var RX = /^[\x21-\x7E]{6,64}$/;
window.XP_PWOK = function (p) { return typeof p === 'string' && RX.test(p); };
var OLD = 'كلمة المرور 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات';
var MSG = 'كلمة المرور 6 خانات على الأقل: أرقام وأحرف إنجليزية ورموز، بدون مسافات';
var HINT = 'أرقام وأحرف إنجليزية (صغيرة أو كبيرة) ورموز · 6 خانات على الأقل';

var R = window.XP_RPATCH = window.XP_RPATCH || {};
(R['r.js'] = R['r.js'] || []).push(
  ['function okPw(p) { if (!/^\\d{8}$/.test(p)) return false; for (var d = 0; d < 10; d++) if (p.split(String(d)).length - 1 > 4) return false; return true; }',
   'function okPw(p) { return window.XP_PWOK(p); }'],
  ['<label>كلمة المرور (8 أرقام)<input id="rpw" type="password" inputmode="numeric" maxlength="8"',
   '<label>كلمة المرور<input id="rpw" type="password" maxlength="64" autocapitalize="off" spellcheck="false"'],
  ['<label>كلمة المرور (8 أرقام)<input id="rgw" type="password" inputmode="numeric" maxlength="8"',
   '<label>كلمة المرور (6 خانات على الأقل)<input id="rgw" type="password" maxlength="64" autocapitalize="off" spellcheck="false"'],
  ['<p class="mut sm">لا يتكرر نفس الرقم أكثر من 4 مرات</p>', '<p class="mut sm">' + HINT + '</p>'],
  [OLD, MSG]
);

var M = window.XP_MPATCH = window.XP_MPATCH || {};
(M.z24 = M.z24 || []).push(
  ['function v(t){if(!/^\\d{8}$/.test(t))return!1;for(var e=0;e<10;e++)if(t.split(String(e)).length-1>4)return!1;return!0}',
   'function v(t){return window.XP_PWOK(t)}'],
  [OLD, MSG],
  ['(8 أرقام)<input id="z24pw" type="password" inputmode="numeric" maxlength="8"',
   '(6 خانات على الأقل)<input id="z24pw" type="password" maxlength="64" autocapitalize="off" spellcheck="false"']
);
})();
