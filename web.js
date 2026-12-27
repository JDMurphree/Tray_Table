'use strict';
/* Only in the iPhone / web build: things the Android wrapper does natively */
(()=>{let lock=null;const want=()=>App.opt.awake&&!document.hidden;
  const awake=async()=>{try{if(want()&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!want()&&lock){await lock.release();lock=null}}catch(e){lock=null}};
  const meta=n=>{let m=document.querySelector(`meta[name="${n}"]`);if(!m){m=document.createElement('meta');m.name=n;document.head.append(m)}return m};
  const old=App.theme;App.theme=function(){old.call(App);meta('theme-color').content=App.opt.day?'#e3eae8':'#0d2129';awake()};
  document.addEventListener('visibilitychange',awake);
  /* iPhones cannot vibrate from a web page, so hide that setting there */
  if(!('vibrate' in navigator)){const s=App.settings;App.settings=function(){s.call(App);document.querySelectorAll('.sheet .sw').forEach(b=>{if(/Vibrate/.test(b.textContent))b.remove()})}}
  if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
