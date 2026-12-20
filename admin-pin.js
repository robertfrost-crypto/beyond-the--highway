/* Admin PIN helper. The PIN is typed once per device and checked by the database.
   It is never written into any page or file. */
(function () {
  'use strict';
  var URL = 'https://ceipylnjdidjqidamkpw.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  var STORE = 'bth_admin_pin';
  function get() { try { return localStorage.getItem(STORE) || ''; } catch (e) { return ''; } }
  function set(p) { try { localStorage.setItem(STORE, String(p || '')); } catch (e) {} }
  function clear() { try { localStorage.removeItem(STORE); } catch (e) {} }
  function verify(p) {
    return fetch(URL + '/rest/v1/rpc/bth_pin_ok', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_pin: String(p || '') })
    }).then(function (r) { return r.ok ? r.json() : false; }).then(function (j) { return j === true; }).catch(function () { return false; });
  }
  // Fills an empty PIN field in admin calls with the PIN typed on this device.
  var _f = window.fetch;
  window.fetch = function (input, init) {
    try {
      if (init && typeof init.body === 'string' && init.body.charAt(0) === '{') {
        var u = typeof input === 'string' ? input : (input && input.url) || '';
        if (u.indexOf('/rpc/') > -1 || u.indexOf('/.netlify/functions/') > -1) {
          var o = JSON.parse(init.body), ch = false;
          if (o.p_pin === '') { o.p_pin = get(); ch = true; }
          if (o.pin === '') { o.pin = get(); ch = true; }
          if (ch) init = Object.assign({}, init, { body: JSON.stringify(o) });
        }
      }
    } catch (e) {}
    return _f.call(this, input, init);
  };
  // Asks for the PIN if this device does not have a good one yet. Resolves true or false.
  function ensure() {
    var have = get();
    return (have ? verify(have) : Promise.resolve(false)).then(function (ok) {
      if (ok) return true;
      var typed = window.prompt('Admin PIN:');
      if (!typed) return false;
      return verify(typed.trim()).then(function (good) {
        if (good) { set(typed.trim()); return true; }
        window.alert('Incorrect PIN.'); return false;
      });
    });
  }
  window.BTHPIN = { key: KEY, ensure: ensure, get: get, set: set, clear: clear, verify: verify };
  window.BTH_PIN = get;
})();
