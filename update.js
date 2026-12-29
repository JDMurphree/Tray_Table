'use strict';
/* Android app only. Game updates come from the website by themselves; this only offers a new app download in the rare case the app itself changes.
   Android does not let a downloaded app replace itself silently, so it opens the download and the person taps Install. */
(()=>{const P=window.Phone;if(!P||!P.code)return;
  /* moving saved games from the built-in copy to the website copy (first run of 2.6) */
  try{if(location.protocol==='file:'&&/export/.test(location.search)&&P.keep){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}P.keep(JSON.stringify(o));return}
    if(location.protocol==='https:'&&P.old){const j=P.old();if(j){const o=JSON.parse(j);for(const k in o)localStorage.setItem(k,o[k]);P.took();location.reload();return}}}catch(e){}const SITE='https://jdmurphree.github.io/Tray_Table/';let offer=null,shown=false;
  const ask=()=>{if(!offer||shown||App.cur||document.querySelector('.sheet'))return;if(store.get('upd:later')===offer.code&&Date.now()-store.get('upd:when',0)<864e5)return;shown=true;
    App.sheet('Update available',`Tray Table ${offer.name} is ready. Tap Update to download it, then open the download and tap Install. Your games and stats stay.`,
      [['Update',()=>P.open(SITE+'TrayTable.apk'),1],['Later',()=>{store.set('upd:later',offer.code);store.set('upd:when',Date.now())}]])};
  const check=()=>{if(document.hidden||!navigator.onLine)return;fetch(SITE+'version.json?'+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(v&&+v.native>P.code()){if(!offer||offer.code!==+v.code)shown=false;offer={code:+v.native,name:v.name};ask()}}).catch(()=>{})};
  const hm=App.home;App.home=function(){hm.call(App);setTimeout(ask,400)};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});addEventListener('online',check);setTimeout(check,3000)})();
