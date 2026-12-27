'use strict';
/* Global leaderboard for the arcade games. Scores wait on the phone and upload whenever there is a connection.
   Fill in the two values below from Supabase: Project Settings, API. The anon (publishable) key is meant to be public. */
const LB={url:'https://rtbkoxcewpumqfozmmev.supabase.co',key:'sb_publishable_tRGR8bzNGiL69jLVQueA6A_YHlyc_32',
  GAMES:{blocks:'Block Drop',snake:'Snake',pinball:'Pinball'},
  on:()=>!!(LB.url&&LB.key),
  share:()=>store.get('lb:share'),
  name:()=>store.get('lb:name',''),
  me(){let d=store.get('lb:dev');if(!d){d=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');store.set('lb:dev',d)}return d},
  async api(path,opt={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(LB.url.replace(/\/$/,'')+'/rest/v1/'+path,{...opt,signal:c.signal,headers:{apikey:LB.key,...(LB.key.startsWith('eyJ')?{Authorization:'Bearer '+LB.key}:{}),'Content-Type':'application/json',...(opt.headers||{})}});if(!r.ok)throw new Error('HTTP '+r.status);return r}finally{clearTimeout(t)}},
  /* nicknames only: 2-16 letters, numbers, spaces, dots, dashes, underscores; nothing rude */
  check(n){n=(n||'').trim().replace(/\s+/g,' ');if(n.length<2)return[null,'Pick a name with at least 2 letters'];if(n.length>16)return[null,'Keep it to 16 characters or fewer'];if(!/^[A-Za-z0-9 ._-]+$/.test(n))return[null,'Use letters, numbers, spaces, dots or dashes only'];if(WS.BAD.test(n.toUpperCase().replace(/[^A-Z]/g,'')))return[null,'Please pick a different name'];return[n,null]},
  add(game,mode,score){if(!LB.on()||LB.share()!==true||!(score>0))return;const q=store.get('lb:q',[]);q.push({game,mode,score,at:Date.now()});store.set('lb:q',q.slice(-30));LB.flush()},
  async flush(){if(LB.busy||!LB.on()||LB.share()!==true||!LB.name())return;const q=store.get('lb:q',[]);if(!q.length)return;LB.busy=true;
    try{await LB.api('scores',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(q.map(x=>({game:x.game,mode:x.mode,score:Math.round(x.score),name:LB.name(),device:LB.me()})))});const now=store.get('lb:q',[]);store.set('lb:q',now.filter(x=>!q.some(y=>y.at===x.at&&y.game===x.game&&y.score===x.score)));store.set('lb:sent',Date.now())}catch(e){}LB.busy=false},
  /* what a game-over sheet adds */
  over(game,mode,score){const base=f=>[['Play again',f,1],['Back to games',App.home]];if(!LB.on())return{note:'',opts:base};const view=['See the leaderboard',()=>LB.show(game,mode)];
    if(LB.share()===true&&score>0){LB.add(game,mode,score);return{note:navigator.onLine?' Sent to the global leaderboard.':' It will go to the global leaderboard next time you are online.',opts:f=>[['Play again',f,1],view,['Back to games',App.home]]}}
    if(LB.share()===undefined&&score>0)return{note:'',opts:f=>[['Play again',f,1],['Post to the global leaderboard',()=>LB.join(()=>{LB.add(game,mode,score);LB.show(game,mode)})],['Back to games',App.home]]};
    return{note:'',opts:f=>[['Play again',f,1],view,['Back to games',App.home]]}},
  join(done,val,err){const inp=$('input',{class:'fld',type:'text',maxlength:16,autocomplete:'off',autocapitalize:'words',spellcheck:'false',placeholder:'Nickname',value:val??LB.name()});
    App.sheet('Join the global leaderboard',[$('p',{},'Your nickname and your Block Drop, Snake and Pinball high scores will be visible to everyone who has Tray Table. Use a nickname, not your full name.'),inp,err?$('p',{class:'err'},err):null],
      [['Post my scores',()=>{const[n,e]=LB.check(inp.value);if(!n)return LB.join(done,inp.value,e);store.set('lb:name',n);store.set('lb:share',true);LB.flush();done&&done()},1],['No thanks',()=>{store.set('lb:share',false);App.toast('Your scores stay on this phone. You can change this in Settings.')}]]);setTimeout(()=>inp.focus(),250)},
  when(t){const d=new Date(t),m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':d.toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})},
  async fetch(game,mode){const me=LB.me(),f=`game=eq.${game}&mode=eq.${mode}`;const top=await(await LB.api(`leaders?select=name,score,device,created_at&${f}&order=score.desc,created_at.asc&limit=25`)).json();
    let mine=top.find(r=>r.device===me),rank=mine?top.indexOf(mine)+1:0;if(!mine){const m=await(await LB.api(`leaders?select=name,score&${f}&device=eq.${me}`)).json();if(m.length){mine=m[0];try{const r=await LB.api(`leaders?select=device&${f}&score=gt.${mine.score}`,{headers:{Prefer:'count=exact',Range:'0-0'}}),cr=r.headers.get('content-range');const n=cr&&+cr.split('/')[1];rank=isFinite(n)?n+1:0}catch(e){}}}
    const res={top,mine:mine||null,rank,at:Date.now()};store.set(`lb:c:${game}:${mode}`,res);return res},
  show(game,mode){if(!LB.on())return;const body=$('div',{class:'lbx'}),modes=game==='snake'?[['walls','With walls'],['wrap','No walls']]:null;mode=mode||(modes?modes[0][0]:'');
    const paint=(d,status)=>{const me=LB.me(),pend=store.get('lb:q',[]).filter(x=>x.game===game&&x.mode===mode).length;
      body.replaceChildren(modes?$('div',{class:'seg'},modes.map(([k,t])=>$('button',{class:'btn'+(k===mode?' on':''),onclick:()=>{mode=k;load()}},t))):'',$('p',{class:'lbs'},status),
        d&&d.top.length?$('ol',{class:'lbl'},d.top.map((r,i)=>$('li',{class:r.device===me?'me':''},$('b',{class:'num'},'#'+(i+1)),$('span',{},r.name+(r.device===me?' (you)':'')),$('em',{class:'num'},money(r.score))))):$('p',{class:'lbs'},d?'No scores yet. Yours could be the first.':''),
        d&&d.mine&&d.rank>25?$('p',{class:'lbme'},`Your best: ${money(d.mine.score)}, #${d.rank} in the world`):'',pend?$('p',{class:'lbs'},`${pend} score${pend>1?'s':''} waiting to upload when you are online.`):'',
        LB.share()!==true?btn('Join with a nickname',()=>{App.closeAll();LB.join(()=>LB.show(game,mode))},'go'):'')};
    const load=async()=>{const c=store.get(`lb:c:${game}:${mode}`);paint(c,c?'Checking for new scores…':'Loading…');LB.flush();try{const d=await LB.fetch(game,mode);paint(d,'Updated just now')}catch(e){paint(c,c?`Offline. Showing scores from ${LB.when(c.at)}.`:'You are offline. Connect to see the leaderboard. Your scores are saved and will upload later.')}};
    App.sheet(LB.GAMES[game]+' leaderboard',body,[['Close',null,1]]);load()}
};
addEventListener('online',()=>LB.flush());document.addEventListener('visibilitychange',()=>{if(!document.hidden)LB.flush()});setTimeout(()=>LB.flush(),2500);
/* settings: leaderboard name and sharing */
(()=>{const s=App.settings;App.settings=function(){s.call(App);if(!LB.on())return;const sh=document.querySelector('.sheet');if(!sh)return;const box=sh.querySelector('.opts');
  const t=App.toggle('Post my arcade scores to the global leaderboard',LB.share()===true,v=>{if(v&&!LB.name()){App.closeAll();return LB.join(()=>App.settings())}store.set('lb:share',v);if(v)LB.flush()});
  const nm=$('button',{class:'sw',onclick:()=>{App.closeAll();LB.join(()=>App.settings())}},'Leaderboard name',$('b',{},LB.name()||'Not set'));sh.insertBefore(t,box);sh.insertBefore(nm,box)}})();
