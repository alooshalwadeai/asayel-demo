(function () {
'use strict';
/* البحث برقم هوية الكفيل في «الحجز والسداد» و«متابعة الاستقدام» (طلب علي 14/12/2026).
   rec_board يعيد cust_nid مع كل طلب. يعدّل z19 قبل تحميله (XP_MPATCH)، فيجب تحميله قبل z19 في p.js. */
var PH_OLD = 'بحث بالاسم أو الجوال أو رقم الطلب أو التأشيرة';
var PH_NEW = 'بحث بالاسم أو الجوال أو هوية الكفيل أو رقم الطلب أو التأشيرة';
/* الأرقام العربية ٠-٩ تُقرأ كأرقام إنجليزية */
window.XP_RQ = function (q) { return String(q || '').trim().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); }); };
var MP = window.XP_MPATCH = window.XP_MPATCH || {};
(MP.z19 = MP.z19 || []).push(
  /* متابعة الاستقدام */
  ['c=r.q.trim(),', 'c=window.XP_RQ(r.q),'],
  ['[t.ref,t.cust_name,t.cust_phone,t.worker_name,t.visa,t.nat,t.musaned_no]', '[t.ref,t.cust_name,t.cust_phone,t.cust_nid,t.worker_name,t.visa,t.nat,t.musaned_no]'],
  [PH_OLD, PH_NEW],
  /* الحجز والسداد: خانة بحث فوق الطلبات الجديدة */
  ['</a></div>\'+(e.length?\'<div class="z19l">\'+e.map(T).join("")+"</div>":\'<p class="z19e">لا توجد طلبات جديدة 👌</p>\')',
   '</a></div><input class="z19q" type="search" placeholder="' + PH_NEW + '" value="\'+h(r.q)+\'" data-z19q>\'+(function(c){var f=e.filter(function(t){return!c||[t.ref,t.cust_name,t.cust_phone,t.cust_nid,t.worker_name,t.visa,t.nat,t.musaned_no].join(" ").indexOf(c)>=0});return f.length?\'<div class="z19l">\'+f.map(T).join("")+"</div>":\'<p class="z19e">\'+(c?"لا توجد طلبات مطابقة للبحث":"لا توجد طلبات جديدة 👌")+"</p>"})(window.XP_RQ(r.q))']
);
})();
