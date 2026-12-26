// Remote Adventures: outfitters and lodges with no storefront to pin. They are
// flagged remote:true in places_items and listed here instead of on the map.
window.openRemote = function () {
  var SB = 'https://ceipylnjdidjqidamkpw.supabase.co',
    KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var old = document.getElementById('remoteSheet'); if (old) old.remove();
  var box = document.createElement('div');
  box.id = 'remoteSheet'; box.setAttribute('role', 'dialog');
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;-webkit-overflow-scrolling:touch;background:#fffdf5;color:#101a3a;box-shadow:inset 0 0 40px rgba(242,177,52,.45);font-family:Georgia,serif';
  box.innerHTML = '<button type="button" aria-label="Close" style="position:fixed;top:calc(10px + env(safe-area-inset-top));right:12px;width:42px;height:42px;border-radius:50%;border:1.5px solid #101a3a;background:#fffdf5;color:#101a3a;font-size:24px;line-height:1">&times;</button>' +
    '<div style="max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px 40px"><h2 style="margin:0 56px 6px 0">Remote Adventures</h2>' +
    '<p style="margin:0 0 14px;line-height:1.45">These outfitters and lodges head out into the backcountry, so there is no storefront to drop in on. Contact them to book before you go.</p><div id="remoteList">Loading...</div></div>';
  box.firstChild.onclick = function () { box.remove(); };
  document.body.appendChild(box);
  var list = box.querySelector('#remoteList');
  fetch(SB + '/rest/v1/bth_content?key=eq.places_items&select=data', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
    .then(function (r) { return r.json(); }).then(function (a) {
      var seen = {}, out = [];
      ((a[0] && a[0].data) || []).forEach(function (i) {
        if (i && i.remote && !i.tempClosed && !seen[i.title]) { seen[i.title] = 1; out.push(i); }
      });
      out.sort(function (x, y) { return String(x.title).localeCompare(String(y.title)); });
      var link = 'display:inline-block;margin:8px 8px 0 0;padding:10px 14px;border-radius:10px;border:1.5px solid #101a3a;background:#fff;color:#101a3a;font-weight:bold;text-decoration:none';
      list.innerHTML = out.map(function (i) {
        var web = /^https?:\/\//i.test(i.website || '') ? i.website : '', tel = String(i.phone || '').replace(/[^0-9+]/g, ''),
          where = i.location && i.location !== 'Fort McMurray Wood Buffalo' ? i.location : '';
        return '<div style="border:1.5px solid #e2c36a;border-radius:12px;padding:12px;margin-bottom:10px;background:#fffdf5"><b style="font-size:17px">' + esc(i.title) + '</b>' +
          (where ? '<div style="color:#555;font-size:13px">' + esc(where) + '</div>' : '') +
          '<div style="margin-top:6px;line-height:1.45">' + esc(i.summary) + '</div>' +
          (tel ? '<a style="' + link + '" href="tel:' + esc(tel) + '">Call ' + esc(i.phone) + '</a>' : '') +
          (web ? '<a style="' + link + '" target="_blank" rel="noopener" href="' + esc(web) + '">' + (/fmwb\.ca/i.test(web) ? 'More info' : 'Website') + '</a>' : '') + '</div>';
      }).join('') || 'Nothing listed yet.';
    }).catch(function () { list.textContent = 'The list did not load. Close this and try again.'; });
};
