/* trial/next.js · «التالي» بدل «الحالية» قبل اسم المرحلة في «متابعة الاستقدام»، ما عدا «العقد في مساند» · طلب علي 15/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   تغيير كلمة العرض فقط في القائمة والبطاقات. يعدّل z19 قبل تحميله، فيجب تحميله قبل z19. */
(function () {
  'use strict';
  window.XP_NXT = function (stage) { return +stage === 1 ? 'الحالية: ' : 'التالي: '; };
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z19 = MP.z19 || []).push(
    ['+">الحالية: "+t+" ("', '+">"+window.XP_NXT(a)+t+" ("'],
    ['"✅ تم التسليم":"الحالية: "+function(t)', '"✅ تم التسليم":window.XP_NXT(t.stage)+function(t)']);
})();
