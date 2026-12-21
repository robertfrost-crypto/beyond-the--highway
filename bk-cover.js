/* Leather book front page for hotel pages: shown when a guest scans the room QR code.
   Tap Open and the cover swings back onto the hotel page underneath. */
(function(){
  var SERIF = 'Georgia, "Times New Roman", serif', SANS = '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  var seedV = 7; function rnd(){ seedV = (seedV * 16807) % 2147483647; return seedV / 2147483647; }
  function newCanvas(w, h){ var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function spaced(ctx, px){ try{ ctx.letterSpacing = px + 'px'; }catch(e){} }
  function fit(ctx, txt, maxW, start, min, weight, family){ var s = start; ctx.font = weight + ' ' + s + 'px ' + family; while(s > min && ctx.measureText(txt).width > maxW){ s -= 2; ctx.font = weight + ' ' + s + 'px ' + family; } return s; }
  function coverFit(ctx, img, x, y, w, h, fx){ var r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r, f = (fx == null ? 50 : fx) / 100; ctx.drawImage(img, (img.width - sw) * f, (img.height - sh) / 2, sw, sh, x, y, w, h); }
  function rrect(x, px, y, w, h, r){ x.beginPath(); x.moveTo(px + r, y); x.arcTo(px + w, y, px + w, y + h, r); x.arcTo(px + w, y + h, px, y + h, r); x.arcTo(px, y + h, px, y, r); x.arcTo(px, y, px + w, y, r); x.closePath(); }
  function loadImg(src){ return new Promise(function(res, rej){ var im = new Image(); im.onload = function(){ res(im); }; im.onerror = rej; im.src = src; }); }
  function pressed(x, txt, cx, cy){
    x.fillStyle = 'rgba(255,214,160,.30)'; x.fillText(txt, cx + 2.5, cy + 3);
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(txt, cx - 1.5, cy - 1.5);
    x.fillStyle = '#26140a'; x.fillText(txt, cx, cy);
  }
  function foil(x, txt, cx, cy, size){
    x.font = '700 ' + size + 'px ' + SERIF; spaced(x, 2);
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(txt, cx - 2, cy + 2);
    var gf = x.createLinearGradient(0, cy - size * .8, 0, cy + 6); gf.addColorStop(0, '#f6dc8a'); gf.addColorStop(.5, '#d9a93e'); gf.addColorStop(1, '#a8741c'); x.fillStyle = gf; x.fillText(txt, cx, cy); spaced(x, 0);
  }
  function leatherBg(x, W, Ht){
    seedV = 7; var rad = Math.round(Math.min(W, Ht) * 0.043), inset = Math.round(Math.min(W, Ht) * 0.041);
    x.save(); rrect(x, 0, 0, W, Ht, rad); x.clip();
    var g = x.createLinearGradient(0, 0, W, Ht); g.addColorStop(0, '#5a3719'); g.addColorStop(.5, '#4a2c14'); g.addColorStop(1, '#38200e'); x.fillStyle = g; x.fillRect(0, 0, W, Ht);
    var n = Math.round(W * Ht / 141);
    for(var i = 0; i < n; i++){ var dark = rnd() < .55; x.fillStyle = dark ? 'rgba(15,6,0,' + (.07 + rnd() * .12) + ')' : 'rgba(255,214,160,' + (.03 + rnd() * .06) + ')'; var sz = 1 + rnd() * 2.6; x.fillRect(rnd() * W, rnd() * Ht, sz, sz * (.6 + rnd())); }
    var v = x.createRadialGradient(W / 2, Ht / 2, Math.min(W, Ht) * .28, W / 2, Ht / 2, Math.max(W, Ht) * .62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)'); x.fillStyle = v; x.fillRect(0, 0, W, Ht);
    x.restore();
    x.save(); rrect(x, 0, 0, W, Ht, rad); x.lineWidth = 6; x.strokeStyle = 'rgba(15,6,0,.7)'; x.stroke(); x.restore();
    x.save(); x.setLineDash([20, 13]); x.lineCap = 'round';
    rrect(x, inset, inset, W - inset * 2, Ht - inset * 2, 30); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.45)'; x.translate(2, 3); x.stroke(); x.translate(-2, -3);
    x.strokeStyle = '#d3ae72'; x.lineWidth = 5; rrect(x, inset, inset, W - inset * 2, Ht - inset * 2, 30); x.stroke(); x.restore();
  }
  function parchment(x, px, py, pw, ph, r){
    x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 26; x.shadowOffsetY = 10; rrect(x, px, py, pw, ph, r);
    var pg = x.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, '#f1e6c9'); pg.addColorStop(1, '#e4d4ac'); x.fillStyle = pg; x.fill(); x.restore();
    x.save(); rrect(x, px, py, pw, ph, r); x.clip(); seedV = 11;
    var n = Math.round(pw * ph / 700); for(var i = 0; i < n; i++){ x.fillStyle = 'rgba(120,86,36,' + (.03 + rnd() * .06) + ')'; x.fillRect(px + rnd() * pw, py + rnd() * ph, 1 + rnd() * 3, 1); }
    var v = x.createRadialGradient(px + pw / 2, py + ph / 2, Math.min(pw, ph) * .3, px + pw / 2, py + ph / 2, Math.max(pw, ph) * .75); v.addColorStop(0, 'rgba(120,80,20,0)'); v.addColorStop(1, 'rgba(120,80,20,.22)'); x.fillStyle = v; x.fillRect(px, py, pw, ph);
    x.restore();
    x.save(); rrect(x, px + 14, py + 14, pw - 28, ph - 28, Math.max(6, r - 6)); x.setLineDash([9, 8]); x.lineWidth = 2.5; x.strokeStyle = 'rgba(126,92,40,.5)'; x.stroke(); x.restore();
  }
  function polaroid(x, img, cx, cy, wd, photoH, rot, caption, fx, contain){
    var hg = photoH + 44 + 84;
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.shadowColor = 'rgba(40,24,6,.5)'; x.shadowBlur = 22; x.shadowOffsetY = 9; x.fillStyle = '#fffaf0'; x.fillRect(-wd / 2, -hg / 2, wd, hg); x.shadowColor = 'transparent';
    if(contain){ var bx = -wd / 2 + 22, by = -hg / 2 + 22, bw = wd - 44, r0 = Math.min((bw - 40) / img.width, (photoH - 40) / img.height); x.fillStyle = '#fff'; x.fillRect(bx, by, bw, photoH); x.drawImage(img, bx + (bw - img.width * r0) / 2, by + (photoH - img.height * r0) / 2, img.width * r0, img.height * r0); }
    else coverFit(x, img, -wd / 2 + 22, -hg / 2 + 22, wd - 44, photoH, fx);
    x.fillStyle = '#4a3418'; x.textAlign = 'center'; fit(x, caption, wd - 60, 34, 20, 'italic 600', SERIF); x.fillText(caption, 0, hg / 2 - 32);
    x.restore();
  }
  function print(x, cx, cy, flip, a, sc){
    x.save(); x.translate(cx, cy); x.rotate(Math.PI / 2); x.scale(flip ? -sc : sc, sc); x.globalAlpha = a; x.fillStyle = '#e6c26a';
    x.beginPath(); x.ellipse(0, -1, 8.5, 11, 0, 0, 7); x.fill();
    x.beginPath(); x.ellipse(0, 15, 6, 7.5, 0, 0, 7); x.fill();
    [[-6.6, -15.5, 2.6], [-3.2, -19, 3], [.4, -20, 3], [3.8, -19, 3], [7, -16, 2.6]].forEach(function(t){ x.beginPath(); x.arc(t[0], t[1], t[2], 0, 7); x.fill(); });
    x.restore();
  }
  function trail(x, W, y, done, total, sprite){
    var x0 = 190, x1 = W - 190, px = function(i){ return x0 + (x1 - x0) * (i / total); };
    x.save(); x.setLineDash([14, 12]); x.lineCap = 'round'; x.lineWidth = 4; x.strokeStyle = 'rgba(211,174,114,.5)'; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.restore();
    for(var i = 0; !sprite && i <= total; i++){
      var on = i <= done; x.beginPath(); x.arc(px(i), y, i === 0 ? 14 : 12, 0, 7);
      if(on){ x.fillStyle = '#d9a93e'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#26140a'; x.stroke(); } else { x.fillStyle = 'rgba(0,0,0,.35)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#d3ae72'; x.stroke(); }
    }
    if(sprite){
      if(done > 0){ x.save(); x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#d9a93e'; x.beginPath(); x.moveTo(x0, y); x.lineTo(px(done), y); x.stroke(); x.restore(); }
      var fr = (done > 0 && done < total) ? 0 : 3, h = 108, w = h * 0.75, cxn = px(done) + (done > 0 && done < total ? 6 : 0);
      x.save(); x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(cxn, y + 14, w * .36, 7, 0, 0, 7); x.fill(); x.restore();
      x.drawImage(sprite, fr * 210, 0, 210, 280, cxn - w / 2, y + 14 - h, w, h);
      return;
    }
    var stop = px(done) - 26, k = 0;
    if(done === 0){ print(x, x0 + 50, y, false, 1, 1.8); }
    else { for(var cx = x0 + 50; cx <= stop; cx += 96, k++){ var last = cx + 96 > stop; print(x, cx, y + (k % 2 ? 8 : -8), k % 2 === 1, last ? 1 : .6, last ? 1.8 : 1.6); } }
  }
  function draw(o, img){
    var W = 1080, Ht = 1440, c = newCanvas(W, Ht), x = c.getContext('2d');
    leatherBg(x, W, Ht); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = '700 30px ' + SANS; spaced(x, 7); pressed(x, String(o.name).toUpperCase(), W / 2, 132); spaced(x, 0);
    var L1 = o.l1 || 'Your adventure', L2 = o.l2 || 'begins now';
    fit(x, L1, W - 260, 124, 60, '700', SERIF); pressed(x, L1, W / 2, 272);
    fit(x, L2, W - 260, 124, 60, '700', SERIF); pressed(x, L2, W / 2, 392);
    x.fillStyle = 'rgba(255,214,160,.35)'; x.fillRect(W / 2 - 52, 428, 104, 6); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(W / 2 - 52, 425, 104, 5);
    var tp = o.total > 0, dn = Math.min(o.done || 0, o.total || 0);
    var sp = o._sprite || null; parchment(x, 112, 490, W - 224, tp ? (sp ? 620 : 660) : 720, 16);
    if(img) polaroid(x, img, W / 2, tp ? (sp ? 798 : 820) : 850, 770, 380, -0.025, o.caption || ('Welcome to ' + o.name), 80, o.contain);
    else { x.fillStyle = '#2b1a0a'; var t = 'Welcome to ' + o.short; fit(x, t, W - 340, 80, 40, '700', SERIF); x.fillText(t, W / 2, tp ? (sp ? 808 : 830) : 860); }
    var bare = sp && dn === 0;
    foil(x, o.site, W / 2, tp ? (bare ? 1268 : sp ? 1182 : 1226) : 1306, 56);
    if(tp && !bare) trail(x, W, 1298, dn, o.total, sp);
    if(!bare){ x.fillStyle = 'rgba(255,214,160,.75)'; x.font = '500 28px ' + SANS;
    x.fillText(!tp ? (o.tag || 'Your stay, one stop at a time') : dn >= o.total ? (o.total === 1 ? 'Your stop is collected. Well done!' : 'All ' + o.total + ' stops collected. Well done!') : dn === 0 ? 'Your trail starts here. ' + o.total + (o.total === 1 ? ' stop' : ' stops') + ' to find' : dn + ' of ' + o.total + (o.total === 1 ? ' stop' : ' stops') + ' on your adventure', W / 2, tp ? 1362 : 1366); }
    return c;
  }
  var cssDone = false;
  function css(){
    if(cssDone) return; cssDone = true; var s = document.createElement('style');
    s.textContent = '.bkw{position:fixed;inset:0;z-index:2147483000;background:#120903;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}' +
      '.bkw-stage::before{content:"";position:absolute;inset:-13%;background:radial-gradient(closest-side,rgba(255,247,228,.72),rgba(255,247,228,.38) 62%,rgba(255,247,228,0));pointer-events:none;transition:opacity .4s}' +
      '.bkw-stage.go::before{opacity:0}' +
      '.bkw-stage{position:relative;width:min(92vw,calc((100vh - 150px)*.75));aspect-ratio:3/4;perspective:1800px;cursor:pointer}' +
      '.bkw-leaf{position:absolute;inset:0;transform-origin:left center;transform-style:preserve-3d;transition:transform .85s cubic-bezier(.45,.05,.25,1),opacity 0s}' +
      '.bkw-leaf.turned{transform:rotateY(-165deg);opacity:0;transition:transform .85s cubic-bezier(.45,.05,.25,1),opacity .3s .6s}' +
      '.bkw-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.5)}' +
      '.bkw-face canvas{width:100%;height:100%;display:block}' +
      '.bkw-face.back{transform:rotateY(180deg);background:transparent;box-shadow:none}' +
      '.bkw-open{margin-top:22px;background:linear-gradient(#d3ae72,#a9803f);color:#26140a;border:0;border-radius:12px;padding:15px 70px;font:700 21px system-ui,sans-serif;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;box-shadow:0 4px 0 #7a5a24,0 10px 20px rgba(0,0,0,.4)}.bkw-open:focus,.bkw-open:focus-visible{outline:none}';
    document.head.appendChild(s);
  }
  function readBook(id){ return new Promise(function(res){ try{ var r = indexedDB.open('dq-adventure', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('kv'); }; r.onsuccess = function(){ try{ var q = r.result.transaction('kv').objectStore('kv').get('book:' + id); q.onsuccess = function(){ res(q.result || null); }; q.onerror = function(){ res(null); }; }catch(e){ res(null); } }; r.onerror = function(){ res(null); }; }catch(e){ res(null); } }); }
  window.BKCover = { progress: function(id, picks){
    picks = (picks || []).map(function(t){ return String(t || '').trim(); }).filter(Boolean);
    return readBook(id).then(function(b){ var n = 0; if(b && b.stops) picks.forEach(function(t){ var s = b.stops[t]; if(s && (s.checked || s.photo)) n++; }); return { done: n, total: picks.length }; });
  }, show: function(o){
    if(document.querySelector('.bkw')) return;
    css();
    var ov = document.createElement('div'); ov.className = 'bkw';
    var stage = document.createElement('div'); stage.className = 'bkw-stage';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bkw-open'; btn.textContent = o.done > 0 ? 'Continue my adventure' : 'Open'; if(o.done > 0) btn.style.padding = '15px 34px'; btn.style.visibility = 'hidden';
    ov.appendChild(stage); ov.appendChild(btn); document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    var leaf = null, done = false;
    function open(){
      if(done || !leaf) return; done = true;
      leaf.classList.add('turned'); stage.classList.add('go'); ov.style.transition = 'background .5s'; ov.style.background = 'rgba(18,9,3,0)'; btn.style.transition = 'opacity .3s'; btn.style.opacity = 0;
      setTimeout(function(){ ov.remove(); document.body.style.overflow = ''; if(o.onOpen) o.onOpen(); }, 950);
    }
    var p = o.photo ? loadImg(o.photo).catch(function(){ return null; }) : Promise.resolve(null);
    var sp0 = o.mascot ? loadImg(o.mascot).catch(function(){ return null; }) : Promise.resolve(null);
    Promise.all([p, sp0]).then(function(r){ var im = r[0]; o._sprite = r[1];
      leaf = document.createElement('div'); leaf.className = 'bkw-leaf';
      var f = document.createElement('div'); f.className = 'bkw-face'; f.appendChild(draw(o, im));
      var b = document.createElement('div'); b.className = 'bkw-face back'; leaf.appendChild(f); leaf.appendChild(b); stage.appendChild(leaf);
      btn.style.visibility = 'visible';
    });
    btn.onclick = open; stage.onclick = open;
  } };
})();
