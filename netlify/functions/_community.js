// Server side of the community settings (see community.js in the site root).
// Wrap a handler with withCommunity() and every bth_content read and write it
// makes (including through helper files) uses the right community's keys.
// Fort McMurray is the default and is left completely alone.
//
// Keep DOMAINS and PREFIX in step with community.js.

const DOMAINS = {
  fmwb: [
    'beyond-the-hwy-fmwb.com', 'www.beyond-the-hwy-fmwb.com', 'beyond-the-hwy-fmwb.netlify.app',
    'bth2.netlify.app', 'storiesfmwb.netlify.app', 'onnowymm.com', 'ymmonnow.com', 'asknomad.ca'
  ]
};
const PREFIX = { fmwb: '', demo: 'demo:' };

function hostOf(h) {
  const raw = (h['x-forwarded-host'] || h.host || '').split(',')[0].trim().toLowerCase();
  return raw.replace(/:\d+$/, '');
}

function pick(event) {
  const h = (event && event.headers) || {};
  const host = hostOf(h);
  for (const id of Object.keys(DOMAINS)) if (DOMAINS[id].indexOf(host) !== -1) return id;
  // Preview and local hosts only: allow the page to say which community it is testing.
  const preview = /\.netlify\.app$/.test(host) || /^(localhost|127\.)/.test(host);
  const asked = String(h['x-bth-community'] || '').toLowerCase();
  if (preview && Object.prototype.hasOwnProperty.call(PREFIX, asked)) return asked;
  return 'fmwb';
}

function withCommunity(handler) {
  return async function (event, context) {
    const id = pick(event);
    const P = PREFIX[id];
    if (!P) return handler(event, context);
    const realFetch = global.fetch;
    global.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (url.indexOf('/rest/v1/bth_content') !== -1 && url.indexOf('.supabase.co') !== -1 && typeof input === 'string') {
          input = input.replace(/([?&]key=eq\.)([^&]*)/, (m, a, b) => a + P + b);
          if (init && typeof init.body === 'string' && /^(POST|PUT|PATCH)$/i.test(init.method || '')) {
            const j = JSON.parse(init.body);
            (Array.isArray(j) ? j : [j]).forEach(row => { if (row && typeof row.key === 'string') row.key = P + row.key; });
            init = Object.assign({}, init, { body: JSON.stringify(j) });
          }
        }
        if (typeof input === 'string' && /\/rest\/v1\/rpc\/(bth_save_content|bth_public_append)/.test(input) && init && typeof init.body === 'string') {
          const rb = JSON.parse(init.body);
          if (rb && typeof rb.p_key === 'string' && rb.p_key.indexOf(P) !== 0) {
            rb.p_key = P + rb.p_key;
            init = Object.assign({}, init, { body: JSON.stringify(rb) });
          }
        }
      } catch (e) { /* leave the request as it was */ }
      return realFetch.call(this, input, init);
    };
    try { return await handler(event, context); }
    finally { global.fetch = realFetch; }
  };
}

module.exports = { withCommunity, pick, PREFIX };
