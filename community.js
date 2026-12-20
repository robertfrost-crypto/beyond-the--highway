/* Community settings for Beyond the Highway.

   Every page loads this file first. It says which community the visitor is in
   and keeps that community's settings in one place, so no page needs
   "Fort McMurray" written into its code.

   Fort McMurray (fmwb) is the default and uses the original, unprefixed
   storage keys, so nothing about the live site changes.

   ADD A COMMUNITY
   1. Copy the "demo" entry below, give it a new id, name, prefix (for example
      'gp:'), centre point, domains and feature switches.
   2. Point the community's domain at this Netlify site (domain alias).
   3. Its content then lives under its own keys, for example gp:places_items,
      and never mixes with Fort McMurray.

   HOW THE KEY PREFIX WORKS
   All page content is stored in one table (bth_content) under text keys such
   as places_items. For a community with a prefix, this file quietly adds the
   prefix to every bth_content key that a page reads or writes. The pages
   themselves do not change. For fmwb the prefix is empty, so the shim below
   is not installed and requests pass through untouched.

   window.BTHC gives pages what they need:
     BTHC.cfg          the active community's settings
     BTHC.k('places')  a storage key with the prefix applied
     BTHC.on('oilBarons')  true when a feature is switched on here
*/
(function () {
  'use strict';

  var SUPABASE_URL = 'https://ceipylnjdidjqidamkpw.supabase.co';

  var FEATURES_ALL = {
    places: true, localBusiness: true, hiddenGems: true, hotels: true, onNow: true,
    stories: true, trails: true, mysteryTours: true, coupons: true, localNews: true,
    sports: true, oilBarons: true, macCalendar: true, aboriginalExperiences: true,
    nomad: true, push: true
  };
  var FEATURES_BASIC = {
    places: true, localBusiness: true, hiddenGems: true, hotels: true, onNow: false,
    stories: true, trails: false, mysteryTours: false, coupons: false, localNews: false,
    sports: false, oilBarons: false, macCalendar: false, aboriginalExperiences: false,
    nomad: true, push: false
  };

  var COMMUNITIES = {
    fmwb: {
      id: 'fmwb',
      name: 'Fort McMurray',
      region: 'Wood Buffalo, Alberta',
      brand: 'Beyond the Highway',
      poweredBy: true,          // show "Powered by Beyond the Highway" on hotel pages
      prefix: '',               // empty = the original storage keys
      supabaseUrl: SUPABASE_URL,
      center: { lat: 56.7266, lng: -111.3803 },
      timezone: 'America/Edmonton',
      weatherPlace: 'Fort McMurray',
      domains: [
        'beyond-the-hwy-fmwb.com', 'beyond-the-hwy-fmwb.netlify.app', 'bth2.netlify.app',
        'storiesfmwb.netlify.app', 'onnowymm.com', 'ymmonnow.com', 'asknomad.ca'
      ],
      features: FEATURES_ALL
    },

    /* Test community. Only reachable on preview or local hosts, with ?community=demo.
       It has an empty database prefix of its own, so it shows what a brand new town looks like. */
    demo: {
      id: 'demo',
      name: 'Demo Town',
      region: 'Alberta',
      brand: 'Beyond the Highway',
      poweredBy: false,
      prefix: 'demo:',
      supabaseUrl: SUPABASE_URL,
      center: { lat: 53.5461, lng: -113.4938 },
      timezone: 'America/Edmonton',
      weatherPlace: 'Edmonton',
      domains: [],
      preview: true,
      features: FEATURES_BASIC
    }
  };

  function pick() {
    var host = String(location.hostname || '').toLowerCase().replace(/^www\./, '');
    var id, c;
    for (id in COMMUNITIES) {
      c = COMMUNITIES[id];
      if (c.domains.indexOf(host) !== -1) return c;
    }
    // Preview override: only on hosts that are not a known community domain.
    var previewHost = /\.netlify\.app$/.test(host) || host === 'localhost' || /^127\./.test(host);
    if (previewHost) {
      var want = '';
      try {
        var m = /[?&]community=([a-z0-9_-]{1,20})/i.exec(location.search || '');
        if (m) { want = m[1].toLowerCase(); sessionStorage.setItem('bthc_preview', want); }
        else { want = sessionStorage.getItem('bthc_preview') || ''; }
        if (want === 'fmwb') sessionStorage.removeItem('bthc_preview');
      } catch (e) {}
      if (want && COMMUNITIES[want]) return COMMUNITIES[want];
    }
    return COMMUNITIES.fmwb;
  }

  var cfg = pick();
  var P = cfg.prefix || '';

  window.BTHC = {
    cfg: cfg,
    id: cfg.id,
    all: COMMUNITIES,
    k: function (key) { return P + key; },
    // Starter content built into a page belongs to Fort McMurray only.
    seed: function (list) { return cfg.id === 'fmwb' ? list : []; },
    on: function (feature) { return !!(cfg.features && cfg.features[feature]); }
  };

  // Key prefix shim. Not installed for fmwb, so the live site is unaffected.
  if (P && typeof window.fetch === 'function') {
    var BASE = cfg.supabaseUrl + '/rest/v1/bth_content';
    var realFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        if (typeof input === 'string' && input.indexOf(BASE) === 0) {
          input = input.replace(/([?&]key=eq\.)([^&]*)/, function (m, a, b) { return a + P + b; });
          if (init && typeof init.body === 'string' && /^(POST|PUT|PATCH)$/i.test(init.method || '')) {
            var j = JSON.parse(init.body);
            (Array.isArray(j) ? j : [j]).forEach(function (row) {
              if (row && typeof row.key === 'string') row.key = P + row.key;
            });
            init = Object.assign({}, init, { body: JSON.stringify(j) });
          }
        }
        if (typeof input === 'string' && /\/rest\/v1\/rpc\/(bth_save_content|bth_public_append)/.test(input) && init && typeof init.body === 'string') {
          var rb = JSON.parse(init.body);
          if (rb && typeof rb.p_key === 'string' && rb.p_key.indexOf(P) !== 0) {
            rb.p_key = P + rb.p_key;
            init = Object.assign({}, init, { body: JSON.stringify(rb) });
          }
        }
        if (typeof input === 'string' && input.indexOf('/.netlify/functions/') !== -1) {
          var hd = new Headers((init && init.headers) || undefined);
          hd.set('x-bth-community', cfg.id);
          init = Object.assign({}, init, { headers: hd });
        }
      } catch (e) { /* leave the request as it was */ }
      return realFetch.call(this, input, init);
    };
  }

  try { document.documentElement.setAttribute('data-community', cfg.id); } catch (e) {}
})();
