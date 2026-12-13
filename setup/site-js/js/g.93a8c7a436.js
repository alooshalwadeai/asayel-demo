(function () {
'use strict';
/* recruitment customers report: DOB at registration, contract data (Musaned/insurance/arrival city) by permission, report + styled Excel */
var R = window.XP_RPATCH = window.XP_RPATCH || {};
(R['r.js'] = R['r.js'] || []).push(
  ['<label>رقم الجوال<input id="rgp" inputmode="numeric" maxlength="10" placeholder="05xxxxxxxx"></label>',
   '<label>رقم الجوال<input id="rgp" inputmode="numeric" maxlength="10" placeholder="05xxxxxxxx"></label>\' + (window.XP_DOBHTML ? window.XP_DOBHTML() : \'\') + \''],
  ["if (!okPw(pw)) { toast('كلمة المرور 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات'); return; }",
   "if (!okPw(pw)) { toast('كلمة المرور 8 أرقام، ولا يتكرر نفس الرقم أكثر من 4 مرات'); return; } var dob = (window.XP_DOB || function (x) { return x; })(v('rgd')); if (!dob) { toast(/^2/.test(nid) ? 'اختر تاريخ انتهاء الإقامة: اليوم والشهر والسنة' : 'اختر تاريخ الميلاد: اليوم والشهر والسنة'); return; }"],
  ["CUST = { name: n, nid: nid, ph: ph, pw: pw, visa: ''", "CUST = { name: n, nid: nid, ph: ph, pw: pw, dob: dob, visa: ''"],
  ["<span>التأشيرة <b dir=\"ltr\">' + (CUST.visa ? mid(CUST.visa) : '—') + '</b></span>", "<span>التأشيرة <b dir=\"ltr\">' + (CUST.visa ? mid(CUST.visa) : '—') + '</b></span><span>' + (/^2/.test(CUST.nid || '') ? 'انتهاء الإقامة' : 'تاريخ الميلاد') + ' <b dir=\"ltr\">' + esc(CUST.dob || '—') + '</b></span>"]
);
var DOBT = 'h', DOBV = { d: '', m: '', y: '' };
var GY = new Date().getFullYear(), HY = (function () { try { var y = parseInt(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric' }).format(new Date()), 10); if (y > 1400 && y < 1600) return y; } catch (e) { } return Math.floor((GY - 622) * 33 / 32) + 1; })();
var HM = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
var GM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function IQ() { var e = document.getElementById('rgi'); return !!(e && /^[2٢]/.test(String(e.value).trim())); }
var IQM = false;
function dobLbl() { return IQM ? 'تاريخ انتهاء الإقامة *' : 'تاريخ الميلاد *'; }
function dobSel() {
  var h = DOBT === 'h', ys = [], y0 = (h ? HY : GY) + (IQM ? 12 : 0), y1 = IQM ? (h ? HY - 1 : GY - 1) : (h ? 1340 : 1925);
  for (var y = y0; y >= y1; y--) ys.push(y);
  var o = function (v, t, cur) { return '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + t + '</option>'; };
  var dd = '<option value="">اليوم</option>'; for (var d = 1; d <= (h ? 30 : 31); d++) dd += o(d, d, DOBV.d);
  var mm = '<option value="">الشهر</option>' + (h ? HM : GM).map(function (n, i) { return o(i + 1, (i + 1) + ' · ' + n, DOBV.m); }).join('');
  var yy = '<option value="">السنة</option>' + ys.map(function (y) { return o(y, y + (h ? ' هـ' : ' م'), DOBV.y); }).join('');
  return '<select id="dobd" class="dobs" aria-label="اليوم">' + dd + '</select><select id="dobm" class="dobs" aria-label="الشهر">' + mm + '</select><select id="doby" class="dobs" aria-label="السنة">' + yy + '</select>';
}
function dobVal() { return DOBV.d && DOBV.m && DOBV.y ? DOBV.y + '-' + DOBV.m + '-' + DOBV.d : ''; }
window.XP_DOBHTML = function () {
  IQM = IQ();
  return '<div class="dobw"><span class="dobl" id="dobl">' + dobLbl() + '</span><div class="dobt" role="group" aria-label="نوع التاريخ"><button type="button" data-dobt="h" class="' + (DOBT === 'h' ? 'on' : '') + '">هجري</button><button type="button" data-dobt="g" class="' + (DOBT === 'g' ? 'on' : '') + '">ميلادي</button></div><div class="dobr" id="dobr">' + dobSel() + '</div><input type="hidden" id="rgd" value="' + dobVal() + '"></div>';
};
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-dobt]'); if (!b) return; e.preventDefault();
  if (DOBT !== b.dataset.dobt) { DOBT = b.dataset.dobt; DOBV = { d: '', m: '', y: '' }; }
  document.querySelectorAll('[data-dobt]').forEach(function (x) { x.classList.toggle('on', x === b); });
  var r = document.getElementById('dobr'); if (r) r.innerHTML = dobSel(); var h = document.getElementById('rgd'); if (h) h.value = '';
});
document.addEventListener('input', function (e) {
  if (e.target.id !== 'rgi') return; var q = IQ(); if (q === IQM) return; IQM = q; DOBV = { d: '', m: '', y: '' };
  var l = document.getElementById('dobl'); if (l) l.textContent = dobLbl();
  var r = document.getElementById('dobr'); if (r) r.innerHTML = dobSel(); var h = document.getElementById('rgd'); if (h) h.value = '';
});
document.addEventListener('change', function (e) {
  var id = e.target.id; if (id !== 'dobd' && id !== 'dobm' && id !== 'doby') return;
  DOBV[id.slice(3)] = e.target.value; var h = document.getElementById('rgd'); if (h) h.value = dobVal();
});
(function () { var st = document.createElement('style'); st.textContent = '.dobw{display:flex;flex-direction:column;gap:6px;font-size:13.5px;color:#4A5650}.dobt{display:inline-flex;align-self:flex-start;border:1.5px solid #E2D9C6;border-radius:10px;overflow:hidden}.dobt button{border:0;background:#fff;padding:7px 16px;font:600 14px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;color:#4A5650}.dobt button.on{background:#1F6B4F;color:#fff}.dobr{display:grid;grid-template-columns:.8fr 1.4fr 1fr;gap:8px}.dobr select{height:44px;border:1.5px solid #E2D9C6;border-radius:10px;padding:0 8px;font:15px "IBM Plex Sans Arabic",sans-serif;background:#fff;color:#1F2A24;min-width:0}.dobr select:focus{outline:none;border-color:#1F6B4F}'; document.head.appendChild(st); })();
window.XP_DOB = function (s) {
  s = String(s || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[\/.]/g, '-');
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (!m) return '';
  var y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  var fx = IQ() ? 15 : 0;
  if (!((y >= 1320 && y <= HY + fx) || (y >= 1900 && y <= GY + fx))) return '';
  if (y >= 1900) { var dt = new Date(y, mo - 1, d); if (dt.getMonth() !== mo - 1 || (!fx && dt > new Date())) return ''; } else if (d > 30) return '';
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
};

function init() {
  var U = window.XP_U, V = window.XP_V; if (!U || !V || !U.ACCTS) return;
  var P = U.P, ACT = U.ACT, esc = U.esc, btn = U.btn, card = U.card, chip = U.chip, drawer = U.drawer, log = U.log, CANDS = U.CANDS;
  var can = U.can || function () { return true; };
  function toast(m) { U.toast(m); }
  function rerender() { var h = window.XP_HOST || {}; if (h.reopen) h.reopen(); }
  function closeDr() { var d = document.getElementById('xdr'); if (d) d.classList.remove('show'); }
  var VS = V.VSTEPS;
  if (U.PERMS && !U.PERMS.some(function (x) { return x[0] === 'contract'; })) U.PERMS.push(['contract', 'بيانات العقد (مساند · التأمين · مدينة الوصول)']);
  if (U.PERM) U.PERM['ريم (الاستقدام)'] = Object.assign(U.PERM['ريم (الاستقدام)'] || {}, { contract: 1 });

  var INS = ['تكافل الراجحي', 'التعاونية', 'ميدغلف', 'ولاء للتأمين', 'سلامة', 'أخرى'];
  var CITY = ['NAJRAN', 'RIYADH', 'JEDDAH', 'ABHA', 'DAMMAM', 'JAZAN'];
  var CITYAR = { NAJRAN: 'نجران', RIYADH: 'الرياض', JEDDAH: 'جدة', ABHA: 'أبها', DAMMAM: 'الدمام', JAZAN: 'جازان' };
  var AGE = ['21 الى 30 سنة', '31 الى 40 سنة', '41 الى 50 سنة'];
  function ageBand(a) { return !a ? '' : a <= 30 ? AGE[0] : a <= 40 ? AGE[1] : AGE[2]; }
  function cand(name) { return CANDS.filter(function (c) { return c.n === name; })[0]; }
  function acctOf(v) { var A = U.ACCTS(); return A.filter(function (a) { return v.ph && a.ph === v.ph; })[0] || A.filter(function (a) { return a.name === v.c; })[0]; }
  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function ar(d) { if (!d) return ''; var p = String(d).split(/[-\/]/); if (p.length !== 3) return d; var y, m, dd; if (p[0].length === 4) { y = p[0]; m = +p[1]; dd = p[2]; } else { dd = p[0]; m = +p[1]; y = p[2]; } return ('0' + (+dd)).slice(-2) + '-' + MON[m - 1]; }

  /* demo contract data for the existing (sample) requests, so the report isn't empty */
  function seed(v, i) {
    if (v.k) return; var n = 30 + i * 7;
    v.k = { no: v.live ? '' : String(14000000 + n * 1371), cd: v.live ? '' : '2026-' + ('0' + (8 + (i % 3))).slice(-2) + '-' + ('0' + (3 + i)).slice(-2), ld: v.live || i % 3 ? '' : '2026-10-' + ('0' + (5 + i)).slice(-2), ins: v.live ? '' : INS[i % 3], city: v.live ? 'NAJRAN' : CITY[i % 2], rel: 'مسلمة', ty: i % 4 === 1 ? 'معاينة باسم' : 'جديدة', pp: v.live ? '' : 'E00' + (760000 + n * 131) };
    if (!v.live) { v.k.ph = '05' + String(40000000 + n * 91357).slice(0, 8); v.k.nid = '10' + String(80000000 + n * 31337).slice(0, 8); v.k.dob = (1380 + (i * 3) % 35) + '-' + ('0' + (1 + i % 12)).slice(-2) + '-' + ('0' + (5 + i % 20)).slice(-2); v.k.visa = '190' + String(8000000 + n * 2311).slice(0, 7); }
  }
  function rows() {
    return V.VISA.map(function (v, i) {
      seed(v, i); var a = acctOf(v) || {}, c = cand(v.w) || {}, k = v.k, arr = V.ARR.filter(function (x) { return x.id === v.id; })[0];
      var st = v.done ? 'تم التسليم' : VS[v.st];
      return { i: i, v: v, name: v.c, visa: a.visa || k.visa || '', nid: a.nid || k.nid || '', ph: a.ph || k.ph || '', dob: a.dob || k.dob || '', no: k.no, cd: k.cd, ld: k.ld, st: st, rel: k.rel, ty: k.ty, age: ageBand(c.age) || (v.live ? '' : AGE[i % 2]), ins: k.ins, w: v.w || '', pp: k.pp, city: k.city, sd: v.sd && v.sd !== '—' ? v.sd : '', ad: arr ? arr.d.split('·').pop().trim() : (v.st >= 8 ? '✓' : '') };
    });
  }
  var COLS = [
    ['g', 'name', 'اسم العميل'], ['g', 'visa', 'رقم التأشيرة'], ['g', 'nid', 'رقم الهوية'], ['g', 'ph', 'رقم الجوال'], ['g', 'dob', 'الميلاد / انتهاء الإقامة'], ['g', 'no', 'رقم العقد'], ['g', 'cd', 'تاريخ العقد'], ['g', 'ld', 'تاريخ الربط'],
    ['y', 'st', 'الحالة'], ['b', 'rel', 'الديانة'], ['b', 'ty', 'جديدة / معاينة'], ['b', 'age', 'السن'], ['b', 'ins', 'التأمين'], ['w', 'w', 'اسم العاملة'], ['w', 'pp', 'رقم الجواز'],
    ['d', 'city', 'Destination'], ['d', 'sd', 'STAMP DATE'], ['d', 'ad', 'تاريخ الوصول']
  ];
  var RF = { q: '', f: '' };
  function show(r, k) { if (k === 'cd') return r.cd ? ar(r.cd) : ''; if (k === 'ld') return r.ld ? ar(r.ld) : 'باقي الربط'; return r[k] || ''; }
  function filt() { return rows().filter(function (r) { if (RF.f === 'link' && r.ld) return false; if (RF.f === 'nok' && r.no) return false; if (RF.f === 'live' && !r.v.live) return false; if (RF.q && (r.name + ' ' + r.ph + ' ' + r.w + ' ' + r.no + ' ' + r.pp).indexOf(RF.q) < 0) return false; return true; }); }

  P.RecReport = { t: 'تقرير عملاء الاستقدام', r: function () {
    var L = filt(), all = rows(), ed = can('contract');
    var grp = '<tr class="rgh"><th rowspan="2" class="c0">م</th><th colspan="8" class="cg">بيانات العميل</th><th class="cy">الحالة</th><th colspan="4" class="cb">المواصفات</th><th colspan="2" class="cw">Worker data</th><th rowspan="2" class="cd">Destination</th><th rowspan="2" class="cd">STAMP DATE</th><th rowspan="2" class="cd">تاريخ الوصول</th><th rowspan="2" class="c0 noprint">تعديل</th></tr>' +
      '<tr class="rgs">' + COLS.filter(function (c) { return c[0] !== 'd'; }).map(function (c) { return '<th class="s' + c[0] + '">' + c[2] + '</th>'; }).join('') + '</tr>';
    var body = L.map(function (r, j) {
      return '<tr class="' + (j % 2 ? '' : 'ry') + '"><td class="c0">' + (361 + r.i) + '</td>' + COLS.map(function (c) {
        var x = show(r, c[1]), cls = c[1] === 'ld' && !r.ld ? 'red' : c[1] === 'city' ? 'city' : c[1] === 'sd' && x ? 'fit' : '';
        return '<td class="' + cls + '"' + (/^(visa|nid|ph|dob|no|pp|sd)$/.test(c[1]) ? ' dir="ltr"' : '') + '>' + esc(x) + '</td>';
      }).join('') + '<td class="noprint">' + (ed ? btn('✎', 'rcedit', 'data-i="' + r.i + '"', 'sm ghost') : '<span class="mut sm">🔒</span>') + '</td></tr>';
    }).join('');
    var miss = all.filter(function (r) { return !r.no; }).length, nolink = all.filter(function (r) { return !r.ld; }).length;
    return U.head('تقرير عملاء الاستقدام', 'كل بيانات العميل والعقد والعاملة في جدول واحد · التصدير Excel بنفس تنسيق شيت المكتب', U.meSel('shme') + btn('⬇ تصدير Excel', 'rcxls') + btn('🖨 طباعة', 'rcprint', '', 'ghost')) +
      U.kpis([{ l: 'طلبات الاستقدام', v: all.length }, { l: 'باقي الربط', v: nolink, tone: 'r' }, { l: 'بدون رقم عقد مساند', v: miss, tone: 'a' }, { l: 'من بوابة العملاء', v: all.filter(function (r) { return r.v.live; }).length, tone: 'g' }]) +
      (ed ? '' : '<div class="rnote">🔒 إدخال رقم العقد وشركة التأمين ومدينة الوصول لمن لديه صلاحية «بيانات العقد» · يحددها المدير</div>') +
      card('الجدول (' + L.length + ')', '<div class="xrow cbar"><input id="rcq" class="xsel" placeholder="ابحث بالاسم أو الجوال أو رقم العقد أو الجواز" value="' + esc(RF.q) + '"></div><div class="xf">' + [['', 'الكل'], ['link', 'باقي الربط'], ['nok', 'بدون رقم عقد'], ['live', 'من البوابة']].map(function (f) { return '<button type="button" class="xfc' + (RF.f === f[0] ? ' on' : '') + '" data-rcf="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<div class="rcw"><table class="rct" id="rct"><thead>' + grp + '</thead><tbody>' + (body || '<tr><td colspan="20" class="mut">لا توجد طلبات</td></tr>') + '</tbody></table></div>') +
      (U.me && U.me() === 'المدير' ? card('🔐 صلاحية بيانات العقد', '<p class="mut sm">من يقدر يدخل رقم عقد مساند وتاريخه وتاريخ الربط وشركة التأمين ومدينة الوصول</p><div class="xrow">' + (U.MEM || []).filter(function (m) { return m !== 'المدير'; }).map(function (m) { return '<label class="shck"><input type="checkbox" data-perm="contract" data-u="' + esc(m) + '"' + (can('contract', m) ? ' checked' : '') + '> ' + esc(m) + '</label>'; }).join('') + '</div>') : '');
  } };

  function sel(id, list, val, labels) { return '<select id="' + id + '" class="xsel">' + list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === val ? ' selected' : '') + '>' + esc(labels ? labels[o] + ' · ' + o : o) + '</option>'; }).join('') + '</select>'; }
  function fld(id, l, v, t, ph) { return '<label class="shfl"><span>' + l + '</span><input id="' + id + '" type="' + (t || 'text') + '" value="' + esc(v || '') + '"' + (ph ? ' placeholder="' + ph + '"' : '') + ' dir="ltr"></label>'; }
  ACT.rcedit = function (t) {
    if (!can('contract')) { toast('🔒 ليست لديك صلاحية «بيانات العقد»'); return; }
    var v = V.VISA[+t.dataset.i]; seed(v, +t.dataset.i); var k = v.k;
    drawer('بيانات العقد · ' + v.id + ' · ' + v.c, '<div class="shg">' + fld('kno', 'رقم عقد مساند', k.no, 'text', '8 أرقام') + fld('kcd', 'تاريخ العقد', k.cd, 'date') + fld('kld', 'تاريخ الربط (اتركه فاضي = باقي الربط)', k.ld, 'date') +
      '<label class="shfl"><span>شركة التأمين</span>' + sel('kins', [''].concat(INS), k.ins) + '</label><label class="shfl"><span>مدينة الوصول</span>' + sel('kcity', CITY, k.city, CITYAR) + '</label>' +
      '<label class="shfl"><span>ديانة العاملة</span>' + sel('krel', ['مسلمة', 'غير مسلمة'], k.rel) + '</label><label class="shfl"><span>نوع الطلب</span>' + sel('kty', ['جديدة', 'معاينة باسم'], k.ty) + '</label>' + fld('kpp', 'رقم جواز العاملة', k.pp) + '</div>' +
      '<div class="xrow mt">' + btn('حفظ البيانات', 'rcsave', 'data-i="' + t.dataset.i + '"') + '</div>');
  };
  ACT.rcsave = function (t) {
    if (!can('contract')) return; var v = V.VISA[+t.dataset.i], k = v.k, g = function (id) { return (document.getElementById(id) || {}).value || ''; };
    var no = g('kno').trim(); if (no && !/^\d{6,10}$/.test(no)) { toast('رقم العقد أرقام فقط'); return; }
    var b = k.no || '—'; k.no = no; k.cd = g('kcd'); k.ld = g('kld'); k.ins = g('kins'); k.city = g('kcity'); k.rel = g('krel'); k.ty = g('kty'); k.pp = g('kpp').trim().toUpperCase();
    log('تعديل', 'تقرير عملاء الاستقدام', 'بيانات عقد ' + v.id + ' · ' + v.c, b, (no || '—') + ' · ' + (k.ins || '—') + ' · ' + k.city); closeDr(); toast('تم حفظ بيانات العقد'); rerender();
  };
  ACT.rcprint = function () { window.print(); };

  /* Excel in the office sheet layout (ExcelJS loaded on demand) */
  function lib(cb) { if (window.ExcelJS) return cb(); var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'; s.onload = cb; s.onerror = function () { toast('تعذر تحميل مكتبة Excel · تأكد من الاتصال'); }; document.head.appendChild(s); }
  ACT.rcxls = function () {
    toast('جاري تجهيز ملف Excel…');
    lib(function () {
      var L = filt(), wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('عملاء الاستقدام', { views: [{ rightToLeft: false, state: 'frozen', ySplit: 2 }] });
      var W = [7, 26, 14, 14, 13, 12, 12, 13, 13, 18, 9, 13, 14, 14, 22, 14, 14, 13, 13];
      ws.columns = W.map(function (w) { return { width: w }; });
      var thin = { style: 'thin', color: { argb: 'FF000000' } }, B = { top: thin, left: thin, bottom: thin, right: thin };
      var fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: { argb: c } }; };
      function hcell(r, c, txt, bg, fc, sz) { var x = ws.getCell(r, c); x.value = txt; x.fill = fill(bg); x.font = { bold: true, size: sz || 12, color: { argb: fc || 'FF000000' }, name: 'Arial' }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; x.border = B; }
      ws.mergeCells(1, 2, 1, 9); hcell(1, 2, 'بيانات العميل', 'FF76933C', 'FFFFFFFF', 20);
      hcell(1, 10, 'الحالة', 'FFFFFF00', 'FF000000', 13);
      ws.mergeCells(1, 11, 1, 14); hcell(1, 11, 'المواصفات', 'FF4F81BD', 'FFFFFFFF', 14);
      ws.mergeCells(1, 15, 1, 16); hcell(1, 15, 'Worker data', 'FF4F81BD', 'FF000000', 20);
      [[17, 'Destination'], [18, 'STAMP DATE'], [19, 'تاريخ الوصول']].forEach(function (c) { ws.mergeCells(1, c[0], 2, c[0]); hcell(1, c[0], c[1], 'FFDCE6F1', 'FF000000', 12); });
      hcell(1, 1, '', 'FF4F6228'); hcell(2, 1, 'م', 'FF95B3D7', 'FF000000', 11);
      var sub = COLS.filter(function (c) { return c[0] !== 'd'; });
      sub.forEach(function (c, j) { hcell(2, j + 2, c[2], c[0] === 'g' ? 'FFD8E4BC' : c[0] === 'y' ? 'FFFFFF99' : 'FFB8CCE4', 'FF000000', 11); });
      ws.getRow(1).height = 30; ws.getRow(2).height = 24;
      L.forEach(function (r, j) {
        var row = ws.getRow(j + 3), yel = j % 2 === 0; row.height = 22;
        var vals = [361 + r.i].concat(COLS.map(function (c) { return show(r, c[1]); }));
        vals.forEach(function (val, ci) {
          var x = row.getCell(ci + 1), key = ci ? COLS[ci - 1][1] : 'm';
          x.value = /^(visa|nid|ph|no)$/.test(key) && /^\d+$/.test(val) ? +val : val;
          x.font = { bold: true, size: 11, name: 'Arial', color: { argb: key === 'ld' && !r.ld ? 'FFFF0000' : 'FF000000' } };
          x.alignment = { horizontal: 'center', vertical: 'middle' }; x.border = B;
          if (yel) x.fill = fill('FFFFFF00');
          if (key === 'city') { x.fill = fill(j % 2 ? 'FF000000' : 'FFFFFF00'); x.font = { bold: true, size: 11, name: 'Arial', color: { argb: j % 2 ? 'FFFFC000' : 'FFFF0000' } }; }
          if (key === 'sd' && val) { x.fill = fill('FF92D050'); }
          if (key === 'm') x.fill = fill('FFDCE6F1');
        });
      });
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.2, right: 0.2, top: 0.3, bottom: 0.3, header: 0, footer: 0 } };
      ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: 19 } };
      wb.xlsx.writeBuffer().then(function (buf) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        var d = new Date(); a.download = 'تقرير-عملاء-الاستقدام-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.xlsx';
        document.body.appendChild(a); a.click(); a.remove();
        log('تصدير', 'تقرير عملاء الاستقدام', 'تصدير Excel', '—', L.length + ' طلب'); toast('تم تصدير ' + L.length + ' طلب في ملف Excel');
      });
    });
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-rcf]'); if (t) { RF.f = t.dataset.rcf; rerender(); } });
  document.addEventListener('input', function (e) { if (e.target.id !== 'rcq') return; RF.q = e.target.value.trim(); var p = e.target.selectionStart; rerender(); var q = document.getElementById('rcq'); if (q) { q.focus(); try { q.setSelectionRange(p, p); } catch (er) { } } });

  /* contract button inside visa tracking live card */
  if (P.VisaTrack) { var vr = P.VisaTrack.r; P.VisaTrack.r = function () { var h = vr.apply(this, arguments); return h.replace(/(<div class="flv"><div class="xrow"><b>(س-\d+))/g, function (m0, m1, id) { var i = V.VISA.map(function (v) { return v.id; }).indexOf(id); return i < 0 ? m0 : '<div class="flv"><div class="fkb">' + btn('📝 بيانات العقد', 'rcedit', 'data-i="' + i + '"', 'sm ghost') + '</div><div class="xrow"><b>' + id; }); }; }

  var ci = U.NEW.indexOf('RecHolds'); if (U.NEW.indexOf('RecReport') < 0) U.NEW.splice(ci >= 0 ? ci + 1 : U.NEW.length, 0, 'RecReport');
  var st = document.createElement('style');
  st.textContent = '.rcw{overflow:auto;max-width:100%;border:1px solid #000}.rct{border-collapse:collapse;font:700 13px Arial,"IBM Plex Sans Arabic",sans-serif;white-space:nowrap;min-width:100%}.rct th,.rct td{border:1px solid #000;padding:6px 8px;text-align:center}' +
    '.rct .cg{background:#76933C;color:#fff;font-size:20px}.rct .cy{background:#FFFF00}.rct .cb{background:#4F81BD;color:#fff;font-size:16px}.rct .cw{background:#4F81BD;font-size:20px}.rct .cd{background:#DCE6F1}.rct .c0{background:#DCE6F1}.rct .sg{background:#D8E4BC}.rct .sy{background:#FFFF99}.rct .sb,.rct .sw{background:#B8CCE4}' +
    '.rct tr.ry td{background:#FFFF00}.rct td.red{color:#F00}.rct td.city{color:#F00;background:#FFFF00}.rct tr:not(.ry) td.city{background:#000;color:#FFC000}.rct td.fit{background:#92D050!important}.rct td .xbt{min-height:28px;padding:0 10px}.fkb{float:left}' +
    '@media print{.noprint,.xn,.xh .xha,.xkp,.rnote,.xf,.cbar,.rann{display:none!important}.rcw{overflow:visible;border:0}.rct{font-size:9px}@page{size:A4 landscape;margin:8mm}}';
  document.head.appendChild(st);
  try { if (document.querySelector('#xmain')) rerender(); } catch (e) { }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
