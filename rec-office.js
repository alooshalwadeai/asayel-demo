(function () {
'use strict';
/* رسالة واتساب للعميل عند تأكيد «✓ وصلت المكتب» في «متابعة الاستقدام» (طلب علي 14/12/2026).
   بعد نجاح الانتقال للمرحلة 8 تظهر نافذة فيها الرسالة جاهزة وزر الإرسال على واتساب، مثل رسالة الوصول للمطار.
   يعدّل z19 قبل تحميله (XP_MPATCH)، فيجب تحميله قبل z19 في p.js. */
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function money(n) { return (+n || 0).toLocaleString('en'); }
function msg(t) {
  var m = 'السلام عليكم ' + (t.cust_name || '') + '، معك شركة أصايل المنصورة للاستقدام بخصوص طلب الاستقدام رقم #' + t.ref + '.\n' +
    'نبشّرك بوصول العاملة ' + (t.worker_name || '') + ' إلى شركتنا بسلامة الله.\n';
  /* بدون رقم للاستفسار: الرسالة تُرسل من أرقام مختلفة (طلب علي 14/12/2026) */
  m += t.receipt_method === 'office' ? 'يمكنك استلامها من شركتنا في نجران – حي الفيصلية.\nالموقع: https://maps.app.goo.gl/FynhPrBTfJQC6oG27'
    : t.receipt_method === 'delivery' ? 'سنتواصل معك لتحديد موعد ومكان التسليم عن طريق شركة التسليم في مدينتك.'
    : t.receipt_method === 'sat' ? 'سنرسلها لك عن طريق النقل SAT، وسنرسل لك تفاصيل الرحلة وموعد الوصول.'
    : '';
  if (+t.cust_due > 0) m += '\nالمتبقي عليك من قيمة العقد: ' + money(t.cust_due) + ' ر.س، نرجو سداده قبل استلام العاملة.';
  /* أوقات الدوام لمن يستلم من المكتب (طلب علي 14/12/2026) */
  if (t.receipt_method !== 'delivery' && t.receipt_method !== 'sat') m = m.replace(/\n+$/, '') + '\nأوقات الدوام من 9 إلى 12 ظهرًا، ومن 4 إلى 8 مساءً. الرجاء الحضور للاستلام وقت الدوام، وشكرًا.';
  return m.replace(/\n+$/, '');
}
window.XP_OFFMSG = function (ui, t) {
  if (!ui || !ui.drawer || !t) return;
  var m = msg(t), ph = String(t.cust_phone || '').replace(/^0/, '966');
  ui.drawer('💬 إبلاغ العميل بوصول العاملة للمكتب · طلب #' + t.ref,
    '<div class="z15f"><p class="full">تم تسجيل وصول العاملة <b>' + esc(t.worker_name) + '</b> للمكتب. أرسل الرسالة للعميل <b>' + esc(t.cust_name) + '</b>:</p>' +
    '<pre class="full z19msg">' + esc(m) + '</pre>' +
    '<a class="xbt full z19wab" target="_blank" rel="noopener" href="https://wa.me/' + esc(ph) + '?text=' + encodeURIComponent(m) + '">💬 إرسال الرسالة للعميل على واتساب</a></div>');
};
var MP = window.XP_MPATCH = window.XP_MPATCH || {};
(MP.z19 = MP.z19 || []).push(
  /* رقم الاستفسار في رسالتي الوصول للمطار وتذكير الباقي (طلب علي 14/12/2026) */
  ['للاستفسار: 0533317417', 'للاستفسار: 0555037427'],
  ['I(t,"✅ "+i.cust_name+": "+n[v])', 'I(t,"✅ "+i.cust_name+": "+n[v])&&8===v&&7===i.stage&&window.XP_OFFMSG&&window.XP_OFFMSG(o,i)']
);
})();
