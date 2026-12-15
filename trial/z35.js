(function () {
'use strict';
/* z35 · الإيواء من برنامجنا بدل Floot (قرار علي 13/12/2026 بعد انتهاء رصيد Floot).
   - يعدّل z31 قبل تحميله (XP_MPATCH): إزالة شريط الربط مع Floot، زر «إضافة عاملة»، أزرار التعديل في نافذة العاملة،
     وسطر «انتهت تجربة النقل: تحولت بتاريخ … إلى …» في السجل والتقارير.
   - نافذة الإضافة والتعديل بنفس حقول برنامج الإيواء، وتحفظ عبر shelter_save (القاعدة تتحقق من كل شيء).
   يجب تحميله قبل z31 في p.js.
   نسخة التجريبي (طلب علي 14/12/2026): النموذج مرتب في بطاقات مرقّمة تبدأ برقم الجواز، وبألوان جدول الإيواء نفسها،
   وزر الحفظ ثابت أسفل النافذة. الحقول والحفظ كما هي. بعد الاعتماد يحل هذا الملف محل z35.js. */
if (window.XP_Z35 || window.XP_SAAS) return;
window.XP_Z35 = 1;
var SB = 'https://rmhkmutxptwdvcorcfyy.supabase.co', KEY = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9';
var ST = { shelter: 'في الإيواء', wants_transfer: 'ترغب في تجربة النقل', transfer: 'تحت إجراءات النقل', exit: 'تحت إجراءات الخروج من المملكة', returned: 'للإصلاح والعودة إلى الكفيل' };
var PAY = { cash: 'كاش', transfer: 'تحويل', both: 'كاش وتحويل' };
var BLANK = { name: '', passport: '', nationality: '', sponsor: '', identity: '', phone: '', office: '', officeNumber: '', status: 'shelter', newSponsorPhone: '', returnCompleted: false, transferCompleted: false, previousSponsor: '', previousSponsorIdentity: '', previousSponsorPhone: '', previousArrival: '', previousShelter: '', newSponsorName: '', newSponsorIdentity: '', transferDate: '', transferCompletedDate: '', trialDays: 0, transferCost: 0, transferDeposit: 0, arrival: '', shelter: '', reason: '', dues: 0, receivedAmount: null, receivedFrom: null, paymentMethod: null, unpaidDays: null, remainingAtSponsor: '', notes: '', finalExit: false, court: false, border: '', residencyExpiry: '', visits: 0, ticket: false, ticketValidUntil: '', ticketDate: '', ticketDetails: '', trial: false, direction: '', trialEnd: null };

function A(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—'; }
window.XP_Z35TE = function (e) {
  if (!e || !e.date) return '';
  return 'انتهت تجربة النقل: تحولت بتاريخ ' + A(e.date) + ' إلى «' + (ST[e.to] || e.to || '') + '»' + (e.sponsor ? ' · كفيل التجربة: ' + e.sponsor : '');
};

/* تاريخ النقل بجانب «تم النقل» أينما ظهرت (طلب علي 15/12/2026) */
window.XP_Z35TD = function (t, sure) {
  var r = t && t.record || {};
  if (!sure && (!t || t.archiveKind !== 'transferred')) return '';
  return ' · ' + (r.transferCompletedDate ? A(r.transferCompletedDate) : 'التاريخ غير مسجل');
};

/* ── تعديل z31 قبل تحميله ── */
var MP = window.XP_MPATCH = window.XP_MPATCH || {};
(MP.z31 = MP.z31 || []).push(
  ['\'<div class="z31sync"><span>🔗 مربوط ببرنامج الإيواء (Floot) · يصل الجديد كل ساعة</span><span>آخر تحديث: <b>\'+m(c.sync?k(c.sync):"—")+\'</b></span><span class="z31mut">الإضافة والتعديل من برنامج الإيواء</span><a class="xbt sm ghost" href="\'+n+\'" target="_blank" rel="noopener">فتح برنامج الإيواء ↗</a></div>\'',
   '\'<div class="z31sync"><span>الإضافة والتعديل من هنا مباشرة</span>\'+(c.can&&c.can.edit?\'<button type="button" class="xbt sm" data-z35="add">➕ إضافة عاملة</button>\':"")+\'</div>\''],
  ['(t.archiveKind?\'<span class="z31ak">\'+m(s[t.archiveKind]||"الأرشيف")+"</span>":"")+"</div>"',
   '(t.archiveKind?\'<span class="z31ak">\'+m((s[t.archiveKind]||"الأرشيف")+window.XP_Z35TD(t))+"</span>":"")+"</div>"+(e.trialEnd?\'<p class="z35te">\'+m(window.XP_Z35TE(e.trialEnd))+"</p>":"")+\'<div class="z35act" data-z35slot="\'+t.slot+\'"></div>\''],
  ['<td><span class="z31st">\'+m(a[r.status]||"—")+"</span>',
   '<td><span class="z31st">\'+m(a[r.status]||"—")+"</span>"+(r.trialEnd?"<small>"+m(window.XP_Z35TE(r.trialEnd))+"</small>":"")+"'],
  ['a[n.status]||"",_(n.dues)', '(a[n.status]||"")+(n.trialEnd?" · "+window.XP_Z35TE(n.trialEnd):""),_(n.dues)'],
  ['["الحالة",a[e.status]]', '["الحالة",(a[e.status]||"")+(e.trialEnd?" · "+window.XP_Z35TE(e.trialEnd):"")]'],
  ['["trial","تحت إجراءات النقل"]', '["trial","تحت إجراءات النقل وتجارب النقل المنتهية"]'],
  ['case"trial":return"transfer"===n.status;', 'case"trial":return"transfer"===n.status||!!n.trialEnd;'],
  ['<span class="z31tst">\'+g[r]+"</span>', '<span class="z31tst">\'+g[r]+(2===r?m(window.XP_Z35TD(t,1)):"")+"</span>'],
  ['m(s[t.archiveKind]||"")+"</td></tr>"', 'm((s[t.archiveKind]||"")+window.XP_Z35TD(t))+"</td></tr>"'],
  ['s[t.archiveKind]||"",n.previousSponsor', '(s[t.archiveKind]||"")+window.XP_Z35TD(t),n.previousSponsor'],
  ['m(t.archivedAt?s[t.archiveKind]||"الأرشيف":', 'm(t.archivedAt?(s[t.archiveKind]||"الأرشيف")+window.XP_Z35TD(t):'],
  ['function rt(t){', 'window.XP_Z31X={reload:function(){c.at=0;I(!0)},rows:function(){return c.rows||[]},can:function(){return c.can||{}},open:function(s){N(s)},close:H};function rt(t){']
);

/* ── الاتصال ── */
var cl = null, tok0 = null;
function token() { try { var t = JSON.parse(localStorage.getItem('asayel-chat') || 'null'); return t && t.access_token; } catch (e) { return null; } }
function db() {
  var t = token();
  if (!t || !window.supabase) return null;
  if (t !== tok0) { tok0 = t; cl = window.supabase.createClient(SB, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'asayel-z35' }, global: { headers: { Authorization: 'Bearer ' + t } } }); }
  return cl;
}
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function errMsg(e) { if (!e) return 'تعذّر الحفظ'; if (/no_perm/.test(e.message)) return e.hint || 'ليست لديك صلاحية'; return e.message || 'تعذّر الاتصال · تحقق من الإنترنت'; }
function toast(t) { var u = window.XP_U || {}; if (u.toast) u.toast(t); }
function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function z31() { return window.XP_Z31X || {}; }

/* ── أزرار نافذة العاملة (تعديل / حذف / استرجاع / مرفق) ── */
function fillActs(el) {
  if (el.dataset.z35done) return;
  el.dataset.z35done = 1;
  var c = db(); if (!c) return;
  c.rpc('shelter_get', { p_slot: +el.dataset.z35slot }).then(function (r) {
    var x = r.data; if (r.error || !x) return;
    var can = x.can || {}, h = '';
    if (!x.archived) {
      if (can.edit) h += '<button type="button" class="xbt sm" data-z35="edit">✏️ تعديل البيانات</button><label class="xbt sm ghost z35up">📎 إضافة مرفق<input type="file" data-z35="file" accept="image/*,application/pdf" hidden></label>';
      if (can.admin) h += '<button type="button" class="xbt sm ghost z35del" data-z35="del">🗑 حذف السجل</button>';
    } else if (can.admin) h += '<button type="button" class="xbt sm ghost" data-z35="restore">↩ استرجاع إلى السجل الحالي</button>';
    el.innerHTML = h;
    el._row = x;
  });
}
new MutationObserver(function () {
  var els = document.querySelectorAll('.z35act[data-z35slot]:not([data-z35done])');
  for (var i = 0; i < els.length; i++) fillActs(els[i]);
}).observe(document.documentElement, { childList: true, subtree: true });

document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('[data-z35]');
  if (!b || b.dataset.z35 === 'file') return;
  var k = b.dataset.z35, act = b.closest('.z35act'), row = act && act._row;
  if (k === 'add') { ev.preventDefault(); return openForm(null); }
  if (k === 'edit' && row) { ev.preventDefault(); return openForm(row); }
  if (k === 'del' && row) { ev.preventDefault(); return del(row); }
  if (k === 'restore' && row) { ev.preventDefault(); return restore(row); }
}, true);
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.dataset && t.dataset.z35 === 'file' && t.files && t.files[0]) {
    var act = t.closest('.z35act'), row = act && act._row; if (row) upload(row, t.files[0], t);
  }
});

function after(msg) {
  closeForm(); toast(msg);
  var z = z31(); if (z.close) z.close(); if (z.reload) z.reload();
}
function del(row) {
  if (!confirm('حذف سجل ' + row.record.name + '؟ لا يمكن التراجع عن الحذف من هنا.')) return;
  db().rpc('shelter_delete', { p_slot: row.slot, p_version: row.version }).then(function (r) {
    if (r.error) return alert(errMsg(r.error));
    after('تم حذف السجل');
  });
}
function restore(row) {
  if (!confirm('استرجاع ' + row.record.name + ' إلى السجل الحالي؟')) return;
  db().rpc('shelter_restore', { p_slot: row.slot, p_version: row.version }).then(function (r) {
    if (r.error) return alert(errMsg(r.error));
    after('تم الاسترجاع إلى السجل الحالي');
  });
}
function upload(row, f, input) {
  if (f.size > 4 * 1024 * 1024) { input.value = ''; return alert('حجم المرفق أكبر من 4 ميجابايت'); }
  var c = db(), lab = input.closest('label'), name = f.name.replace(/[^\w.\-]+/g, '_').slice(-80);
  var path = row.slot + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '-' + name;
  if (lab) lab.firstChild.textContent = '⏳ جارٍ الرفع…';
  c.storage.from('shelter').upload(path, f, { contentType: f.type || 'application/octet-stream' }).then(function (u) {
    if (u.error) throw u.error;
    return c.rpc('shelter_attach', { p_slot: row.slot, p_name: f.name, p_path: path, p_type: f.type || '', p_size: f.size });
  }).then(function (r) {
    if (r && r.error) throw r.error;
    toast('تم رفع المرفق'); var z = z31(); if (z.open) z.open(row.slot);
  }).catch(function (e) { alert('تعذّر رفع المرفق: ' + errMsg(e)); if (lab) lab.firstChild.textContent = '📎 إضافة مرفق'; input.value = ''; });
}

/* ── نافذة الإضافة والتعديل ── */
var F = null; // {row, rec, can, busy, filled}
function closeForm() { var m = document.getElementById('z35m'); if (m) m.remove(); F = null; }
function openForm(row) {
  var c = db(); if (!c) return alert('سجّل الدخول باسمك أولًا');
  F = { row: row, rec: Object.assign({}, BLANK, row ? row.record : { shelter: today() }), can: (row && row.can) || null, busy: 0, filled: null };
  var z = z31(); if (z.close) z.close();
  render();
}
function offices() {
  var s = {}; (z31().rows ? z31().rows() : []).forEach(function (r) { var o = r.record && r.record.office; if (o) s[o] = 1; });
  return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
}
function inp(k, label, o) {
  o = o || {}; var v = F.rec[k]; v = v == null || (v === 0 && !o.ro) ? '' : v;
  return '<label class="z35f' + (o.wide ? ' w' : '') + '"><span>' + label + (o.req ? ' <b class="z35rq">مطلوب</b>' : '') + '</span>' +
    (o.area ? '<textarea data-k="' + k + '" rows="3" maxlength="' + (o.max || 4000) + '"' + (o.ro ? ' readonly' : '') + '>' + esc(v) + '</textarea>'
      : '<input data-k="' + k + '" type="' + (o.type || 'text') + '"' + (o.num ? ' data-num="1" min="0" step="' + (o.step || 1) + '"' : '') + (o.ltr ? ' dir="ltr"' : '') + (o.list ? ' list="' + o.list + '"' : '') + (o.ro ? ' readonly' : '') + (o.ph ? ' placeholder="' + o.ph + '"' : '') + (o.maxd ? ' max="' + today() + '"' : '') + ' value="' + esc(v) + '">') +
    (o.note ? '<small>' + o.note + '</small>' : '') + '</label>';
}
function chk(k, label) { return '<label class="z35c"><input type="checkbox" data-k="' + k + '"' + (F.rec[k] ? ' checked' : '') + '><span>' + label + '</span></label>'; }
function radios(k, opts, cls) {
  return '<div class="z35r ' + (cls || '') + '">' + Object.keys(opts).map(function (v) {
    return '<label class="z35c' + (F.rec[k] === v ? ' on' : '') + '"><input type="radio" name="z35' + k + '" data-k="' + k + '" value="' + v + '"' + (F.rec[k] === v ? ' checked' : '') + '><span>' + opts[v] + '</span></label>';
  }).join('') + '</div>';
}
function warranty(r) {
  if (!r.arrival) return 'أدخل تاريخ الدخول';
  var end = new Date(Date.parse(r.arrival) + 90 * 864e5).toISOString().slice(0, 10), t = today();
  var left = Math.max(0, Math.round((Date.parse(end) - Date.parse(t)) / 864e5));
  return (t <= end ? 'داخل الضمان · متبقي ' + left + ' يوم' : 'خارج الضمان') + ' · آخر يوم ' + A(end);
}
/* لون العاملة في السجل: نفس قاعدة جدول الإيواء (z31): التذكرة أولًا، ثم الحالة، ثم الضمان */
var TONE = { wants_transfer: 'purple', transfer: 'yellow', exit: 'gray', returned: 'brown' };
var TNAME = { red: 'داخل الضمان', green: 'خارج الضمان', blue: 'تذكرة سفر', yellow: 'تحت إجراءات النقل', purple: 'ترغب في تجربة النقل', gray: 'خروج من المملكة', brown: 'للإصلاح والعودة', none: 'يظهر اللون بعد إدخال تاريخ الدخول' };
function wTone(r) { return !r.arrival ? 'none' : today() <= new Date(Date.parse(r.arrival) + 90 * 864e5).toISOString().slice(0, 10) ? 'red' : 'green'; }
function tone(r) { return r.ticket ? 'blue' : TONE[r.status] || wTone(r); }
function paintTone() {
  var t = tone(F.rec), w = wTone(F.rec), x = document.querySelector('#z35m .z35box'); if (!x) return;
  x.dataset.t = t;
  x.querySelector('.z35tone b').textContent = TNAME[t];
  var c = document.getElementById('z35w'); c.textContent = warranty(F.rec); c.dataset.t = w;
  var d = x.querySelector('.z35st [data-v=shelter]'); if (d) d.dataset.t = w === 'none' ? 'navy' : w;
}
function sec(n, title, body) { return '<section class="z35s"><h3><i>' + n + '</i>' + title + '</h3>' + body + '</section>'; }
function g4(x) { return '<div class="z35g c4">' + x + '</div>'; }
function g(x) { return '<div class="z35g">' + x + '</div>'; }
function render() {
  var r = F.rec, edit = !!F.row, admin = F.row ? F.row.can && F.row.can.admin : !!(z31().can && z31().can().admin);
  var travel = r.ticket || r.finalExit || r.ticketDate || r.ticketDetails;
  var status = '<div class="z35r z35st" role="radiogroup" aria-label="الحالة الحالية">' + Object.keys(ST).map(function (v) {
    return '<label class="z35c' + (r.status === v ? ' on' : '') + '" data-v="' + v + '" data-t="' + (TONE[v] || 'navy') + '"><input type="radio" name="z35status" data-k="status" value="' + v + '"' + (r.status === v ? ' checked' : '') + '><span>' + ST[v] + '</span></label>';
  }).join('') + '</div>' +
    (r.status === 'transfer' ? '<div class="z35sub" data-t="yellow"><h4>تفاصيل النقل والتجربة</h4>' + g(
      inp('newSponsorName', 'اسم الكفيل الجديد') + inp('newSponsorIdentity', 'رقم هوية الكفيل الجديد', { ltr: 1 }) + inp('newSponsorPhone', 'جوال الكفيل الجديد', { ltr: 1, type: 'tel' }) +
      inp('transferDate', 'تاريخ الخروج للكفيل الجديد', { type: 'date' }) + inp('trialDays', 'مدة فترة التجربة بالأيام', { type: 'number', num: 1 }) +
      inp('transferCost', 'تكلفة النقل (ريال)', { type: 'number', num: 1 }) + inp('transferDeposit', 'مقدم النقل (ريال)', { type: 'number', num: 1 }) +
      '<p class="z35calc" id="z35rem">الباقي: ' + ((+r.transferCost || 0) - (+r.transferDeposit || 0)) + ' ريال</p>' +
      chk('transferCompleted', 'تم النقل — نقل العاملة إلى أرشيف «تم النقل» عند الحفظ') + (r.transferCompleted || r.transferCompletedDate ? inp('transferCompletedDate', 'تاريخ النقل', { type: 'date' }) : '')) + '</div>' : '') +
    (r.status === 'returned' ? '<div class="z35sub" data-t="brown">' + chk('returnCompleted', 'تم الإصلاح والعودة إلى الكفيل — نقل إلى الأرشيف عند الحفظ') + '</div>' : '') +
    (edit && F.row.record.status === 'transfer' && r.status !== 'transfer' && !r.transferCompleted ? '<p class="z35te">عند الحفظ تُلغى تجربة النقل، وتبقى العاملة في تقرير النقل بسطر «تحولت بتاريخ اليوم إلى «' + esc(ST[r.status]) + '»».</p>' : '');
  var h = '<div class="z31box wide z35box" role="dialog" aria-modal="true" aria-label="' + (edit ? 'تعديل بيانات العاملة' : 'إضافة عاملة') + '" dir="rtl">' +
    '<header class="z35hd"><h2>' + (edit ? 'تعديل بيانات العاملة' : 'إضافة عاملة') + '</h2><p class="z35tone"><span>لونها في السجل</span><b></b></p><button type="button" class="z35x" data-z35x="1" aria-label="إغلاق">✕</button></header>' +
    '<div class="z35bd">' + (r.trialEnd ? '<p class="z35te">' + esc(window.XP_Z35TE(r.trialEnd)) + '</p>' : '') +
    sec(1, 'رقم الجواز', '<div class="z35pass">' + inp('passport', edit ? 'الرقم الموحد للعاملة' : 'ابدأ من هنا: هو الرقم الموحد للعاملة', { req: 1, ltr: 1 }) + '<p class="z35pp" id="z35pp" role="status">' + (edit ? '' : 'اكتب رقم الجواز، وإن كان لها زيارة سابقة تُعبّأ بياناتها تلقائيًا.') + '</p></div>') +
    sec(2, 'بيانات العاملة', g4(inp('name', 'اسم العاملة', { req: 1 }) + inp('nationality', 'الجنسية') + inp('border', 'رقم الحدود أو رقم الإقامة', { ltr: 1 }) + inp('residencyExpiry', 'تاريخ انتهاء الإقامة (هجري)', { ltr: 1, ph: '1448/06/15' }))) +
    sec(3, 'الكفيل والمكتب', g(inp('sponsor', 'اسم الكفيل') + inp('identity', 'رقم هوية الكفيل', { ltr: 1 }) + inp('phone', 'جوال الكفيل', { ltr: 1, type: 'tel' }) + inp('office', 'اسم المكتب', { list: 'z35ofl' }) + inp('officeNumber', 'رقم الصف بالمكتب')) +
      '<datalist id="z35ofl">' + offices().map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>') +
    sec(4, 'الدخول والضمان', g(inp('arrival', 'تاريخ دخول المملكة', { type: 'date', maxd: 1 }) + inp('shelter', 'تاريخ الإيواء', { type: 'date', maxd: 1 }) + inp('visits', 'كم مرة جاءت للمكتب بمشكلة؟', { type: 'number', num: 1 }) +
      '<p class="z35calc w" id="z35w"></p>' + inp('reason', 'سبب الإيواء', { area: 1, wide: 1, max: 2000 }))) +
    sec(5, 'الحالة الحالية', status) +
    sec(6, 'السفر والإجراءات', '<div class="z35r"><label class="z35c' + (r.ticket ? ' on' : '') + '" data-t="blue"><input type="checkbox" data-k="ticket"' + (r.ticket ? ' checked' : '') + '><span>توجد تذكرة سفر</span></label>' + chk('finalExit', 'خروج نهائي') + chk('court', 'محكمة عمالية') + '</div>' +
      (travel ? '<div class="z35sub" data-t="blue">' + g((r.ticket ? inp('ticketValidUntil', 'آخر يوم ساري للتذكرة', { type: 'date', req: 1 }) : '') + inp('ticketDate', 'تاريخ السفر / التذكرة', { type: 'date', req: r.ticket }) + inp('ticketDetails', 'تفاصيل التذكرة', { area: 1, wide: 1, max: 1000 })) + '</div>' : '')) +
    sec(7, 'المستحقات المالية', g(inp('unpaidDays', 'أيام عمل لم تُدفع', { type: 'number', num: 1, note: 'اتركه فارغًا لتكتب المبلغ بنفسك' }) +
      inp('dues', 'أجر أيام العمل (ريال)', { type: 'number', num: 1, ro: r.unpaidDays != null, note: 'يُحسب تلقائيًا: عدد الأيام × 1000 ÷ 30' }) + inp('remainingAtSponsor', 'باقي عند الكفيل (ريال)') +
      inp('receivedAmount', 'المبلغ المستلم (ريال)', { type: 'number', num: 1, step: '0.01' }) +
      '<div class="z35f"><span>استُلم من</span>' + radios('receivedFrom', { sponsor: 'الكفيل', worker: 'العاملة' }) + '</div><div class="z35f"><span>طريقة الاستلام</span>' + radios('paymentMethod', PAY) + '</div>')) +
    sec(8, 'الملاحظات وتوجيه المدير', g(inp('notes', 'ملاحظات', { area: 1, wide: 1 }) + inp('direction', 'توجيه مدير الشركة', { area: 1, wide: 1, ro: !admin, note: admin ? '' : 'للاطلاع فقط — يكتبه من لديه صلاحية مدير الإيواء' }))) +
    '</div><footer class="z35bar"><p class="z35err" id="z35err" role="alert"></p><button type="button" class="xbt" data-z35s="1">💾 حفظ البيانات</button><button type="button" class="xbt ghost" data-z35x="1">إلغاء</button></footer></div>';
  var m = document.getElementById('z35m'), first = !m;
  if (!m) { m = document.createElement('div'); m.id = 'z35m'; m.className = 'z31ov'; document.body.appendChild(m); }
  var bd = m.querySelector('.z35bd'), sy = bd ? bd.scrollTop : 0, ae = document.activeElement, key = ae && m.contains(ae) && ae.dataset.k, val = key && ae.type === 'radio' ? ae.value : null, pos = null;
  try { pos = key ? ae.selectionStart : null; } catch (e) { }
  m.innerHTML = h; m.querySelector('.z35bd').scrollTop = sy; paintTone();
  var f = first ? (edit ? null : m.querySelector('[data-k=passport]')) : key && m.querySelector('[data-k="' + key + '"]' + (val ? '[value="' + val + '"]' : ''));
  if (f) { f.focus({ preventScroll: !first }); if (pos != null) try { f.setSelectionRange(pos, pos); } catch (e) { } }
}
function setVal(el) {
  var k = el.dataset.k, r = F.rec;
  if (el.type === 'checkbox') r[k] = el.checked;
  else if (el.type === 'radio') r[k] = el.value;
  else if (el.dataset.num) r[k] = el.value === '' ? (k === 'unpaidDays' || k === 'receivedAmount' ? null : 0) : Number(el.value);
  else r[k] = el.value;
  if (k === 'unpaidDays' && r.unpaidDays != null) r.dues = Math.ceil(r.unpaidDays * 1000 / 30);
  if (k === 'status') r.trial = r.status === 'transfer';
  if (k === 'passport' && !F.row) passportLookup();
  return k;
}
var RERENDER = { status: 1, ticket: 1, finalExit: 1, transferCompleted: 1, returnCompleted: 1, receivedFrom: 1, paymentMethod: 1 };
document.addEventListener('input', function (ev) {
  var el = ev.target; if (!F || !el.dataset || !el.dataset.k || !el.closest('#z35m')) return;
  var k = setVal(el);
  if (k === 'arrival') paintTone();
  if (el.value) el.removeAttribute('aria-invalid');
  if (k === 'transferCost' || k === 'transferDeposit') { var q = document.getElementById('z35rem'); if (q) q.textContent = 'الباقي: ' + ((+F.rec.transferCost || 0) - (+F.rec.transferDeposit || 0)) + ' ريال'; }
  if (k === 'unpaidDays') { var d = document.querySelector('#z35m [data-k="dues"]'); if (d) { d.value = F.rec.dues; d.readOnly = F.rec.unpaidDays != null; } }
});
document.addEventListener('change', function (ev) {
  var el = ev.target; if (!F || !el.dataset || !el.dataset.k || !el.closest('#z35m')) return;
  var k = setVal(el); if (RERENDER[k] && (el.type === 'radio' || el.type === 'checkbox')) render();
});
document.addEventListener('click', function (ev) {
  if (!F) return;
  var t = ev.target;
  if (t.id === 'z35m' || (t.closest && t.closest('[data-z35x]'))) { if (!F.busy) closeForm(); return; }
  if (t.closest && t.closest('[data-z35s]')) save();
});
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && F && !F.busy) closeForm(); });

var ppTimer = 0;
function passportLookup() {
  clearTimeout(ppTimer);
  var pp = (F.rec.passport || '').replace(/\s+/g, '').toUpperCase(), out = document.getElementById('z35pp');
  if (out) out.textContent = '';
  if (pp.length < 5) return;
  var here = (z31().rows ? z31().rows() : []).filter(function (x) { return String((x.record || {}).passport || '').replace(/\s+/g, '').toUpperCase() === pp; })[0];
  if (out) out.classList.toggle('bad', !!here);
  if (here) { if (out) out.textContent = 'هذه العاملة موجودة الآن في الإيواء: ' + here.record.name + '. عدّل سجلها بدل إضافتها مرة ثانية.'; return; }
  ppTimer = setTimeout(function () {
    if (out) out.textContent = 'جارٍ البحث برقم الجواز في الأرشيف…';
    db().rpc('shelter_passport', { p_passport: pp }).then(function (r) {
      if (!F || F.row) return;
      var o = document.getElementById('z35pp');
      if (r.error) { if (o) o.textContent = 'تعذّر البحث بالجواز'; return; }
      var d = r.data || {}, mt = d.match;
      if (!mt) { if (o) o.textContent = 'لا يوجد سجل مطابق في الأرشيف؛ أكمل البيانات يدويًا.'; return; }
      Object.keys(mt).forEach(function (k) { if (mt[k] && !F.rec[k]) F.rec[k] = mt[k]; });
      render();
      var o2 = document.getElementById('z35pp');
      if (o2) o2.textContent = d.source === 'transferred' ? '@ تم نقل العاملة سابقًا من الكفيل ' + (d.previousSponsor || 'غير محدد') + '، وعُبّئت بيانات الكفيل الجديد من أرشيف «تم النقل».' : 'تمت التعبئة من آخر زيارة في أرشيف الإصلاح. راجع البيانات وسجّل سبب الزيارة الجديدة.';
    });
  }, 450);
}

function save() {
  if (!F || F.busy) return;
  var e = document.getElementById('z35err'), r = Object.assign({}, F.rec);
  function need(k, t) { var i = document.querySelector('#z35m [data-k="' + k + '"]'); e.textContent = t; if (i) { i.setAttribute('aria-invalid', 'true'); i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } }
  if (!String(r.passport).trim()) return need('passport', 'أدخل رقم الجواز');
  if (!String(r.name).trim()) return need('name', 'أدخل اسم العاملة');
  if (r.shelter && !r.arrival) return need('arrival', 'أدخل تاريخ دخول المملكة');
  r.trial = r.status === 'transfer';
  F.busy = 1; e.textContent = 'جارٍ الحفظ…';
  db().rpc('shelter_save', { p_slot: F.row ? F.row.slot : 0, p_version: F.row ? F.row.version : 0, p_record: r }).then(function (res) {
    F.busy = 0;
    if (res.error) { e.textContent = errMsg(res.error); return; }
    var d = res.data || {}, alertV = d.previousVisitAlert;
    after(d.archived ? (r.transferCompleted ? 'تم نقل العاملة إلى أرشيف «تم النقل»' : 'تم حفظ العودة ونقل الزيارة إلى الأرشيف') : 'تم حفظ بيانات العاملة');
    if (alertV) alert('تنبيه: العاملة ' + alertV.name + ' لها ' + alertV.count + ' زيارة سابقة مطابقة لرقم الجواز:\n' + (alertV.visits || []).map(function (v, i) { return (i + 1) + '- ' + A(v.date) + ': ' + v.reason; }).join('\n'));
  }, function () { F.busy = 0; e.textContent = 'تعذّر الاتصال · تحقق من الإنترنت'; });
}

var css = document.createElement('style');
css.textContent = '#z35m{z-index:10000;padding:3vh 10px;overflow:hidden}#z35m [data-t=red]{--a:#B40E35;--w:#FCE4E9}#z35m [data-t=green]{--a:#12814F;--w:#E0F4E9}#z35m [data-t=blue]{--a:#0B5BD0;--w:#E4EFFD}#z35m [data-t=yellow]{--a:#7A5500;--w:#FFF3CC;--s:#F3C94A;--st:#2E2200}#z35m [data-t=purple]{--a:#6A1DB7;--w:#EFE6FB}#z35m [data-t=gray]{--a:#3B4D60;--w:#E6EBF0}#z35m [data-t=brown]{--a:#7A4528;--w:#F5E6DB}#z35m [data-t=navy]{--a:#0E2747;--w:#E7EEF8}#z35m [data-t=none]{--a:#4A5A70;--w:#EEF2F7}' +
  '.z35box{display:flex;flex-direction:column;max-height:94vh;max-height:94dvh;padding:0!important;overflow:hidden;box-sizing:border-box}.z35hd{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;padding:14px 18px;border-bottom:5px solid var(--s,var(--a));background:#fff}.z35hd h2{margin:0;color:#0E2747;font-size:22px}' +
  '.z35tone{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;color:#44546A}.z35tone b{background:var(--s,var(--a));color:var(--st,#fff);border-radius:999px;padding:4px 14px;font-size:14px}.z35x{margin-inline-start:auto;border:0;background:#EEF2F7;border-radius:50%;width:40px;height:40px;font-size:16px;cursor:pointer;color:#0E2747}' +
  '.z35bd{flex:1;min-height:0;overflow:auto;padding:14px 18px;background:#F4F7FB}.z35s{border:1px solid #D7DFEA;border-radius:12px;padding:14px 16px;margin:0 0 12px;background:#fff}' +
  '.z35s h3{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:17px;color:#0E2747}.z35s h3 i{font-style:normal;flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#0E2747;color:#fff;font-size:14px}.z35g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px;align-items:start}' +
  '.z35g.c4{grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr))}.z35f{display:flex;flex-direction:column;gap:5px;font-size:14px;min-width:0}.z35f>span{color:#33445C;font-weight:700}.z35rq{color:#B40E35;font-size:12px;margin-inline-start:4px}.z35f.w,.z35g .w{grid-column:1/-1}' +
  '.z35f input,.z35f textarea{font:inherit;font-size:16px;border:1.5px solid #B9C6D6;border-radius:10px;padding:9px 12px;min-height:44px;background:#fff;color:#0B1F3A;width:100%;box-sizing:border-box}.z35f textarea{resize:vertical}.z35f input:focus,.z35f textarea:focus{outline:0;border-color:#1D5FA8;box-shadow:0 0 0 3px rgba(29,95,168,.2)}' +
  '.z35f input[aria-invalid]{border-color:#B40E35;background:#FFF5F6}.z35f input[readonly],.z35f textarea[readonly]{background:#EEF2F7}.z35f small{color:#55657B;font-size:12.5px}.z35f input::placeholder{color:#6A7A90}' +
  '.z35pass{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;align-items:end}.z35pass input{font-size:21px;font-weight:700;letter-spacing:1.5px;min-height:54px;border:2px solid #1D5FA8;text-transform:uppercase}' +
  '.z35r{display:flex;flex-wrap:wrap;gap:8px}.z35c{--a:#0E2747;--w:#E7EEF8;display:inline-flex;align-items:center;gap:8px;border:1.5px solid #B9C6D6;border-radius:10px;padding:8px 14px;min-height:44px;box-sizing:border-box;cursor:pointer;font-size:14.5px;font-weight:700;color:#0B1F3A;background:#fff}.z35c input{width:17px;height:17px;margin:0;accent-color:var(--a)}' +
  '.z35c[data-t]{border-color:var(--a);background:var(--w);color:var(--a)}.z35c.on{border-color:var(--a);background:var(--s,var(--a));color:var(--st,#fff)}.z35c.on input{accent-color:var(--st,#fff)}.z35c:focus-within{box-shadow:0 0 0 3px rgba(29,95,168,.35)}' +
  '.z35sub{border:1.5px solid var(--a);background:var(--w);border-radius:12px;padding:12px 14px;margin:12px 0 0}.z35sub h4{margin:0 0 10px;color:var(--a);font-size:15px}.z35sub .z35c{white-space:normal}.z35calc{background:#fff;border-radius:10px;padding:10px 12px;margin:0;font-weight:700;color:#12345A}.z35calc[data-t]{background:var(--w);color:var(--a);border:1.5px solid var(--a)}' +
  '.z35pp{margin:0;color:#1D4F8C;font-size:14px;font-weight:600;padding:6px 0}.z35pp:empty{display:none}.z35pp.bad{color:#B40E35}.z35te{background:#FFF4E5;border:1px solid #F0C27B;border-radius:9px;padding:8px 10px;margin:8px 0;color:#7A4A00;font-weight:700}' +
  '.z35bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:12px 18px;border-top:1px solid #D7DFEA;background:#fff}.z35bar .xbt{min-height:44px}.z35err{flex-basis:100%;margin:0;color:#B00020;font-weight:700}.z35err:empty{display:none}' +
  '.z35act{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.z35act:empty{display:none}.z35up{cursor:pointer}.z35del{color:#B00020}';
(document.head || document.documentElement).appendChild(css);
})();
