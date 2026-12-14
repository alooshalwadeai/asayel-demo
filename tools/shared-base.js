/* XP_BASE · الأدوات المشتركة فقط: الصلاحيات واسم الموظف والتنسيق. لا بيانات هنا.
   حلّ محل الملفات القديمة s/1..4.txt التي كانت تحوي سجل إيواء ومحادثات وهمية (طلب علي 14/12/2026). */
(function () {
'use strict';
var U = window.XP_U; if (!U) return;
var P = U.P, ACT = U.ACT;
function rerender() { var h = window.XP_HOST || {}; if (h.reopen) h.reopen(); }
/* تظهر للحظة فقط إلى أن تُسجَّل الصفحة الحقيقية */
function wait(t) { return { t: t, r: function () { return '<h1>' + t + '</h1><p role="status">جارٍ فتح الصفحة…</p>'; } }; }
[['ShelterRecords', 'الإيواء'], ['ShelterArchive', 'أرشيف الإيواء'], ['ShelterReports', 'تقارير الإيواء'], ['Transfer', 'نقل الخدمات'], ['TeamChat', 'التواصل الداخلي']].forEach(function (p) { P[p[0]] = wait(p[1]); });
P.Shelter = P.WorkerStatus = P.ShelterRecords;
var wsI = U.NEW.indexOf('WorkerStatus'); if (wsI >= 0) U.NEW.splice(wsI, 1);
['ShelterRecords', 'ShelterArchive', 'ShelterReports', 'TeamChat'].forEach(function (k, i) { U.NEW.splice(2 + i, 0, k); });
/* أسماء الأدوار كما يعرفها نظام الصلاحيات */
var MEM = ['المدير', 'الشريك', 'ماجد (المشرف)', 'هيا (الإيجار)', 'ريم (الاستقدام)', 'خالد (المحاسب)', 'سارة (خدمة العملاء)'];
var CURU = 'المدير';
var PERMS = [['chatarch', 'رؤية أرشيف المحادثات الممسوحة'], ['arch', 'تأكيد أرشفة السفر'], ['cap', 'تعديل سعة الإيواء'], ['logo', 'تغيير شعار التقارير']];
var PERM = { 'الشريك': { chatarch: 1 }, 'ماجد (المشرف)': { arch: 1 } };
function can(k, u) { u = u || CURU; return u === 'المدير' || !!(PERM[u] && PERM[u][k]); }
function meSel(id) { return '<label class="sm">أنا: <select class="xsel shme" id="' + id + '">' + MEM.map(function (m) { return '<option' + (m === CURU ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>'; }
document.addEventListener('click', function (e) {
  var dr = e.target.closest('#xdr [data-act]'); if (dr && ACT[dr.dataset.act]) { e.preventDefault(); ACT[dr.dataset.act](dr); }
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'tcme' || e.target.id === 'shme') { CURU = e.target.value; rerender(); }
});
/*CSS*/
var stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
U.can = can; U.PERM = PERM; U.PERMS = PERMS; U.MEM = MEM; U.meSel = meSel; U.me = function () { return CURU; }; U.ANN = []; U.CHAT = [];
['r.js', 'r2.js'].forEach(function (fn) { try { var rx = new XMLHttpRequest(); rx.open('GET', fn, false); rx.send(); if (rx.status === 200) { var rs = document.createElement('script'); rs.textContent = rx.responseText; document.head.appendChild(rs); } } catch (e) { } });
})();
