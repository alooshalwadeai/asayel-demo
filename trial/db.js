/* trial/db.js · يُحمَّل في الموقع التجريبي فقط (asail-almansora) بعد مكتبة Supabase.
   يحوّل كل اتصال بقاعدة البيانات الأساسية إلى قاعدة التجربة المستقلة (asayel-saas-staging)
   حتى لا يلمس الموقع التجريبي بيانات الموقع الأساسي أبدًا.
   ملفات الكود المنشورة في التخزين العام (site/js) تبقى تُقرأ من الأساسي لأنها قراءة فقط. */
(function () {
  'use strict';
  var P = 'https://rmhkmutxptwdvcorcfyy.supabase.co', T = 'https://injumfjfjchpshtuepqe.supabase.co';
  var PK = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9', TK = 'sb_publishable_yks4e0oOz1KQnD9pkVltAw_Ekge7ZQ2';
  var KEEP = P + '/storage/v1/object/public/site/';
  window.XP_TRIAL_DB = T;
  function url(u) { return typeof u === 'string' && u.indexOf(P) === 0 && u.indexOf(KEEP) !== 0 ? T + u.slice(P.length) : u; }
  function key(v) { return v === PK ? TK : v === 'Bearer ' + PK ? 'Bearer ' + TK : v; }
  function heads(h) {
    if (!h) return h;
    if (typeof Headers !== 'undefined' && h instanceof Headers) { ['apikey', 'Authorization'].forEach(function (k) { if (h.has(k)) h.set(k, key(h.get(k))); }); return h; }
    if (Array.isArray(h)) return h.map(function (p) { return [p[0], key(p[1])]; });
    var o = {}; Object.keys(h).forEach(function (k) { o[k] = key(h[k]); }); return o;
  }
  var of = window.fetch;
  if (of && !of.__trial) {
    var nf = function (i, o) {
      if (typeof i === 'string') i = url(i);
      else if (i && typeof i.url === 'string' && url(i.url) !== i.url) i = new Request(url(i.url), i);
      if (o && o.headers) { o = Object.assign({}, o); o.headers = heads(o.headers); }
      return of.call(this, i, o);
    };
    nf.__trial = 1; window.fetch = nf;
  }
  var X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (X && !X.__trial) {
    var oo = X.open, sh = X.setRequestHeader;
    X.open = function (m, u) { var a = Array.prototype.slice.call(arguments); a[1] = url(u); return oo.apply(this, a); };
    X.setRequestHeader = function (k, v) { return sh.call(this, k, /^(apikey|authorization)$/i.test(k) ? key(v) : v); };
    X.__trial = 1;
  }
  function hook() {
    var s = window.supabase; if (!s || !s.createClient || s.__trial) return !!(s && s.__trial);
    var oc = s.createClient;
    s.createClient = function (u, k, o) { return oc.call(this, url(u), key(k), o); };
    s.__trial = 1; return true;
  }
  if (!hook()) { var n = 0, t = setInterval(function () { if (hook() || ++n > 200) clearInterval(t); }, 25); }
})();
