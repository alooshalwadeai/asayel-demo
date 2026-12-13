window.XP_RPATCH = window.XP_RPATCH || {}; window.XP_RPATCH['x.js'] = [["'<div class=\"xng\"><span class=\"xngh\">العمليات والمتابعة <em>جديد</em></span>' + newLinks(name) + '</div>' +\n    '<details class=\"xng\"><summary class=\"xngh\">الأقسام الأساسية</summary>' + OLD.map(function (o, i) { return '<a href=\"#/' + o[1] + '\"><small>' + (i + 1) + '</small>' + esc(o[0]) + '</a>'; }).join('') + '</details>' +", 'window.XP_NAV(name, P, NEW, esc) +']];
window.XP_NAV = function (name, P, NEW, esc) {
  var G = [
    ['🏠', 'الرئيسية', [['Dashboard', 'لوحة التحكم'], ['Insights', 'التنبيهات والإحصاءات']]],
    ['🛂', 'الاستقدام', [['Recruitment', 'طلبات الاستقدام'], ['Candidates', 'المرشحات والسير الذاتية'], ['RecHolds', 'حجوزات الاستقدام والسداد'], ['RecOrders', 'مبالغ عملاء الاستقدام'], ['RecPrices', 'أسعار الاستقدام والتأمين'], ['RecReport', 'تقرير عملاء الاستقدام'], ['VisaTrack', 'متابعة التفييز'], ['Arrivals', 'متابعة الوصول'], ['Guarantee', 'فترة الضمان'], ['Agents', 'الوكلاء الخارجيين'], ['Contracts', 'العقود وإشعارات مساند']]],
    ['🔑', 'الإيجار والعاملات', [['Workers', 'العاملات'], ['Bookings', 'حجوزات الإيجار'], ['RentPrices', 'أسعار الإيجار والإضافات'], ['Occupancy', 'جدول الإشغال'], ['Leaves', 'إجازات العاملات'], ['Transfer', 'نقل الخدمات']]],
    ['🛏', 'الإيواء', [['ShelterRecords', 'سجلات الإيواء'], ['ShelterArchive', 'أرشيف الإيواء'], ['ShelterReports', 'تقارير الإيواء']]],
    ['👥', 'العملاء والعروض', [['CustBase', 'قاعدة العملاء وعروض واتساب'], ['AdsAdmin', 'الإعلانات والعروض ومن نحن'], ['Customers', 'سجل العملاء'], ['IdVerify', 'التحقق من الهويات'], ['Reviews', 'آراء العملاء']]],
    ['💬', 'التواصل', [['TeamChat', 'التواصل الداخلي والتنويهات'], ['WhatsBot', 'الواتساب الذكي'], ['WhatsApp', 'الواتساب والرد الآلي'], ['ChatArchive', 'أرشيف المحادثات']]],
    ['💰', 'المالية', [['Accounts', 'الحسابات'], ['RentAccount', 'حساب الإيجار'], ['Commissions', 'عمولات الموظفين']]],
    ['⚙', 'الإدارة والإعدادات', [['Staff', 'الموظفون والصلاحيات'], ['Reports', 'التقارير والطباعة'], ['AuditLog', 'سجل حركة النظام'], ['Settings', 'الإعدادات']]]
  ];
  var RT = { Dashboard: 1, Recruitment: 1, Contracts: 1, Workers: 1, Bookings: 1, Occupancy: 1, Customers: 1, IdVerify: 1, Reviews: 1, WhatsApp: 1, ChatArchive: 1, Accounts: 1, RentPrices: 1, RentAccount: 1, RecOrders: 1, RecPrices: 1, Staff: 1, Reports: 1, Settings: 1 };
  var used = { WorkerStatus: 1, Shelter: 1 };
  G.forEach(function (g) { g[2] = g[2].filter(function (it) { used[it[0]] = 1; return P[it[0]] || RT[it[0]]; }); });
  var rest = NEW.filter(function (k) { return !used[k] && P[k]; }).map(function (k) { return [k, P[k].t]; });
  if (rest.length) G.push(['➕', 'أقسام أخرى', rest]);
  var op = {}; try { op = JSON.parse(sessionStorage.getItem('asayel-navopen') || '{}') || {}; } catch (e) { }
  var cur = '';
  var html = G.filter(function (g) { return g[2].length; }).map(function (g, gi) {
    var has = g[2].some(function (it) { return it[0] === name; }); if (has) cur = g[1] + ' · ' + g[2].filter(function (it) { return it[0] === name; })[0][1];
    var open = has || (!name && gi === 0); /* only the section of the open page — never a remembered one */
    return '<details class="xg"' + (open ? ' open' : '') + ' data-g="' + esc(g[1]) + '"><summary class="xgh"><span>' + g[0] + '</span>' + esc(g[1]) + '<small>' + g[2].length + '</small></summary>' +
      g[2].map(function (it) { return '<a href="#/' + it[0] + '" class="' + (it[0] === name ? 'on' : '') + '"' + (it[0] === name ? ' aria-current="page"' : '') + '>' + esc(it[1]) + '</a>'; }).join('') + '</details>';
  }).join('');
  return '<button type="button" class="xnt" aria-expanded="false">☰ الأقسام</button><span class="xncur">' + esc(cur) + '</span><div class="xgs">' + html + '</div>';
};
document.addEventListener('click', function (e) {
  var t = e.target.closest('.xnt'); if (!t) return; var n = t.closest('.xn'); var o = n.classList.toggle('open'); t.setAttribute('aria-expanded', o ? 'true' : 'false');
});
document.addEventListener('click', function (e) {
  var h = e.target.closest('.xgh'); if (!h) return; var d = h.parentNode, op = {};
  try { op = JSON.parse(sessionStorage.getItem('asayel-navopen') || '{}') || {}; } catch (er) { } op[d.dataset.g] = d.open ? 0 : 1;
  try { sessionStorage.setItem('asayel-navopen', JSON.stringify(op)); } catch (er) { }
});
(function () { var s = document.createElement('style'); s.textContent =
'.xn .xgs{display:flex;flex-direction:column;gap:4px}.xnt,.xncur{display:none}' +
'.xg{border-radius:12px}.xg[open]{background:#25332C;padding-bottom:6px}.xgh{display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 10px;border-radius:10px;cursor:pointer;list-style:none;color:#fff;font-size:14.5px;font-weight:600}.xgh::-webkit-details-marker{display:none}.xgh:hover{background:#2C3A33}.xgh span{width:22px;text-align:center}.xgh small{margin-inline-start:auto;font-size:11px;color:#B9C4BE;background:#33433A;border-radius:999px;padding:1px 8px;font-weight:400}.xgh:after{content:"‹";color:#8FA197;font-size:16px;transition:transform .15s}.xg[open]>.xgh:after{transform:rotate(-90deg)}' +
'.xg>a{margin-inline-start:22px;font-size:13.5px;min-height:34px}.xn .xgh{margin:0;padding:4px 10px;min-height:40px;box-sizing:border-box;line-height:1.3}.xn .xgh span{background:none;padding:0;border-radius:0}' +
'@media (max-width:820px){.xn{flex-wrap:wrap}.xnt{display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:10px;border:1px solid #3A4740;background:#2C3A33;color:#fff;font:600 14px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;flex:none}.xncur{display:block;flex:1;min-width:0;font-size:12.5px;color:#B9C4BE;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xn .xgs{display:none}' +
'.xn.open{overflow-y:auto;max-height:88vh}.xn.open .xgs{display:flex;width:100%;order:5}.xn.open .xg>a{white-space:normal}}';
document.head.appendChild(s); })();
