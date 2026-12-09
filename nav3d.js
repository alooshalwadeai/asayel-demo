/* nav3d.js — يحدد مكانك في القائمة الجانبية (طلب علي · 09/12/2026)
 * يفتح القسم الذي فيه الصفحة الحالية ويعلّمه بالصنف xgon،
 * ويضع شريط «أنت هنا» أعلى القائمة. الشكل في nav3d.css. */
(function () {
  'use strict';
  if (window.XP_NAV3D) return; window.XP_NAV3D = 1;

  var lastKey = '';

  function mark() {
    var navs = document.querySelectorAll('nav.xn');
    for (var i = 0; i < navs.length; i++) markNav(navs[i]);
  }

  function markNav(nav) {
    var on = nav.querySelector('a.on');
    var grp = on && on.closest('details.xg');
    var olds = nav.querySelectorAll('details.xg.xgon');
    for (var i = 0; i < olds.length; i++) if (olds[i] !== grp) olds[i].classList.remove('xgon');
    if (grp) {
      if (!grp.classList.contains('xgon')) grp.classList.add('xgon');
      if (!grp.open) grp.open = true;
    }

    var page = on ? on.textContent.replace(/\s+/g, ' ').trim() : '';
    var sec = grp ? (grp.getAttribute('data-g') || '').trim() : '';
    var here = nav.querySelector('.xhere');
    if (!page) { if (here) here.remove(); return; }
    var html = '📍 <span>أنت هنا: ' + (sec ? esc(sec) + ' ‹ ' : '') + '<b>' + esc(page) + '</b></span>';
    if (!here) {
      here = document.createElement('div');
      here.className = 'xhere';
      here.setAttribute('role', 'status');
      var anchor = nav.querySelector('.z23b') || nav.querySelector('.xbr');
      if (anchor && anchor.parentNode === nav) anchor.insertAdjacentElement('afterend', here);
      else nav.insertBefore(here, nav.firstChild);
    }
    if (here.innerHTML !== html) here.innerHTML = html;

    var key = location.hash + '|' + page;
    if (key !== lastKey) {
      lastKey = key;
      try { on.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  var queued = false;
  function soon() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; mark(); });
  }

  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var t = list[i].target;
      if (t.closest && t.closest('.xhere')) continue;
      soon(); return;
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', soon);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
})();
