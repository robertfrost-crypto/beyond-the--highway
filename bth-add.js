/* "Add your photo" and "Add your story" for hidden gems and trails.
   Everything a visitor sends waits for Bob's okay on the review page before it shows. */
(function(){
  var SB='https://ceipylnjdidjqidamkpw.supabase.co', KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  var rows={};
  function row(k){
    return rows[k] || (rows[k]=fetch(SB+'/rest/v1/bth_content?key=eq.'+k+'&select=data',{headers:{apikey:KEY,Authorization:'Bearer '+KEY}})
      .then(function(r){ return r.ok?r.json():[]; }).then(function(x){ return (x&&x[0]&&x[0].data)||{}; }).catch(function(){ return {}; }));
  }
  var css='.bthadd{margin-top:12px;text-align:left;text-transform:none;letter-spacing:0;color:#1d2a3a;font-size:14px;line-height:1.45}'+
    '.bthadd .ba-row{display:flex;flex-wrap:wrap;gap:8px}'+
    '.bthadd button{font:600 13px system-ui,sans-serif;padding:10px 12px;border-radius:11px;border:1px solid #2a55e0;background:#fff;color:#2a55e0;cursor:pointer;margin:0;text-transform:none;letter-spacing:0}'+
    '.bthadd button.ba-solid{background:#2a55e0;color:#fff}'+
    '.bthadd .ba-form{margin-top:10px;padding:12px;border-radius:12px;background:#eef3ff;border:1px solid #c5d2f2}'+
    '.bthadd input[type=text],.bthadd textarea{width:100%;box-sizing:border-box;margin:8px 0 0;padding:10px;border:1px solid #c5d2f2;border-radius:10px;font:16px system-ui,sans-serif;background:#fff;color:#1d2a3a}'+
    '.bthadd textarea{min-height:110px;resize:vertical}.bthadd .ba-fine{font-size:12px;opacity:.75;margin:8px 0}.bthadd .ba-msg{color:#b3261e;margin-top:6px}'+
    '.bthadd .ba-tip{padding:10px 12px;margin-bottom:8px;border-radius:12px;background:#fff;border:1px solid #dbe3f6;white-space:pre-line}'+
    '.bthadd .ba-tip small{display:block;margin-top:4px;opacity:.7}.bthadd .ba-ph{width:100%;border-radius:12px;margin-top:10px;display:block;height:auto}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function btn(txt,solid){ var b=el('button',solid?'ba-solid':'',txt); b.type='button'; return b; }
  function savedName(){ try{ return localStorage.getItem('bth_gem_photo_name')||''; }catch(e){ return ''; } }
  function keepName(v){ try{ localStorage.setItem('bth_gem_photo_name',v.trim()); }catch(e){} }
  function shrink(file){ return new Promise(function(res,rej){
    var u=URL.createObjectURL(file), im=new Image();
    im.onload=function(){ var k=Math.min(1,1600/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); try{ res(c.toDataURL('image/jpeg',0.82)); }catch(e){ rej(e); } };
    im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error('image')); }; im.src=u; }); }
  /* opts: id, title, photos (true to also list approved photos here) */
  window.BTHAdd=function(host,opts){
    var id=String(opts.id).slice(0,60), wrap=el('div','bthadd'), line=el('div','ba-row'), box=el('div'), shown=el('div','ba-tips');
    var bp=btn('\uD83D\uDCF7 Add your photo'), bs=btn('\u270D\uFE0F Add your story');
    var file=el('input'); file.type='file'; file.accept='image/*'; file.style.display='none';
    line.appendChild(bp); line.appendChild(bs); wrap.appendChild(shown); if(opts.add!==false){ wrap.appendChild(line); wrap.appendChild(file); wrap.appendChild(box); } host.appendChild(wrap);
    function form(heading,placeholder,sendText,body,fine,done){
      box.innerHTML=''; var f=el('div','ba-form'); f.appendChild(el('b','',heading));
      var area=null; if(placeholder){ area=el('textarea'); area.maxLength=1000; area.placeholder=placeholder; f.appendChild(area); }
      var name=el('input'); name.type='text'; name.maxLength=40; name.placeholder='Your name (optional)'; name.value=savedName(); f.appendChild(name);
      f.appendChild(el('div','ba-fine',fine));
      var r=el('div','ba-row'), send=btn(sendText,true), no=btn('Cancel'), msg=el('div','ba-msg'); r.appendChild(send); r.appendChild(no); f.appendChild(r); f.appendChild(msg); box.appendChild(f);
      no.onclick=function(){ box.innerHTML=''; };
      send.onclick=function(){
        var data=body(area); if(!data){ msg.textContent='Write a sentence or two first.'; return; }
        data.gem=id; data.title=opts.title; data.name=name.value; keepName(name.value); send.disabled=true; msg.textContent='Sending...';
        fetch('/.netlify/functions/gem-photo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
          .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return {ok:r.ok,j:j}; }); })
          .then(function(x){ if(x.ok){ box.innerHTML=''; var t=el('div','ba-form'); t.appendChild(el('b','','Thank you! ')); t.appendChild(document.createTextNode(done)); box.appendChild(t); }
            else { send.disabled=false; msg.textContent=(x.j&&x.j.error)||'That did not send. Try again.'; } })
          .catch(function(){ send.disabled=false; msg.textContent='That did not send. Check your connection and try again.'; });
      };
    }
    bs.onclick=function(){
      form('What should people expect at '+opts.title+'?','How was the path? What did you see? Any tips?','Send story',
        function(a){ var v=a.value.trim(); return v.length<15?null:{tip:v}; },
        'Every story is read before it shows. By sending it you say it is yours and we may show it here with your name.',
        'Your story will show here once it has been approved.');
    };
    bp.onclick=function(){ file.value=''; file.click(); };
    file.onchange=function(){
      var f=file.files&&file.files[0]; if(!f) return; box.innerHTML=''; box.appendChild(el('div','ba-form','Getting your photo ready...'));
      shrink(f).then(function(img){
        form('Add this photo to '+opts.title,'','Send photo',function(){ return {image:img}; },
          'Every photo is checked before it shows. By sending it you say it is yours and we may show it here with your name.',
          'Your photo will show here once it has been approved.');
      }).catch(function(){ box.innerHTML=''; box.appendChild(el('div','ba-form','Could not read that photo. Try another one.')); });
    };
    Promise.all([row('gem_tips'), opts.photos?row('gem_photos'):Promise.resolve({})]).then(function(r){
      var tips=Array.isArray(r[0][id])?r[0][id]:[], ph=Array.isArray(r[1][id])?r[1][id]:[];
      /* The main write-up sits above. Each visitor's story is a button under it that opens theirs. */
      if(tips.length){
        var tabs=el('div','ba-row'), panes=el('div'); shown.appendChild(tabs); shown.appendChild(panes);
        tips.forEach(function(t){
          var b=btn((t.by?t.by+'\u2019s':'A visitor\u2019s')+' story'), d=el('div','ba-tip',String(t.text||''));
          d.style.display='none'; d.style.marginTop='8px'; b.setAttribute('aria-expanded','false');
          b.onclick=function(){ var open=d.style.display==='none'; d.style.display=open?'':'none'; b.className=open?'ba-solid':''; b.setAttribute('aria-expanded',String(open)); };
          tabs.appendChild(b); panes.appendChild(d);
        });
        tabs.style.marginBottom='10px';
      }
      ph.forEach(function(p){ if(!p||typeof p.src!=='string'||p.src.indexOf(SB+'/storage/')!==0) return; var i=el('img','ba-ph'); i.loading='lazy'; i.alt=p.by?'Photo by '+p.by:'Photo from a visitor'; i.src=p.src; shown.appendChild(i); if(p.by) shown.appendChild(el('small','','Photo by '+p.by)); });
    });
  };
})();
