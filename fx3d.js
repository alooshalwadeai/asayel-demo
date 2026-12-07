/* fx3d.js — واجهة ثلاثية الأبعاد للصفحة الرئيسية (طلب علي · ديسمبر 2026)
 *  1) كرة أرضية تفاعلية مكان الخريطة المسطّحة: القارات نقاط حقيقية (world-atlas 110m)،
 *     ومسارات ضوئية من كل دولة استقدام إلى نجران. تُسحب بالإصبع أو الفأرة.
 *  2) أيقونات SVG موحّدة في بلاطات بارزة بدل الإيموجي (تختلف من جهاز لآخر).
 *  3) ميلان ثلاثي الأبعاد لبطاقتي الخدمات مع حركة المؤشر (الأجهزة ذات الفأرة فقط).
 *  يحترم «تقليل الحركة»، ويتوقف الرسم عند خروج الكرة من الشاشة.
 */
(function () {
  'use strict';
  if (window.XP_FX3D) return; window.XP_FX3D = 1;

  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var D2R = Math.PI / 180;

  /* ---------------------------------------------------------------- icons */
  var P = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7 .5 4.5-5c1-1 2.8-1.3 3.3-.8s.2 2.3-.8 3.3l-5 4.5.5 7L12.5 21 10 13.5z"/><path d="m6.5 17.5-2 2"/>',
    folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2.5h9A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8.5" cy="8.5" r="1.6"/>',
    coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7"/><path d="M9.5 16.3c.9.1 1.8.2 2.5.2 3 0 5.5-1.1 5.5-2.5"/><path d="M17.5 10.2c1.8.4 3 1.2 3 2.3v4c0 1.4-2.5 2.5-5.5 2.5-2 0-3.7-.5-4.7-1.2"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12"/><path d="M12 8.5C10.5 5 7 4.5 7 6.5S10 8.5 12 8.5zM12 8.5c1.5-3.5 5-4 5-2s-3 2-5 2z"/>',
    building: '<path d="M4.5 20.5V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15.5M14.5 9.5h4a1 1 0 0 1 1 1v10M3 20.5h18"/><path d="M8 8h3M8 11.5h3M8 15h3"/>',
    book: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-14c-3.5 0-6 .5-8 2z"/><path d="M12 6.5v14"/>',
    medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 10.2 6 3.5h4l2 4 2-4h4l-2.5 6.7"/><path d="m12 12 .9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    phone: '<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    chat: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3.2"/><path d="M8.8 10h6.4M12 6.8c1 .9 1.4 2 1.4 3.2s-.4 2.3-1.4 3.2c-1-.9-1.4-2-1.4-3.2s.4-2.3 1.4-3.2zM9 17h6"/>',
    car: '<path d="M4.5 16.5v-4l2-5a1.5 1.5 0 0 1 1.4-1h8.2a1.5 1.5 0 0 1 1.4 1l2 5v4"/><path d="M3.5 12.5h17v4h-17z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
    idcard: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 15.5c.6-1.4 1.7-2 3-2s2.4.6 3 2M14 10h4M14 13h3"/>',
    doc: '<path d="M6.5 3h7.5l4.5 4.5v12a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z"/><path d="M14 3v4.5h4.5M8.5 12h7M8.5 15.5h7"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    pen: '<path d="M15.5 4.5 19.5 8.5 9 19H5v-4z"/><path d="m13 7 4 4"/>',
    laptop: '<rect x="4.5" y="5" width="15" height="10.5" rx="1.5"/><path d="M2.5 19h19"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'
  };
  var EMO = {
    '🏠': 'home', '🏡': 'home', '✈': 'plane', '🗂': 'folder', '🏷': 'tag', '💰': 'coins', '🌍': 'globe', '🌐': 'globe',
    '🧭': 'compass', '📅': 'calendar', '🎁': 'gift', '🏢': 'building', '📖': 'book', '🏅': 'medal', '📞': 'phone',
    '📍': 'pin', '💬': 'chat', '🛂': 'passport', '🚗': 'car', '🪪': 'idcard', '📄': 'doc', '🛡': 'shield',
    '✍': 'pen', '💻': 'laptop', '🕘': 'clock', '⭐': 'star'
  };
  function svg(name) {
    return '<svg class="fx-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + P[name] + '</svg>';
  }
  var LEAD = /^\s*([☀-➿]|[\uD83C-\uD83E][\uDC00-\uDFFF])[️‍]?\s*/;

  function iconize(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, hits = [];
    while ((n = w.nextNode())) {
      var m = LEAD.exec(n.nodeValue);
      if (!m) continue;
      var name = EMO[m[1]];
      var pe = n.parentElement;
      if (!name || !pe || pe.closest('.fx-ic,script,style,textarea,input,.z9map')) continue;
      hits.push([n, m, name]);
    }
    hits.forEach(function (h) {
      var n = h[0], m = h[1], name = h[2], pe = n.parentElement;
      var rest = n.nodeValue.slice(m[0].length);
      var only = !rest.trim() && pe.childNodes.length === 1;
      var tmp = document.createElement('span');
      tmp.innerHTML = svg(name);
      var ic = tmp.firstChild;
      if (only) {
        pe.textContent = '';
        pe.appendChild(ic);
        pe.classList.add('fx-tile');
      } else {
        n.nodeValue = rest;
        ic.classList.add('fx-inl');
        pe.insertBefore(ic, n);
      }
    });
  }

  /* ---------------------------------------------------------------- tilt */
  // كل بطاقة خدمة تأخذ سماكة ثلاثية الأبعاد (fx-card) على كل الأجهزة؛
  // الميلان مع المؤشر وطفو الأيقونة للأجهزة ذات الفأرة فقط.
  function tilt(card) {
    if (card.__fx) return; card.__fx = 1;
    card.classList.add('fx-card');
    if (!FINE || RM) return;
    card.classList.add('fx-tilt');
    var g = document.createElement('span'); g.className = 'fx-glare'; g.setAttribute('aria-hidden', 'true'); card.appendChild(g);
    var raf = 0, tx = 0, ty = 0;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - ty) * 7).toFixed(2) + 'deg) rotateY(' + ((tx - 0.5) * 9).toFixed(2) + 'deg) translateZ(0)';
        g.style.background = 'radial-gradient(circle at ' + (tx * 100).toFixed(1) + '% ' + (ty * 100).toFixed(1) + '%, rgba(255,255,255,.16), transparent 55%)';
      });
    });
    card.addEventListener('pointerleave', function () { card.style.transform = ''; g.style.background = ''; });
  }

  /* ---------------------------------------------------------------- globe */
  var GEO = {
    'الهند': [21, 78.5], 'الفلبين': [12.5, 122], 'باكستان': [30, 69.5], 'بنغلاديش': [23.7, 90.4], 'بنجلاديش': [23.7, 90.4],
    'بوروندي': [-3.4, 29.9], 'كينيا': [0.2, 37.9], 'إثيوبيا': [9, 39.5], 'سريلانكا': [7.8, 80.7], 'أوغندا': [1.3, 32.3],
    'إندونيسيا': [-2.5, 117], 'نيبال': [28.2, 84], 'السودان': [15.5, 30.5], 'مصر': [26.5, 30], 'اليمن': [15.5, 47.5]
  };
  var HOME = { n: 'نجران', lat: 17.49, lon: 44.13 };
  var LAND_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json';
  var CACHE = 'fx3d-land-v1';

  function vec(lat, lon) { var a = lat * D2R, b = lon * D2R; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; }

  function decodeLand(topo) {
    var t = topo.transform, sx = t.scale[0], sy = t.scale[1], ox = t.translate[0], oy = t.translate[1];
    var arcs = topo.arcs.map(function (a) { var x = 0, y = 0; return a.map(function (p) { x += p[0]; y += p[1]; return [x * sx + ox, y * sy + oy]; }); });
    function ring(ids) {
      var out = [];
      ids.forEach(function (i, k) {
        var a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
        out = out.concat(k ? a.slice(1) : a);
      });
      return out;
    }
    var rings = [];
    var geoms = topo.objects.land.geometries || [topo.objects.land];
    geoms.forEach(function (g) {
      var polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
      polys.forEach(function (poly) { poly.forEach(function (r) { rings.push(ring(r)); }); });
    });
    return rings.map(function (r) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      r.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; });
      return { p: r, b: [x0, x1, y0, y1] };
    });
  }
  function inside(rings, lon, lat) {
    var c = false;
    for (var k = 0; k < rings.length; k++) {
      var R = rings[k], b = R.b;
      if (lon < b[0] || lon > b[1] || lat < b[2] || lat > b[3]) continue;
      var p = R.p;
      for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
        var xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
      }
    }
    return c;
  }
  function landDots() {
    try { var c = localStorage.getItem(CACHE); if (c) return Promise.resolve(JSON.parse(c)); } catch (e) { }
    return fetch(LAND_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (topo) {
      var rings = decodeLand(topo), out = [], step = 1.7;
      for (var lat = -58; lat <= 78; lat += step) {
        var s = step / Math.max(Math.cos(lat * D2R), 0.2);
        for (var lon = -180; lon < 180; lon += s) if (inside(rings, lon, lat)) out.push(+lat.toFixed(1), +lon.toFixed(1));
      }
      try { localStorage.setItem(CACHE, JSON.stringify(out)); } catch (e) { }
      return out;
    });
  }

  function Globe(host, labelSrc) {
    var cv = document.createElement('canvas');
    cv.className = 'fx-globe';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'كرة أرضية تُظهر الدول التي نستقدم منها ومسارات الرحلات إلى نجران');
    host.appendChild(cv);
    var hint = document.createElement('span'); hint.className = 'fx-hint'; hint.textContent = 'اسحب لتدوير الكرة'; host.appendChild(hint);
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    var yaw = -64, pitch = -14, vy = 0, drag = null, lastT = 0, t0 = performance.now(), visible = true, alive = true;
    var LAND = null, LANDV = null;
    var src = labelSrc.filter(function (n) { return GEO[n]; }).map(function (n) { return { n: n, v: vec(GEO[n][0], GEO[n][1]) }; });
    var home = vec(HOME.lat, HOME.lon);
    var arcs = src.map(function (s, i) { return { s: s, pts: arc(s.v, home), ph: i / src.length }; });

    function arc(a, b) {
      var d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), n = 48, out = [];
      for (var i = 0; i <= n; i++) {
        var t = i / n, s1 = Math.sin((1 - t) * d) / Math.sin(d), s2 = Math.sin(t * d) / Math.sin(d), h = 1 + Math.sin(Math.PI * t) * (0.06 + d * 0.12);
        out.push([(a[0] * s1 + b[0] * s2) * h, (a[1] * s1 + b[1] * s2) * h, (a[2] * s1 + b[2] * s2) * h]);
      }
      return out;
    }
    function size() {
      var r = host.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      R = Math.min(W, H) * 0.42; cx = W / 2; cy = H / 2 + H * 0.02;
    }
    // rotate a unit vector by yaw (around z) then pitch (around y); screen: x right, y up, depth = x
    function proj(v) {
      var a = yaw * D2R, b = pitch * D2R;
      var x = v[0] * Math.cos(a) - v[1] * Math.sin(a), y = v[0] * Math.sin(a) + v[1] * Math.cos(a), z = v[2];
      var x2 = x * Math.cos(b) - z * Math.sin(b), z2 = x * Math.sin(b) + z * Math.cos(b);
      return [cx + y * R, cy - z2 * R, x2];
    }
    function frame(now) {
      if (!alive) return;
      requestAnimationFrame(frame);
      if (!visible || document.hidden) { lastT = now; return; }
      var dt = Math.min(64, now - (lastT || now)); lastT = now;
      if (!drag && !RM) { vy *= 0.94; yaw += vy; yaw += (-64 + Math.sin((now - t0) / 9000) * 16 - yaw) * 0.0035 * dt / 16; pitch += (-14 - pitch) * 0.03; }
      draw(RM ? 0 : (now - t0) / 1000);
    }
    function draw(time) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // halo + sphere body
      var g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.35);
      g.addColorStop(0, 'rgba(61,139,255,.28)'); g.addColorStop(1, 'rgba(61,139,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, 7); ctx.fill();
      var s = ctx.createRadialGradient(cx + R * .35, cy - R * .45, R * .1, cx, cy, R);
      s.addColorStop(0, '#163E70'); s.addColorStop(.65, '#0A2547'); s.addColorStop(1, '#061A33');
      ctx.fillStyle = s; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(120,175,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
      // land dots
      if (LANDV) {
        var ds = Math.max(1.2, R / 150);
        for (var i = 0; i < LANDV.length; i++) {
          var q = proj(LANDV[i]); if (q[2] <= 0.02) continue;
          ctx.globalAlpha = 0.25 + q[2] * 0.7;
          ctx.fillStyle = q[2] > 0.55 ? '#7FB4FF' : '#4F8FE6';
          ctx.fillRect(q[0] - ds / 2, q[1] - ds / 2, ds, ds);
        }
        ctx.globalAlpha = 1;
      }
      // arcs
      arcs.forEach(function (A) {
        var pts = A.pts.map(proj);
        ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(242,181,68,.38)'; ctx.beginPath();
        var on = false;
        pts.forEach(function (q, i) {
          var vis = q[2] > -0.05 || Math.hypot(q[0] - cx, q[1] - cy) > R;
          if (vis) { on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); on = true; } else on = false;
        });
        ctx.stroke();
        // travelling light
        var u = ((time * 0.22 + A.ph) % 1), k = Math.floor(u * (pts.length - 1)), q = pts[k];
        if (q && (q[2] > -0.05 || Math.hypot(q[0] - cx, q[1] - cy) > R)) {
          var gl = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 9);
          gl.addColorStop(0, 'rgba(255,226,150,1)'); gl.addColorStop(1, 'rgba(242,181,68,0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, 7); ctx.fill();
        }
      });
      // source markers + labels
      ctx.font = '600 ' + Math.max(11, Math.round(R / 15)) + 'px "IBM Plex Sans Arabic", Tajawal, sans-serif';
      ctx.textAlign = 'center'; ctx.direction = 'rtl';
      src.forEach(function (S) {
        var q = proj(S.v); if (q[2] <= 0.08) return;
        ctx.globalAlpha = Math.min(1, q[2] * 1.6);
        ctx.fillStyle = '#F2B544'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.2, 0, 7); ctx.fill();
        label(S.n, q[0], q[1] - 10, false);
      });
      ctx.globalAlpha = 1;
      // home
      var h = proj(home);
      if (h[2] > 0) {
        var pr = 6 + (RM ? 0 : (Math.sin(time * 3) + 1) * 4);
        ctx.strokeStyle = 'rgba(255,205,110,.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h[0], h[1], pr + 4, 0, 7); ctx.stroke();
        ctx.fillStyle = '#FFCF6E'; ctx.beginPath(); ctx.arc(h[0], h[1], 5.5, 0, 7); ctx.fill();
        ctx.font = '700 ' + Math.max(13, Math.round(R / 11)) + 'px "IBM Plex Sans Arabic", Tajawal, sans-serif';
        label(HOME.n, h[0], h[1] + 26, true);
      }
    }
    function label(t, x, y, big) {
      var w = ctx.measureText(t).width + (big ? 20 : 12), hgt = big ? 26 : 19;
      ctx.fillStyle = big ? 'rgba(242,181,68,.95)' : 'rgba(6,26,51,.78)';
      round(x - w / 2, y - hgt + 5, w, hgt, hgt / 2); ctx.fill();
      if (!big) { ctx.strokeStyle = 'rgba(127,180,255,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = big ? '#1B1405' : '#EAF2FF'; ctx.fillText(t, x, y);
    }
    function round(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch, lx: e.clientX }; cv.setPointerCapture(e.pointerId); host.classList.add('fx-dragging'); });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      yaw = drag.yaw + (e.clientX - drag.x) * 0.35; pitch = Math.max(-50, Math.min(30, drag.pitch - (e.clientY - drag.y) * 0.25));
      vy = (e.clientX - drag.lx) * 0.35; drag.lx = e.clientX;
      if (RM) draw(0);
    });
    function up() { drag = null; host.classList.remove('fx-dragging'); }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { size(); draw(0); }) : null;
    if (ro) ro.observe(host); else window.addEventListener('resize', function () { size(); });
    size(); draw(0);
    requestAnimationFrame(frame);
    landDots().then(function (d) {
      LAND = d; LANDV = [];
      for (var i = 0; i < d.length; i += 2) LANDV.push(vec(d[i], d[i + 1]));
      host.classList.add('fx-ready');
      if (RM) draw(0);
    }).catch(function () { host.classList.add('fx-ready'); });
    return { stop: function () { alive = false; if (ro) ro.disconnect(); } };
  }

  /* ---------------------------------------------------------------- journey
   * «رحلة طلبك»: كل خطوة عملة بارزة، ومسار يتعبّأ بالذهبي خطوة خطوة.
   * أرقام الخطوات تُحذف من النص («1. اختيار العاملة» ← «اختيار العاملة») بطلب علي؛
   * الترتيب يبقى معروفًا لقارئ الشاشة لأن القائمة <ol>. */
  function journey(box) {
    if (!box || box.__fx) return; box.__fx = 1;
    var ol = box.querySelector('ol'); if (!ol) return;
    var items = [].slice.call(ol.children);
    box.classList.add('fx-jr');
    items.forEach(function (li) {
      var sp = li.querySelector('span');
      var m = sp && /^\s*\d+\s*[.\-–]\s*/.exec(sp.textContent);
      if (m) sp.textContent = sp.textContent.slice(m[0].length);
    });
    function layout() {
      var row = items.length > 1 && items.every(function (li) { return li.offsetTop === items[0].offsetTop; });
      box.classList.toggle('fx-row', row);
      if (row) {
        var a = items[0].getBoundingClientRect(), b = items[1].getBoundingClientRect();
        ol.style.setProperty('--fx-step', Math.abs(a.left - b.left).toFixed(1) + 'px');
      }
    }
    layout();
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(ol); else window.addEventListener('resize', layout);
    if (RM) { box.classList.add('fx-still'); return; }
    var cur = -1, timer = 0, seen = false;
    function step() {
      cur = cur >= items.length - 1 ? -1 : cur + 1;
      items.forEach(function (li, k) { li.classList.toggle('fx-on', k === cur); li.classList.toggle('fx-done', k < cur); });
      timer = setTimeout(step, cur === items.length - 1 ? 2600 : cur === -1 ? 500 : 1050);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting;
        if (seen && !timer) step();
        else if (!seen && timer) { clearTimeout(timer); timer = 0; }
      }, { threshold: .35 }).observe(box);
    } else step();
  }

  /* ---------------------------------------------------------------- wire-up */
  var G = null;
  function enhance() {
    var lpg = document.querySelector('.lpg');
    if (!lpg) { if (G) { G.stop(); G = null; } return; }
    var map = lpg.querySelector('.z9map');
    if (map && !map.__fx && window.HTMLCanvasElement) {
      map.__fx = 1;
      var names = [].map.call(map.querySelectorAll('.z9p b'), function (b) { return b.textContent.trim(); });
      if (!names.length) names = ['الهند', 'الفلبين', 'باكستان', 'بنغلاديش', 'بوروندي', 'كينيا', 'إثيوبيا', 'سريلانكا'];
      var host = document.createElement('div');
      host.className = 'fx-globe-wrap';
      map.parentNode.insertBefore(host, map);
      map.classList.add('fx-replaced');
      if (G) G.stop();
      G = Globe(host, names);
    }
    journey(lpg.querySelector('.z9tr'));
    iconize(lpg);
    [].forEach.call(lpg.querySelectorAll('.lsv,.z6sc'), tilt);
  }
  var pend = 0;
  function schedule() { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; try { enhance(); } catch (e) { } }); }
  function boot() {
    var app = document.getElementById('app') || document.body;
    new MutationObserver(schedule).observe(app, { childList: true, subtree: true });
    window.addEventListener('hashchange', schedule);
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
