// MacDonald Island Park: everything on the island shares one map pin that
// opens this directory, instead of a stack of pins on top of each other.
window.MAC = (function () {
  var ll = [-111.3822, 56.7381];
  function has(i) {
    var lat = parseFloat(i.lat), lng = parseFloat(i.lng);
    return lat > 56.7358 && lat < 56.7392 && lng > -111.3855 && lng < -111.3805;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function open(items, onDetails, canDetail) {
    var old = document.getElementById('macSheet'); if (old) old.remove();
    var seen = {}, out = [];
    items.forEach(function (i) {
      var t = i.title || i.name, c = i.category || i.cat || '';
      if (!seen[t]) { seen[t] = { t: t, cats: [], i: i }; out.push(seen[t]); }
      if (c && c !== 'MacDonald Island Park' && seen[t].cats.indexOf(c) < 0) seen[t].cats.push(c);
    });
    out.sort(function (a, b) { return String(a.t).localeCompare(String(b.t)); });
    function group(o) {
      var c = o.cats.join(' ');
      return /Dining|Restaurants|Caf|Fast Food|Pizza|Bars/.test(c) ? 'Food & Drink' : /Festivals/.test(c) ? 'Events' : 'Things to Do';
    }
    var link = 'display:inline-block;margin:8px 8px 0 0;padding:10px 14px;border-radius:10px;border:1.5px solid #101a3a;background:#fff;color:#101a3a;font:bold 14px Georgia,serif;text-decoration:none';
    var body = ['Things to Do', 'Food & Drink', 'Events'].map(function (g) {
      var list = out.filter(function (o) { return group(o) === g; });
      if (!list.length) return '';
      return '<h3 style="margin:18px 0 8px">' + g + '</h3>' + list.map(function (o) {
        var i = o.i, web = /^https?:\/\//i.test(i.website || '') ? i.website : '', tel = String(i.phone || '').replace(/[^0-9+]/g, ''),
          text = i.summary || i.desc || '';
        return '<div style="border:1.5px solid #e2c36a;border-radius:12px;padding:12px;margin-bottom:10px;background:#fffdf5"><b style="font-size:17px">' + esc(o.t) + '</b>' +
          (o.cats.length ? '<div style="color:#555;font-size:13px">' + esc(o.cats.join(' · ')) + '</div>' : '') +
          (text ? '<div style="margin-top:6px;line-height:1.45">' + esc(text) + '</div>' : '') +
          (onDetails && canDetail(i) ? '<button type="button" data-n="' + items.indexOf(i) + '" style="' + link + '">See details</button>' : '') +
          (tel ? '<a style="' + link + '" href="tel:' + esc(tel) + '">Call</a>' : '') +
          (web ? '<a style="' + link + '" target="_blank" rel="noopener" href="' + esc(web) + '">Website</a>' : '') + '</div>';
      }).join('');
    }).join('');
    var box = document.createElement('div');
    box.id = 'macSheet'; box.setAttribute('role', 'dialog');
    box.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:auto;-webkit-overflow-scrolling:touch;background:#fffdf5;color:#101a3a;box-shadow:inset 0 0 40px rgba(242,177,52,.45);font-family:Georgia,serif';
    box.innerHTML = '<button type="button" aria-label="Close" style="position:fixed;top:calc(10px + env(safe-area-inset-top));right:12px;width:42px;height:42px;border-radius:50%;border:1.5px solid #101a3a;background:#fffdf5;color:#101a3a;font-size:24px;line-height:1">&times;</button>' +
      '<div style="max-width:560px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px 40px"><h2 style="margin:0 56px 4px 0">MacDonald Island Park</h2><div style="color:#555">1 C.A. Knight Way</div>' +
      '<a style="' + link + '" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + ll[1] + ',' + ll[0] + '">Directions</a>' + body + '</div>';
    box.firstChild.onclick = function () { box.remove(); };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-n]');
      if (b) onDetails(items[+b.getAttribute('data-n')]);
    });
    document.body.appendChild(box);
  }
  return { ll: ll, has: has, open: open };
})();
