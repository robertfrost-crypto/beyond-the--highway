/* "Add your photo" and "Add your story" for hidden gems and trails.
   Everything a visitor sends waits for Bob's okay on the review page before it shows. */
(function(){
  var SB='https://ceipylnjdidjqidamkpw.supabase.co', KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNlaXB5bG5qZGlkanFpZGFta3B3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyOTQ1MjAsImV4cCI6MjA5ODg3MDUyMH0.TGZYRcjscN3ysRfTT5iHSl2pTOIhvMF6dCd-elm7L7g';
  var MB='pk.eyJ1IjoiYmV5b25kdGhlaHd5IiwiYSI6ImNtczkwOXh0azBqbmsyeHB4NHNqanA1dG8ifQ.-kQIDXdfDz9OYH-J-nhvIA';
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
    '.bthadd .ba-map{height:260px;border-radius:12px;overflow:hidden;margin:8px 0;border:1px solid #c5d2f2}.bthadd .ba-go{display:inline-block;margin-top:8px;font-weight:600;color:#2a55e0}'+
    '.bthadd.ba-trail{margin:18px 0;padding:16px;border-radius:14px;background:#fffaf0;border:1px solid #e2c36a;text-align:center}.bthadd.ba-trail .ba-row{justify-content:center}.bthadd.ba-trail .ba-form{text-align:left}'+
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
  function loadMapbox(cb){
    if(window.mapboxgl) return cb(true);
    var l=document.createElement('link'); l.rel='stylesheet'; l.href='https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(l);
    var sc=document.createElement('script'); sc.src='https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js'; sc.onload=function(){ cb(true); }; sc.onerror=function(){ cb(false); }; document.head.appendChild(sc);
  }
  /* An optional map spot inside a form. get() gives {lat,lng} or null. */
  function spotPicker(label){
    var wrap=el('div'), row=el('div','ba-row'), open=btn('\uD83D\uDCCD '+label), area=el('div'), pt=null, map=null, marker=null;
    wrap.style.marginTop='10px'; row.appendChild(open); wrap.appendChild(row); wrap.appendChild(area);
    function shut(){ if(map){ map.remove(); map=null; marker=null; } area.innerHTML=''; open.style.display=''; }
    open.onclick=function(){
      open.style.display='none'; area.innerHTML='';
      var note=el('div','ba-fine','Tap the map to place your pin. You can drag it to adjust.'), box=el('div','ba-map'), r=el('div','ba-row'), me=btn('Use my location'), off=btn('Remove pin');
      r.appendChild(me); r.appendChild(off); area.appendChild(note); area.appendChild(box); area.appendChild(r);
      function put(p,fly){
        pt={lat:Math.round(p.lat*1e6)/1e6,lng:Math.round(p.lng*1e6)/1e6};
        if(!marker){ marker=new mapboxgl.Marker({color:'#2a55e0',draggable:true}).setLngLat([pt.lng,pt.lat]).addTo(map); marker.on('dragend',function(){ var q=marker.getLngLat(); pt={lat:Math.round(q.lat*1e6)/1e6,lng:Math.round(q.lng*1e6)/1e6}; }); }
        else marker.setLngLat([pt.lng,pt.lat]);
        if(fly) map.flyTo({center:[pt.lng,pt.lat],zoom:Math.max(map.getZoom(),15)});
        note.textContent='Pin placed. Drag it to adjust.';
      }
      off.onclick=function(){ pt=null; shut(); };
      me.onclick=function(){
        if(!map||!navigator.geolocation){ note.textContent='Location is not available. Tap the map instead.'; return; }
        note.textContent='Finding you...';
        navigator.geolocation.getCurrentPosition(function(p){ if(map) put({lat:p.coords.latitude,lng:p.coords.longitude},true); },function(){ note.textContent='Could not get your location. Tap the map instead.'; },{enableHighAccuracy:true,timeout:15000});
      };
      loadMapbox(function(ok){
        if(!ok){ note.textContent='The map could not load. You can send without a pin.'; return; }
        if(!box.isConnected) return;
        mapboxgl.accessToken=MB;
        map=new mapboxgl.Map({container:box,style:'mapbox://styles/mapbox/outdoors-v12',center:pt?[pt.lng,pt.lat]:[-111.38,56.73],zoom:pt?15:11.5});
        map.addControl(new mapboxgl.NavigationControl({showCompass:false}),'top-right');
        map.on('click',function(e){ put({lat:e.lngLat.lat,lng:e.lngLat.lng},false); });
        if(pt) put(pt,false);
      });
    };
    return {node:wrap,get:function(){ return pt; }};
  }
  function spotView(d,lat,lng){
    var at=+lng+','+(+lat), i=el('img','ba-ph'), a=el('a','ba-go','Directions to this spot');
    i.loading='lazy'; i.alt='Map showing the pinned spot'; i.src='https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/static/pin-s+2a55e0('+at+')/'+at+',14,0/600x260@2x?access_token='+MB;
    a.href='https://www.google.com/maps/dir/?api=1&destination='+(+lat)+','+(+lng); a.target='_blank'; a.rel='noopener';
    d.appendChild(i); d.appendChild(a);
  }
  function post(data,send,msg,box,done){
    send.disabled=true; msg.textContent='Sending...';
    fetch('/.netlify/functions/gem-photo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return {ok:r.ok,j:j}; }); })
      .then(function(x){ if(x.ok){ box.innerHTML=''; var t=el('div','ba-form'); t.appendChild(el('b','','Thank you! ')); t.appendChild(document.createTextNode(done)); box.appendChild(t); }
        else { send.disabled=false; msg.textContent=(x.j&&x.j.error)||'That did not send. Try again.'; } })
      .catch(function(){ send.disabled=false; msg.textContent='That did not send. Check your connection and try again.'; });
  }
  /* "Add a trail" at the bottom of the trails page. */
  window.BTHAddTrail=function(host){
    var wrap=el('div','bthadd ba-trail'), open=btn('\u2795 Add a trail',true), box=el('div');
    wrap.appendChild(el('b','','Know a trail that is not listed?')); wrap.appendChild(el('div','ba-fine','Tell us about it and we will take a look.')); wrap.appendChild(open); wrap.appendChild(box); host.appendChild(wrap);
    open.onclick=function(){
      box.innerHTML=''; var f=el('div','ba-form');
      function field(tag,ph,max){ var e=el(tag); if(tag==='input') e.type='text'; e.placeholder=ph; e.maxLength=max; f.appendChild(e); return e; }
      var tn=field('input','Trail name',80), where=field('input','Neighbourhood or nearest road',80), about=field('textarea','Where does it start, what will people see, anything to watch out for?',1000);
      var spot=spotPicker('Pin where the trail starts'); f.appendChild(spot.node);
      var name=field('input','Your name (optional)',40); name.value=savedName(); name.style.marginTop='10px';
      f.appendChild(el('div','ba-fine','Every trail is checked before it shows. By sending it you say the words are yours and we may show them here with your name.'));
      var r=el('div','ba-row'), send=btn('Send trail',true), no=btn('Cancel'), msg=el('div','ba-msg'); r.appendChild(send); r.appendChild(no); f.appendChild(r); f.appendChild(msg); box.appendChild(f);
      no.onclick=function(){ box.innerHTML=''; };
      send.onclick=function(){
        if(tn.value.trim().length<3){ msg.textContent='Add the trail name.'; return; }
        if(about.value.trim().length<15){ msg.textContent='Write a sentence or two about it.'; return; }
        var p=spot.get(), data={gem:'new-trail',trail:{area:where.value.trim()},title:tn.value.trim(),tip:about.value.trim(),name:name.value};
        if(p){ data.lat=p.lat; data.lng=p.lng; }
        keepName(name.value); post(data,send,msg,box,'The trail will show here once it has been approved.');
      };
    };
  };
  /* opts: id, title, photos (true to also list approved photos here) */
  window.BTHAdd=function(host,opts){
    var id=String(opts.id).slice(0,60), wrap=el('div','bthadd'), line=el('div','ba-row'), box=el('div'), shown=el('div','ba-tips');
    var bp=btn('\uD83D\uDCF7 Add your photo'), bs=btn('\u270D\uFE0F Add your story');
    var file=el('input'); file.type='file'; file.accept='image/*'; file.style.display='none';
    line.appendChild(bp); line.appendChild(bs); wrap.appendChild(shown); if(opts.add!==false){ wrap.appendChild(line); wrap.appendChild(file); wrap.appendChild(box); } host.appendChild(wrap);
    function form(heading,placeholder,sendText,body,fine,done,withPin){
      box.innerHTML=''; var f=el('div','ba-form'); f.appendChild(el('b','',heading));
      var area=null; if(placeholder){ area=el('textarea'); area.maxLength=1000; area.placeholder=placeholder; f.appendChild(area); }
      var spot=null; if(withPin){ spot=spotPicker('Pin the spot on the map (optional)'); f.appendChild(spot.node); }
      var name=el('input'); name.type='text'; name.maxLength=40; name.placeholder='Your name (optional)'; name.value=savedName(); f.appendChild(name);
      f.appendChild(el('div','ba-fine',fine));
      var r=el('div','ba-row'), send=btn(sendText,true), no=btn('Cancel'), msg=el('div','ba-msg'); r.appendChild(send); r.appendChild(no); f.appendChild(r); f.appendChild(msg); box.appendChild(f);
      no.onclick=function(){ box.innerHTML=''; };
      send.onclick=function(){
        var data=body(area); if(!data){ msg.textContent='Write a sentence or two first.'; return; }
        data.gem=id; data.title=opts.title; data.name=name.value; keepName(name.value);
        var p=spot&&spot.get(); if(p){ data.lat=p.lat; data.lng=p.lng; }
        post(data,send,msg,box,done);
      };
    }
    bs.onclick=function(){
      form('What should people expect at '+opts.title+'?','How was the path? What did you see? Any tips?','Send story',
        function(a){ var v=a.value.trim(); return v.length<15?null:{tip:v}; },
        'Every story is read before it shows. By sending it you say it is yours and we may show it here with your name.',
        'Your story will show here once it has been approved.',true);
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
          if(isFinite(t.lat)&&isFinite(t.lng)&&t.lat!==null) spotView(d,t.lat,t.lng);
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
