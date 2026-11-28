(function () {
  'use strict';

  var destination = '#/RentSoon';
  var publicRoutes = /^#\/(?:RentSoon|Rent|Rental|AvailableWorkers|Booking|MyBookings|OffersRent|RentWorkers|RentBooking)(?:[/?#]|$)/i;
  var publicPath = /^\/(?:rent|rental|offers-rent)\/?$/i;
  var rentalLabel = /(?:إيجار|ايجار|أيجار)/;

  function isRentalRoute(href) {
    return publicRoutes.test(href || '') || publicPath.test(href || '');
  }

  function updateRentalLinks() {
    var app = document.getElementById('app');
    if (!app) return;
    var home = app.querySelector('.lpg .lcta');
    if (home && (!location.hash || /^#\/(?:Landing|LandingAd)?$/.test(location.hash)) && !home.querySelector('.rent')) {
      var link = document.createElement('a');
      link.className = 'lbig rent';
      link.href = destination;
      link.innerHTML = '<b>الإيجار</b><small>قريبًا</small>';
      home.appendChild(link);
    }
    var publicArea = app.querySelector('.lpg');
    if (!publicArea) return;
    publicArea.querySelectorAll('a[href], .lmg > button, button[data-ltab="rent"]').forEach(function (element) {
      var rentalCard = element.closest('.lbig.rent, .lsv.rent, .lsl.rent');
      if (!rentalCard && !isRentalRoute(element.getAttribute('href')) && !rentalLabel.test(element.textContent)) return;
      if (element.tagName === 'A' && element.getAttribute('href') !== destination) element.setAttribute('href', destination);
      element.removeAttribute('data-to');
      element.setAttribute('data-rental-soon', '');
      if (rentalCard && element.matches('.lbig.rent')) {
        var subtitle = element.querySelector('small');
        if (subtitle && subtitle.textContent !== 'قريبًا') subtitle.textContent = 'قريبًا';
      }
    });
  }

  document.addEventListener('click', function (event) {
    var element = event.target.closest && event.target.closest('a[href], button[data-rental-soon]');
    if (!element || (!element.hasAttribute('data-rental-soon') && !isRentalRoute(element.getAttribute('href')))) return;
    if (element.tagName === 'A' && element.getAttribute('href') === destination) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    location.hash = destination;
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    var app = document.getElementById('app');
    if (!app) return;
    new MutationObserver(updateRentalLinks).observe(app, { childList: true, subtree: true });
    updateRentalLinks();
  });

  window.asayelRentalSoon = {
    matches: function () {
      return isRentalRoute(location.hash) || (!location.hash && publicPath.test(location.pathname));
    },
    render: function (app) {
      document.title = 'الإيجار · قريبًا | شركة أصايل المنصورة';
      app.innerHTML = '<main class="z28r rsoon" dir="rtl"><div class="z28rc rsoon-card">' +
        '<div class="rsoon-co">شركة أصايل المنصورة للاستقدام</div>' +
        '<div class="rsoon-ic" aria-hidden="true">🏠</div>' +
        '<h1 class="rsoon-t">خدمة الإيجار</h1>' +
        '<p class="rsoon-soon">قريبًا</p>' +
        '<a class="z28rb rsoon-b" href="/#/Landing">الرجوع للصفحة الرئيسية</a></div></main>';
      if (!document.getElementById('rsoon-css')) {
        var st = document.createElement('style'); st.id = 'rsoon-css';
        st.textContent = '.rsoon{min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;background:#0E2747}' +
          '.rsoon-card{max-width:560px;width:calc(100% - 32px);box-sizing:border-box;margin:0 auto;background:#fff;border-radius:26px;padding:40px 28px;box-shadow:0 24px 60px rgba(0,0,0,.3)}' +
          '.rsoon-card .rsoon-co{font:800 clamp(24px,4.5vw,34px) "Reem Kufi","IBM Plex Sans Arabic",Tajawal,sans-serif;color:#0E2747;line-height:1.4}' +
          '.rsoon-card .rsoon-ic{font-size:46px;margin:18px 0 4px}.rsoon-card .rsoon-t{font:800 clamp(22px,4vw,30px) Tajawal,sans-serif;color:#1D5FA8;margin:0}' +
          '.rsoon-card .rsoon-soon{font:900 clamp(64px,16vw,120px)/1.15 "Reem Kufi",Tajawal,sans-serif;color:#C8102E;margin:6px 0 26px}' +
          '.rsoon-card .rsoon-b{display:inline-block;background:#1D5FA8;color:#fff;text-decoration:none;font:700 17px Tajawal,sans-serif;border-radius:14px;padding:14px 26px}';
        document.head.appendChild(st);
      }
      document.body.style.background = '#0E2747';
    }
  };
})();
