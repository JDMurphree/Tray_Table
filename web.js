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
  const BUILD='899fb2e0cd';let newer=false;
  const swap=()=>{if(!newer||App.cur||document.querySelector('.sheet'))return;try{if(sessionStorage.getItem('tt:to')===newer)return;sessionStorage.setItem('tt:to',newer)}catch(e){}
    (navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{}):Promise.resolve()).then(()=>location.reload())};
  const check=()=>{if(location.protocol==='file:'||document.hidden||!navigator.onLine)return;fetch('version.txt?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{t=t.trim();if(/^[0-9a-f]{10}$/.test(t)&&t!==BUILD){newer=t;swap()}}).catch(()=>{})};
  const hm=App.home;App.home=function(){hm.call(App);setTimeout(swap,300)};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});addEventListener('online',check);setTimeout(check,2500);setInterval(check,10*60*1000);
})();
