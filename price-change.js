/* Price changes on 2027-01-01 (Pacific time, matching the App Store schedule).
   Before: [data-price-notice] stays visible and prices show today's values.
   From Jan 1: notices hide and any element with data-after-text switches to it.
   Test with ?priceDate=2027-01-02 */
(function () {
  var CHANGE = '2027-01-01';
  var override = /[?&]priceDate=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  var day;
  if (override) {
    day = override[1];
  } else {
    try {
      day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) {
      day = new Date().toISOString().slice(0, 10);
    }
  }
  if (day < CHANGE) return;
  var notices = document.querySelectorAll('[data-price-notice]');
  for (var i = 0; i < notices.length; i++) notices[i].hidden = true;
  var swaps = document.querySelectorAll('[data-after-text]');
  for (var j = 0; j < swaps.length; j++) swaps[j].textContent = swaps[j].getAttribute('data-after-text');
})();
