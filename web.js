'use strict';
/* Only in the iPhone / web build: things the Android wrapper does natively */
(()=>{let lock=null;const want=()=>App.opt.awake&&!document.hidden;
  const awake=async()=>{try{if(want()&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!want()&&lock){await lock.release();lock=null}}catch(e){lock=null}};
  const meta=n=>{let m=document.querySelector(`meta[name="${n}"]`);if(!m){m=document.createElement('meta');m.name=n;document.head.append(m)}return m};
  const old=App.theme;App.theme=function(){old.call(App);meta('theme-color').content=App.opt.day?'#e3eae8':'#0d2129';awake()};
  document.addEventListener('visibilitychange',awake);
  /* iPhones cannot vibrate from a web page, so hide that setting there */
  if(!('vibrate' in navigator)){const s=App.settings;App.settings=function(){s.call(App);document.querySelectorAll('.sheet .sw').forEach(b=>{if(/Vibrate/.test(b.textContent))b.remove()})}}
  if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
  /* Look for a newer version whenever the app is opened or brought back. Switch to it on the home screen, never in the middle of a game. */
  const BUILD='65bc3670fb';let newer=false;
  const swap=()=>{if(!newer||App.cur||document.querySelector('.sheet'))return;try{if(sessionStorage.getItem('tt:to')===newer)return;sessionStorage.setItem('tt:to',newer)}catch(e){}
    (navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{}):Promise.resolve()).then(()=>location.reload())};
  const check=()=>{if(location.protocol==='file:'||document.hidden||!navigator.onLine)return;fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{t=t.trim();if(/^[0-9a-f]{10}$/.test(t)&&t!==BUILD){newer=t;swap()}}).catch(()=>{})};
  const hm=App.home;App.home=function(){hm.call(App);setTimeout(swap,300)};
  /* Settings: Check for updates */
  const now=async btn=>{const say=t=>{btn.disabled=false;btn.querySelector('b').textContent=t};btn.disabled=true;btn.querySelector('b').textContent='Checking…';
    if(!navigator.onLine)return say('No internet');
    try{const r=await fetch('version.txt?'+Date.now(),{cache:'no-store'});const t=(await r.text()).trim();if(!r.ok||!/^[0-9a-f]{10}$/.test(t))return say('Try again');
      if(t===BUILD)return say('Up to date ('+TT_VERSION+')');
      btn.querySelector('b').textContent='Updating…';if(App.cur&&App.cur.save)App.cur.save();
      try{const g=await navigator.serviceWorker.getRegistration();if(g)await g.update()}catch(e){}
      try{sessionStorage.setItem('tt:to',t)}catch(e){}location.reload()}catch(e){say('Try again')}};
  const st=App.settings;App.settings=function(){st.call(App);const v=([...document.querySelectorAll('.sheet')].pop()||document).querySelector('.ver');if(!v||location.protocol==='file:')return;
    const b=$('button',{class:'upd',onclick:()=>now(b)},$('span',{},'Check for updates'),$('b',{},''));const o=v.parentNode.querySelector('.opts');(o||v).before(b)};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});addEventListener('online',check);setTimeout(check,2500);setInterval(check,10*60*1000);
})();
