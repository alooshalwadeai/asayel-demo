(function () {
'use strict';
/* z35 · الإيواء من برنامجنا بدل Floot (قرار علي 13/12/2026 بعد انتهاء رصيد Floot).
   - يعدّل z31 قبل تحميله (XP_MPATCH): إزالة شريط الربط مع Floot، زر «إضافة عاملة»، أزرار التعديل في نافذة العاملة،
     وسطر «انتهت تجربة النقل: تحولت بتاريخ … إلى …» في السجل والتقارير.
   - نافذة الإضافة والتعديل بنفس حقول برنامج الإيواء، وتحفظ عبر shelter_save (القاعدة تتحقق من كل شيء).
   يجب تحميله قبل z31 في p.js. */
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

/* ── تعديل z31 قبل تحميله ── */
var MP = window.XP_MPATCH = window.XP_MPATCH || {};
(MP.z31 = MP.z31 || []).push(
  ['\'<div class="z31sync"><span>🔗 مربوط ببرنامج الإيواء (Floot) · يصل الجديد كل ساعة</span><span>آخر تحديث: <b>\'+m(c.sync?k(c.sync):"—")+\'</b></span><span class="z31mut">الإضافة والتعديل من برنامج الإيواء</span><a class="xbt sm ghost" href="\'+n+\'" target="_blank" rel="noopener">فتح برنامج الإيواء ↗</a></div>\'',
   '\'<div class="z31sync"><span>الإضافة والتعديل من هنا مباشرة</span>\'+(c.can&&c.can.edit?\'<button type="button" class="xbt sm" data-z35="add">➕ إضافة عاملة</button>\':"")+\'</div>\''],
  ['(t.archiveKind?\'<span class="z31ak">\'+m(s[t.archiveKind]||"الأرشيف")+"</span>":"")+"</div>"',
   '(t.archiveKind?\'<span class="z31ak">\'+m(s[t.archiveKind]||"الأرشيف")+"</span>":"")+"</div>"+(e.trialEnd?\'<p class="z35te">\'+m(window.XP_Z35TE(e.trialEnd))+"</p>":"")+\'<div class="z35act" data-z35slot="\'+t.slot+\'"></div>\''],
  ['<td><span class="z31st">\'+m(a[r.status]||"—")+"</span>',
   '<td><span class="z31st">\'+m(a[r.status]||"—")+"</span>"+(r.trialEnd?"<small>"+m(window.XP_Z35TE(r.trialEnd))+"</small>":"")+"'],
  ['a[n.status]||"",_(n.dues)', '(a[n.status]||"")+(n.trialEnd?" · "+window.XP_Z35TE(n.trialEnd):""),_(n.dues)'],
  ['["الحالة",a[e.status]]', '["الحالة",(a[e.status]||"")+(e.trialEnd?" · "+window.XP_Z35TE(e.trialEnd):"")]'],
  ['["trial","تحت إجراءات النقل"]', '["trial","تحت إجراءات النقل وتجارب النقل المنتهية"]'],
  ['case"trial":return"transfer"===n.status;', 'case"trial":return"transfer"===n.status||!!n.trialEnd;'],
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
  o = o || {}; var v = F.rec[k]; v = v == null ? '' : v;
  return '<label class="z35f' + (o.wide ? ' w' : '') + '"><span>' + label + (o.req ? ' *' : '') + '</span>' +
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
function render() {
  var r = F.rec, edit = !!F.row, admin = F.row ? F.row.can && F.row.can.admin : !!(z31().can && z31().can().admin);
  var h = '<div class="z31box wide z35box" role="dialog" aria-modal="true" dir="rtl"><button type="button" class="z31x" data-z35x="1" aria-label="إغلاق">✕</button>' +
    '<h2>' + (edit ? 'تعديل بيانات العاملة' : 'إضافة عاملة') + '</h2>' +
    (r.trialEnd ? '<p class="z35te">' + esc(window.XP_Z35TE(r.trialEnd)) + '</p>' : '') +
    '<section class="z35s"><h3>01 · العاملة والكفيل</h3><div class="z35g">' +
    inp('name', 'اسم العاملة', { req: 1 }) + inp('nationality', 'الجنسية') + inp('passport', 'رقم الجواز — الرقم الموحد', { req: 1, ltr: 1 }) +
    '<p class="z35pp w" id="z35pp"></p>' +
    inp('sponsor', 'اسم الكفيل') + inp('identity', 'رقم الهوية', { ltr: 1 }) + inp('phone', 'جوال العميل', { ltr: 1, type: 'tel' }) +
    inp('office', 'اسم المكتب', { list: 'z35ofl' }) + inp('officeNumber', 'رقم الصف بالمكتب') + inp('border', 'رقم الحدود أو رقم الإقامة', { ltr: 1 }) +
    inp('residencyExpiry', 'تاريخ انتهاء الإقامة (هجري)', { ltr: 1, ph: '1448/06/15' }) +
    '<datalist id="z35ofl">' + offices().map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist></div></section>' +
    '<section class="z35s"><h3>02 · الإيواء والضمان</h3><div class="z35g">' +
    inp('arrival', 'تاريخ دخول المملكة', { type: 'date', maxd: 1 }) + inp('shelter', 'تاريخ الإيواء', { type: 'date', maxd: 1 }) +
    '<p class="z35calc w" id="z35w">' + warranty(r) + '</p>' + inp('reason', 'سبب الإيواء', { area: 1, wide: 1, max: 2000 }) + '</div></section>' +
    '<section class="z35s"><h3>03 · المستحقات والإجراءات</h3><div class="z35g">' +
    inp('unpaidDays', 'أيام عمل لم تُدفع', { type: 'number', num: 1, ph: 'فارغ = إدخال المبلغ يدويًا' }) +
    inp('dues', 'أجر أيام العمل (ريال)' + (r.unpaidDays == null ? ' — يدويًا' : ' — تلقائيًا'), { type: 'number', num: 1, ro: r.unpaidDays != null, note: 'عدد الأيام × 1000 ÷ 30' }) +
    inp('receivedAmount', 'المبلغ المستلم (ريال)', { type: 'number', num: 1, step: '0.01' }) +
    '<div class="z35f"><span>استلام من</span>' + radios('receivedFrom', { sponsor: 'الكفيل', worker: 'العاملة' }) + '</div>' +
    '<div class="z35f"><span>طريقة استلام المبلغ</span>' + radios('paymentMethod', PAY) + '</div>' +
    inp('remainingAtSponsor', 'باقي عند الكفيل (ريال)') + inp('visits', 'كم مرة جاءت للمكتب بمشكلة؟', { type: 'number', num: 1 }) + '</div>' +
    '<div class="z35f w"><span>الحالة الحالية</span>' + radios('status', ST, 'z35st') + '</div>' +
    (r.status === 'transfer' ? '<div class="z35sub"><h4>تفاصيل النقل والتجربة</h4><div class="z35g">' +
      inp('newSponsorName', 'اسم الكفيل الجديد') + inp('newSponsorIdentity', 'رقم هوية الكفيل الجديد', { ltr: 1 }) + inp('newSponsorPhone', 'جوال الكفيل الجديد', { ltr: 1, type: 'tel' }) +
      inp('transferDate', 'تاريخ الخروج للكفيل الجديد', { type: 'date' }) + inp('trialDays', 'مدة فترة التجربة بالأيام', { type: 'number', num: 1 }) +
      inp('transferCost', 'تكلفة النقل (ريال)', { type: 'number', num: 1 }) + inp('transferDeposit', 'مقدم النقل (ريال)', { type: 'number', num: 1 }) +
      '<p class="z35calc" id="z35rem">الباقي: ' + ((+r.transferCost || 0) - (+r.transferDeposit || 0)) + ' ريال</p>' +
      chk('transferCompleted', 'تم النقل — نقل العاملة إلى أرشيف «تم النقل» عند الحفظ') + inp('transferCompletedDate', 'تاريخ النقل', { type: 'date' }) +
      '</div></div>' : '') +
    (r.status === 'returned' ? '<div class="z35sub">' + chk('returnCompleted', 'تم الإصلاح والعودة إلى الكفيل — نقل إلى الأرشيف عند الحفظ') + '</div>' : '') +
    (edit && F.row.record.status === 'transfer' && r.status !== 'transfer' && !r.transferCompleted ? '<p class="z35te">عند الحفظ تُلغى تجربة النقل، وتبقى العاملة في تقرير النقل بسطر «تحولت بتاريخ اليوم إلى «' + esc(ST[r.status]) + '»».</p>' : '') +
    '<div class="z35r">' + chk('finalExit', 'خروج نهائي') + chk('court', 'محكمة عمالية') + chk('ticket', 'توجد تذكرة سفر') + '</div><div class="z35g">' +
    (r.ticket ? inp('ticketValidUntil', 'آخر يوم ساري للتذكرة', { type: 'date' }) : '') + inp('ticketDate', 'تاريخ السفر / التذكرة', { type: 'date' }) +
    inp('ticketDetails', 'تفاصيل التذكرة', { area: 1, wide: 1, max: 1000 }) + inp('notes', 'ملاحظات', { area: 1, wide: 1 }) +
    inp('direction', 'توجيه مدير الشركة', { area: 1, wide: 1, ro: !admin, note: admin ? '' : 'للاطلاع فقط — يكتبه من لديه صلاحية مدير الإيواء' }) + '</div></section>' +
    '<p class="z35err" id="z35err" role="alert"></p><div class="z35bar"><button type="button" class="xbt" data-z35s="1">💾 حفظ البيانات</button><button type="button" class="xbt ghost" data-z35x="1">إلغاء</button></div></div>';
  var m = document.getElementById('z35m');
  if (!m) { m = document.createElement('div'); m.id = 'z35m'; m.className = 'z31ov'; document.body.appendChild(m); }
  var sy = m.scrollTop;
  m.innerHTML = h; m.scrollTop = sy;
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
var RERENDER = { status: 1, ticket: 1, transferCompleted: 1, returnCompleted: 1, receivedFrom: 1, paymentMethod: 1 };
document.addEventListener('input', function (ev) {
  var el = ev.target; if (!F || !el.dataset || !el.dataset.k || !el.closest('#z35m')) return;
  var k = setVal(el);
  if (k === 'arrival') { var w = document.getElementById('z35w'); if (w) w.textContent = warranty(F.rec); }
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
  if (!String(r.name).trim()) return e.textContent = 'أدخل اسم العاملة';
  if (!String(r.passport).trim()) return e.textContent = 'أدخل رقم الجواز';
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
css.textContent = '#z35m{z-index:10000}.z35box h2{margin:0 0 12px;color:#12345A}.z35s{border:1px solid #D7DFEA;border-radius:12px;padding:10px 12px;margin:0 0 10px}' +
  '.z35s h3{margin:0 0 8px;font-size:15px;color:#1D5FA8}.z35g{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px 14px}' +
  '.z35f{display:flex;flex-direction:column;gap:4px;font-size:13px}.z35f>span{color:#44546A;font-weight:700}.z35f.w,.z35g .w{grid-column:1/-1}' +
  '.z35f input,.z35f textarea{font:inherit;border:1px solid #C9D4E3;border-radius:9px;padding:8px 10px;background:#fff;width:100%;box-sizing:border-box}' +
  '.z35f input[readonly],.z35f textarea[readonly]{background:#F3F6FA}.z35f small{color:#6A7A90}' +
  '.z35r{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.z35c{display:inline-flex;align-items:center;gap:6px;border:1px solid #D7DFEA;border-radius:9px;padding:7px 10px;cursor:pointer;font-size:13px}' +
  '.z35c.on{border-color:#1D5FA8;background:#EEF5FF}.z35st .z35c{font-weight:700}.z35sub{border:1px dashed #E0B84D;background:#FFFBEF;border-radius:12px;padding:10px 12px;margin:8px 0}' +
  '.z35sub h4{margin:0 0 8px;color:#7A5A00}.z35calc{background:#F3F6FA;border-radius:9px;padding:8px 10px;margin:0;font-weight:700;color:#12345A}' +
  '.z35pp{margin:0;color:#1D5FA8;font-size:13px}.z35pp:empty{display:none}.z35te{background:#FFF4E5;border:1px solid #F0C27B;border-radius:9px;padding:8px 10px;margin:6px 0;color:#7A4A00;font-weight:700}' +
  '.z35err{color:#B00020;font-weight:700;min-height:1em}.z35bar{display:flex;gap:8px;flex-wrap:wrap;position:sticky;bottom:-20px;background:#fff;padding:10px 0}' +
  '.z35act{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.z35act:empty{display:none}.z35up{cursor:pointer}.z35del{color:#B00020}';
(document.head || document.documentElement).appendChild(css);
})();
