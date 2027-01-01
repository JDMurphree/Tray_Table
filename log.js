'use strict';
/* Problem log: a short diary of what the app did, kept only on this phone (last 600 lines).
   Settings > Copy problem report copies it so it can be pasted to whoever is fixing the app. Nothing is sent by itself. */
const LOG={K:'tt:log',MAX:600,buf:null,t0:Date.now(),
  load(){if(!LOG.buf){try{LOG.buf=JSON.parse(localStorage.getItem(LOG.K))||[]}catch(e){LOG.buf=[]}}return LOG.buf},
  add(...a){const b=LOG.load(),t=new Date(),s=a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');
    b.push(String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')+' '+t.toTimeString().slice(0,8)+'.'+String(t.getMilliseconds()).padStart(3,'0').slice(0,1)+' '+s.slice(0,400));if(b.length>LOG.MAX)b.splice(0,b.length-LOG.MAX);
    clearTimeout(LOG.w);LOG.w=setTimeout(LOG.save,400)},
  save(){try{localStorage.setItem(LOG.K,JSON.stringify(LOG.buf||[]))}catch(e){}},
  report(){const R=typeof NET!=='undefined'&&NET.room,v=typeof TT_VERSION!=='undefined'?TT_VERSION:'?',live=location.protocol==='https:'?'live':'built-in';
    return['Tray Table problem report',`Version ${v} (${live}${window.Phone?', Android app':''})`,`Phone: ${navigator.userAgent.replace(/\s*\([^)]*\)\s*/g,' ').slice(0,120)}`,`Screen ${innerWidth}x${innerHeight}, online: ${navigator.onLine}`,
      `Device ${typeof LB!=='undefined'?LB.me().slice(0,6):'?'}, name ${typeof LB!=='undefined'&&LB.name()||'not set'}`,
      R?`Online game: ${R.game} ${R.code}, seat ${R.seat}, ver ${R.ver}, live ${R.live}, players ${(R.names||[]).join('/')}, gone ${(R.gone||[]).join('/')}, sending ${!!R.pending}`:'Online game: none',
      `Report made ${new Date().toString().slice(0,24)}`,'----',...LOG.load()].join('\n')},
  copy(){const t=LOG.report(),done=()=>App.toast('Problem report copied. Paste it into a message');
    const fall=()=>{const ta=$('textarea',{class:'fld logta',readonly:true},t);App.sheet('Problem report',[$('p',{},'Press and hold in the box, tap Select all, then Copy.'),ta],[['Done',null,1]]);setTimeout(()=>{ta.focus();ta.select();try{if(document.execCommand('copy'))done()}catch(e){}},300)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,fall);else fall()},
  share(){const t=LOG.report();navigator.share({title:'Tray Table problem report',text:t}).catch(()=>{})}
};
LOG.add('start',location.protocol==='file:'?'built-in':'live',navigator.onLine?'online':'offline');
addEventListener('error',e=>LOG.add('ERROR',e.message,(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno));
addEventListener('unhandledrejection',e=>LOG.add('ERROR promise',String(e.reason&&e.reason.message||e.reason)));
addEventListener('online',()=>LOG.add('network online'));addEventListener('offline',()=>LOG.add('network offline'));
document.addEventListener('visibilitychange',()=>{LOG.add(document.hidden?'app hidden':'app shown');if(document.hidden)LOG.save()});
/* Settings: problem report rows */
addEventListener('DOMContentLoaded',()=>{const st=App.settings;App.settings=function(){st.call(App);const sh=[...document.querySelectorAll('.sheet')].pop();if(!sh||sh.querySelector('.logrow'))return;
  const row=(t,f)=>$('button',{class:'upd logrow',onclick:f},$('span',{},t),$('b',{},''));const o=sh.querySelector('.opts'),v=sh.querySelector('.ver');
  const rows=[row('Copy problem report',()=>LOG.copy()),...(navigator.share?[row('Share problem report',()=>LOG.share())]:[])];const at=o||v;if(at)at.before(...rows);else sh.append(...rows)};
  const op=App.open;App.open=function(id){LOG.add('open',id);return op.call(App,id)}});
