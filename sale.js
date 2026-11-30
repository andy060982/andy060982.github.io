/* Holiday sale 2026: lifetime unlocks only.
   Cyber Monday (Nov 30) 50% off, Dec 1-31 30% off, gone from Jan 1.
   Dates are Pacific time to match the App Store price schedule.
   Homepage: renders into #holiday-sale. App pages: a dismissible bottom bar.
   Test with ?saleDate=2026-12-05 */
(function () {
  var PHASES = [
    { from: '2026-11-30', to: '2026-11-30', key: 'p50', pct: 50, title: 'Cyber Monday: 50% off lifetime unlocks', ends: 'Today only' },
    { from: '2026-12-01', to: '2026-12-31', key: 'p30', pct: 30, title: 'Holiday sale: 30% off lifetime unlocks', ends: 'Through December 31' }
  ];

  var PASS = { name: 'Not Another Pass Lifetime', note: 'Unlocks every Not Another app', reg: 79.99, p50: 39.99, p30: 55.99 };

  var APPS = {
    careledger: { app: 'CareLedger', id: '6757565001', items: [{ name: 'Premium Lifetime', reg: 99.99, p50: 49.99, p30: 69.99 }] },
    pawledger: { app: 'PawLedger', id: '6757627356', items: [{ name: 'Premium Lifetime', reg: 99.99, p50: 49.99, p30: 69.99 }] },
    healko: { app: 'Healko', id: '6767744693', items: [{ name: 'Pro Lifetime', reg: 79.99, p50: 39.99, p30: 55.99 }] },
    netforge: { app: 'NetForge', id: '6767094044', items: [{ name: 'Pro Lifetime', reg: 19.99, p50: 9.99, p30: 13.99 }] },
    duse: { app: 'Duse', id: '6742254716', items: [{ name: 'Premium Lifetime', reg: 14.99, p50: 7.49, p30: 10.49 }] },
    thermotimer: { app: 'ThermoTimer', id: '6755892933', items: [{ name: 'ThermoTimer Pro', reg: 4.99, p50: 2.49, p30: 3.49 }] },
    notanotherbusinesscard: { app: 'Not Another Business Card', id: '6769153395', items: [{ name: 'Pro Lifetime', reg: 19.99, p50: 9.99, p30: 13.99 }, PASS] },
    notanothercountdown: { app: 'Not Another Countdown', id: '6757996776', items: [{ name: 'Lifetime', reg: 19.99, p50: 9.99, p30: 13.99 }, PASS] },
    'twin-calculator': { app: 'Not Another Twin Calculator', id: '6755574828', items: [{ name: 'Lifetime', reg: 19.99, p50: 9.99, p30: 13.99 }, PASS] },
    notanothertipcalculator: { app: 'Not Another Tip Calculator', id: '6769045811', items: [{ name: 'Lifetime', reg: 19.99, p50: 9.99, p30: 13.99 }, PASS] }
  };
  // Extra pages that share an app's offer.
  var ALIASES = { 'notanothercountdown-pricing': 'notanothercountdown', 'notanothercountdown-faq': 'notanothercountdown' };

  function today() {
    var override = /[?&]saleDate=(\d{4}-\d{2}-\d{2})/.exec(location.search);
    if (override) return override[1];
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  var day = today();
  var phase = null;
  for (var i = 0; i < PHASES.length; i++) {
    if (day >= PHASES[i].from && day <= PHASES[i].to) phase = PHASES[i];
  }
  if (!phase) return;

  function money(n) { return '$' + n.toFixed(2); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function storeURL(id) { return 'https://apps.apple.com/app/id' + id; }
  var FINE = 'US prices shown; other regions get the same discount in local currency. Subscriptions are not included.';

  function addStyle(css) {
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }

  // Homepage section
  var host = document.getElementById('holiday-sale');
  if (host) {
    addStyle(
      '.sale-wrap{border:1px solid rgba(255,184,0,.45);border-radius:var(--radius,16px);padding:24px;margin-top:8px;background:linear-gradient(180deg,rgba(255,184,0,.10),var(--card-bg,transparent))}' +
      '.sale-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}' +
      '.sale-head h2{font-size:24px;font-weight:700}' +
      '.sale-ends{font-size:13px;font-weight:700;color:#b77900;background:rgba(255,184,0,.18);padding:4px 10px;border-radius:999px}' +
      '.sale-sub{color:var(--muted);font-size:14px;margin-bottom:18px}' +
      '.sale-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}' +
      '.sale-item{display:block;text-decoration:none;color:inherit;background:var(--card-bg);border:1px solid var(--line);border-radius:12px;padding:14px;transition:transform .2s}' +
      '.sale-item:hover{transform:translateY(-2px)}' +
      '.sale-item h3{font-size:15px;font-weight:600}' +
      '.sale-item .what{font-size:12px;color:var(--muted)}' +
      '.sale-item .prices{margin-top:8px;display:flex;align-items:baseline;gap:8px}' +
      '.sale-item .was{color:var(--muted);text-decoration:line-through;font-size:13px}' +
      '.sale-item .now{font-size:20px;font-weight:700}' +
      '.sale-fine{color:var(--muted);font-size:12px;margin-top:14px}' +
      '[data-theme="light"] .sale-ends{color:#8a5a00}'
    );
    var order = ['careledger', 'pawledger', 'healko', 'netforge', 'duse', 'thermotimer', 'notanotherbusinesscard', 'notanothercountdown', 'twin-calculator', 'notanothertipcalculator'];
    var cards = order.map(function (k) {
      var a = APPS[k], it = a.items[0];
      return '<a class="sale-item" href="' + storeURL(a.id) + '" target="_blank" rel="noopener">' +
        '<h3>' + esc(a.app) + '</h3><div class="what">' + esc(it.name) + '</div>' +
        '<div class="prices"><span class="now">' + money(it[phase.key]) + '</span><span class="was">' + money(it.reg) + '</span></div></a>';
    });
    cards.push('<a class="sale-item" href="apps/notanotherpass.html">' +
      '<h3>' + esc(PASS.name) + '</h3><div class="what">' + esc(PASS.note) + '</div>' +
      '<div class="prices"><span class="now">' + money(PASS[phase.key]) + '</span><span class="was">' + money(PASS.reg) + '</span></div></a>');
    host.innerHTML =
      '<div class="sale-wrap"><div class="sale-head"><h2>' + esc(phase.title) + '</h2><span class="sale-ends">' + esc(phase.ends) + '</span></div>' +
      '<p class="sale-sub">Pay once, keep it forever. Every lifetime unlock in my apps is ' + phase.pct + '% off.</p>' +
      '<div class="sale-grid">' + cards.join('') + '</div>' +
      '<p class="sale-fine">' + FINE + '</p></div>';
    host.hidden = false;
    return;
  }

  // App page bottom bar
  var page = location.pathname.split('/').pop().replace(/\.html$/, '');
  var key = ALIASES[page] || page;
  var offer = page === 'notanotherpass'
    ? { app: 'Not Another Pass', id: null, items: [PASS] }
    : APPS[key];
  if (!offer) return;

  var dismissKey = 'saleBarDismissed-' + phase.key;
  try { if (sessionStorage.getItem(dismissKey)) return; } catch (e) {}

  addStyle(
    '.sale-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2000;width:min(680px,calc(100% - 32px));' +
    'display:flex;align-items:center;gap:12px;padding:12px 14px 12px 16px;border-radius:14px;background:#141a29;color:#f4f6fb;' +
    'border:1px solid rgba(255,184,0,.55);box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.sale-bar .badge{flex:none;background:#ffb800;color:#1a1300;font-weight:800;font-size:12px;padding:4px 8px;border-radius:999px}' +
    '.sale-bar .txt{flex:1;min-width:0}' +
    '.sale-bar .txt b{font-weight:700}' +
    '.sale-bar .txt s{color:#a7b0c2}' +
    '.sale-bar .txt small{display:block;color:#a7b0c2;font-size:11px}' +
    '.sale-bar a.get{flex:none;background:#ffb800;color:#1a1300;font-weight:700;text-decoration:none;padding:8px 12px;border-radius:10px}' +
    '.sale-bar button{flex:none;background:none;border:0;color:#a7b0c2;font-size:20px;line-height:1;cursor:pointer;padding:4px}' +
    '@media(max-width:520px){.sale-bar{flex-wrap:wrap;gap:8px 10px}.sale-bar .txt{flex-basis:calc(100% - 70px)}.sale-bar .fine{display:none}.sale-bar a.get{margin-left:auto}}'
  );

  var lines = offer.items.map(function (it) {
    return esc(it.name) + ' <b>' + money(it[phase.key]) + '</b> <s>' + money(it.reg) + '</s>';
  }).join(' &middot; ');

  var bar = document.createElement('aside');
  bar.className = 'sale-bar';
  bar.setAttribute('aria-label', 'Sale');
  bar.innerHTML =
    '<span class="badge">-' + phase.pct + '%</span>' +
    '<div class="txt">' + lines + '<small>' + esc(phase.ends) + '.<span class="fine"> ' + FINE + '</span></small></div>' +
    (offer.id ? '<a class="get" href="' + storeURL(offer.id) + '" target="_blank" rel="noopener">Get it</a>' : '') +
    '<button type="button" aria-label="Dismiss sale banner">&times;</button>';
  bar.querySelector('button').addEventListener('click', function () {
    bar.remove();
    try { sessionStorage.setItem(dismissKey, '1'); } catch (e) {}
  });
  document.body.appendChild(bar);
})();
