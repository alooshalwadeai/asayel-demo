/* trial/tkt.js · تذكير العميل بالمتبقي قبل حجز التذكرة · طلب علي 15/12/2026 · الموقع التجريبي فقط حتى يُعتمد.
   الطلب في مرحلة «تصريح السفر» وعلى العميل باقٍ: يظهر زر التذكير في البطاقة، والضغط على «حُجزت التذكرة» يعرض الرسالة أولًا
   (نفس طريقة رسالة المتبقي عند التسليم)، ثم «متابعة حجز التذكرة». لا يمنع الحجز ولا يغيّر أي مبلغ.
   يعدّل z19 قبل تحميله، فيجب تحميله قبل z19. */
(function () {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function due(t) { return Number(t.cust_due) > 0; }
  function msg(t) {
    return 'السلام عليكم ورحمة الله وبركاته\nشركة أصايل المنصورة للاستقدام\n\nمرحبًا ' + (t.cust_name || '') + '،\n' +
      'العاملة ' + (t.worker_name || '') + ' في مرحلة حجز التذكرة.\n' +
      'نرجو سداد المبلغ المتبقي عليك: ' + money(t.cust_due) + ' ر.س، لكي يتم الحجز لها في أسرع وقت.\n\nوشكرًا.';
  }
  /* زر البطاقة */
  window.XP_TKTB = function (t) {
    return t.stage === 5 && due(t) ? '<button type="button" class="xbt sm ghost" data-z19st="' + esc(t.id) + '" data-to="6">💬 تذكير العميل بالمتبقي (' + money(t.cust_due) + ' ر.س)</button>' : '';
  };
  /* نافذة الرسالة: ترجع true إذا ظهرت وتوقف الانتقال لنافذة التذكرة */
  window.XP_TKTD = function (u, t, d) {
    if (+d.to !== 6 || t.stage !== 5 || !due(t) || d.z33ok) return false;
    var m = msg(t), ph = String(t.cust_phone || '').replace(/\D/g, '').replace(/^0/, '966');
    u.drawer('💰 باقي على العميل قبل حجز التذكرة · طلب #' + t.ref, '<div class="z15f"><p class="full z33warn">باقي عند الكفيل <b>' + esc(t.cust_name) + '</b>: <b>' + money(t.cust_due) + ' ر.س</b>' + (t.cust_due_note ? ' · ' + esc(t.cust_due_note) : '') + '</p>' +
      '<pre class="full z19msg">' + esc(m) + '</pre>' +
      '<a class="xbt full z19wab" target="_blank" rel="noopener" href="https://wa.me/' + esc(ph) + '?text=' + encodeURIComponent(m) + '">💬 إرسال التذكير للعميل على واتساب</a>' +
      '<button type="button" class="xbt full ghost" data-z19st="' + esc(t.id) + '" data-to="6" data-z33ok="1">✈ متابعة حجز التذكرة</button>' +
      '<p class="mut sm full">إذا سدّد العميل الباقي، عدّله إلى 0 من زر «تعديل» بجانب «باقي عند الكفيل».</p></div>');
    return true;
  };
  var MP = window.XP_MPATCH = window.XP_MPATCH || {};
  (MP.z19 = MP.z19 || []).push(
    ['if(s.z19st&&6==+s.to&&5===i.stage)!function(t)', 'if(s.z19st&&window.XP_TKTD(x(),i,s))return;if(s.z19st&&6==+s.to&&5===i.stage)!function(t)'],
    ['data-to="\'+e+\'">\'+l[t.stage]+"</button>"', 'data-to="\'+e+\'">\'+l[t.stage]+"</button>"+window.XP_TKTB(t)']);
})();
