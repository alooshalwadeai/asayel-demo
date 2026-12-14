/* trial/done24.js · الطلب المُسلَّم يبقى في «متابعة الاستقدام» 24 ساعة ثم يختفي منها لأنه في «فترة الضمان» · طلب علي 14/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   إخفاء من العرض فقط، ولا يُحذف شيء. يبقى ظاهرًا إذا كان على العميل باقٍ لم يُسدَّد (زره في هذه البطاقة)، أو بلا تاريخ وصول (لا يظهر في الضمان).
   يعدّل z19 قبل تحميله، فيجب تحميله قبل z19. */
(function () {
  'use strict';
  window.XP_DONE24 = function (t) {
    var at = new Date(t.stage_at || t.updated_at).getTime();
    return Number(t.cust_due) > 0 || !t.arrival_date || !(Date.now() - at >= 24 * 3600 * 1000);
  };
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z19 = MP.z19 || []).push(
    ['s=e.filter((function(t){return t.stage>=9}))', 's=e.filter((function(t){return t.stage>=9&&window.XP_DONE24(t)}))'],
    ['return t.stage-e.stage||new Date(t.stage_at||t.updated_at)-new Date(e.stage_at||e.updated_at)})),t+d+', 'return t.stage-e.stage||new Date(t.stage_at||t.updated_at)-new Date(e.stage_at||e.updated_at)})),t+d+("done"===r.f?\'<p class="mut">يبقى الطلب هنا 24 ساعة بعد التسليم، ثم تجده في «فترة الضمان»</p>\':"")+']);
})();
