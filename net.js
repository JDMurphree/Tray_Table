'use strict';
/* Online play for the board and party games. One shared copy of the game lives in Supabase (table rooms).
   Every time a game saves itself, a changed copy is sent up. Other phones check every second or two and redraw.
   While in an online game, the phone's own saved game for that title is set aside and put back when you leave. */
const NET={
  GAMES:{four:2,ttt:2,craps:[2,3,4],checkers:2,chess:2,backgammon:2,dots:2,sea:2,dice:[2,3,4],rummy:[2,3,4],train:[2,3,4]},
  room:(r=>{if(r){delete r.sheet;delete r.paintLobby}return r})(store.get('net:room',null)),
  on:()=>LB.on(),
  keep(){const R=NET.room;if(!R)return;const{sheet,paintLobby,...k}=R;store.set('net:room',k)},
  shut(){const R=NET.room;try{if(R&&R.sheet&&typeof R.sheet.close==='function')R.sheet.close()}catch(e){}if(R)R.sheet=null},
  is:id=>!!(NET.room&&NET.room.live&&NET.room.game===id),
  seat:()=>NET.room?NET.room.seat:0,
  async call(fn,args){const t0=Date.now();try{const r=await NET.call0(fn,args);LOG.add('net',fn,args.p_ver!==undefined?'v'+args.p_ver:'',args.p_since!==undefined?'since'+args.p_since:'','ok',(Date.now()-t0)+'ms',r&&typeof r==='object'?('ver '+r.ver+(r.conflict?' CONFLICT':'')+(r.state?' +state':'')+(r.gone&&r.gone.length?' gone '+r.gone:'')):String(r).slice(0,20));return r}
    catch(e){LOG.add('net',fn,'FAILED',(Date.now()-t0)+'ms',e.message);throw e}},
  async call0(fn,args){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
    try{const r=await fetch(LB.url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',signal:c.signal,body:JSON.stringify(args),headers:{apikey:LB.key,...(LB.key.startsWith('eyJ')?{Authorization:'Bearer '+LB.key}:{}),'Content-Type':'application/json'}});
      const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
      if(!r.ok){const e=new Error(j&&j.message||'Could not reach the server');e.server=true;throw e}return j}
    catch(e){if(!e.server)e.message='Could not connect. Check your internet and try again.';throw e}finally{clearTimeout(t)}},

  /* ---- names ---- */
  askName(done,val,err){const inp=$('input',{class:'fld',type:'text',maxlength:16,autocomplete:'off',autocapitalize:'words',spellcheck:'false',placeholder:'Your name',value:val??LB.name()});
    App.sheet('Your name',[$('p',{},'This is what the other players will see.'),inp,err?$('p',{class:'err'},err):null],[['Next',()=>{const[n,e]=LB.check(inp.value);if(!n)return NET.askName(done,inp.value,e);store.set('lb:name',n);done(n)},1],['Cancel',null]]);setTimeout(()=>inp.focus(),250)},
  named(fn){LB.name()?fn(LB.name()):NET.askName(fn)},

  /* ---- starting and joining ---- */
  start(id,n){if(!NET.on())return;if(NET.room)return NET.busyNote();const need=NET.GAMES[id];
    if(Array.isArray(need)&&!n)return App.sheet('How many players?','Including you.',need.map(k=>[k+' players',()=>NET.start(id,k)]));
    n=n||need;NET.named(async name=>{const w=App.sheet('Starting…','Setting up your game.',[],true);
      try{const code=await NET.call('room_new',{p_game:id,p_seats:n,p_name:name,p_device:LB.me()});w.close();NET.room={code,game:id,seat:0,seats:n,names:[name],gone:[],ver:0,live:false,host:true,last:null,pending:null};NET.keep();NET.lobby()}
      catch(e){w.close();App.sheet('Could not start',e.message,[['OK',null,1]])}})},
  join(val,err){if(!NET.on())return;if(NET.room)return NET.busyNote();
    const inp=$('input',{class:'fld code',type:'text',maxlength:4,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'ABCD',value:val||''});
    App.sheet('Join a friend\'s game',[$('p',{},'Type the 4-letter code your friend sent you.'),inp,err?$('p',{class:'err'},err):null],[['Join',()=>{const c=inp.value.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(c))return NET.join(c,'The code is 4 letters');
      NET.named(async name=>{const w=App.sheet('Joining…','Finding the game.',[],true);try{const r=await NET.call('room_join',{p_code:c,p_name:name,p_device:LB.me()});w.close();
        NET.room={code:r.code,game:r.game,seat:r.seat,seats:r.seats,names:r.names,gone:r.gone,ver:r.ver,live:false,host:r.seat===0,last:null,pending:null};NET.keep();NET.apply(r)||NET.lobby()}
        catch(e){w.close();NET.join(c,e.message)}})},1],['Cancel',null]]);setTimeout(()=>inp.focus(),250)},
  busyNote(){const r=NET.room;App.sheet('You are already in an online game',`Finish or leave your ${App.games[r.game].name} game (code ${r.code}) first.`,[[r.live?'Go to that game':'Show the code',()=>r.live?App.open(r.game):NET.lobby(),1],['Leave it',()=>NET.leave(true)],['Cancel',null]])},

  /* waiting room: show the code until everyone is in */
  lobby(){const r=NET.room;if(!r||r.live)return;App.closeAll();const g=App.games[r.game],body=$('div',{class:'lobby'});
    const paint=()=>{const left=r.seats-r.names.length;body.replaceChildren($('p',{},'Send this code to your friend'+(r.seats>2?'s':'')+'. They open Tray Table, tap Join a friend\'s game on the home screen, and type it in.'),$('div',{class:'bigcode num'},r.code),
      $('ol',{class:'lbl'},range(r.seats).map(i=>$('li',{class:i===r.seat?'me':''},$('b',{class:'num'},i+1),$('span',{},r.names[i]?r.names[i]+(i===r.seat?' (you)':''):'Waiting…')))),
      $('p',{class:'lbs'},left?`Waiting for ${left} more player${left>1?'s':''}. The game starts by itself when everyone is in.`:'Everyone is here. Starting…'))};
    paint();r.paintLobby=paint;
    const share=navigator.share?[['Share the code',()=>{navigator.share({text:`Play ${g.name} with me in Tray Table. Tap Join a friend's game and type the code ${r.code}`}).catch(()=>{});setTimeout(()=>NET.lobby(),300)}]]:[];
    r.sheet=App.sheet(g.name+' online',body,[...share,['Cancel this game',()=>NET.leave(true)]],true);NET.poll()},

  /* first state, built by the player who started the game */
  fresh(id,names){const n=names.length,net={names};
    if(App.games[id].begin&&App.games[id].G)return{mode:'friend',lvl:0,tally:[0,0],starter:1,s:App.games[id].begin(1),hist:[],net};
    if(id==='craps')return{...CR.init(names),net};
    if(id==='sea')return{mode:'friend',lvl:0,step:'place',who:0,ready:true,f:[Sea.place(),Sea.place()],shots:[[],[]],msg:'',last:-1,net};
    if(id==='dice')return{n,p:0,cards:range(n).map(()=>Array(13).fill(null)),bonus:Array(n).fill(0),d:[1,2,3,4,5],h:Array(5).fill(false),left:3,net};
    if(id==='rummy'){const s=TR.init({mode:'friend',n,hard:false,tot:Array(n).fill(0),wins:Array(n).fill(0),first:0,net});s.ready=true;return s}
    if(id==='train'){const s=DT.init({mode:'friend',n,hard:false,rounds:store.get('o:train',{}).rounds||3,net});s.ready=true;return s}},

  /* ---- keeping in step ---- */
  /* r: what the server sent back. Returns true when it opened or redrew the game. */
  apply(r){const R=NET.room;if(!R||!r)return false;R.names=r.names||R.names;R.gone=r.gone||[];if(typeof r.seat==='number')R.seat=r.seat;
    {const left=R.names.filter((n,i)=>i!==R.seat&&R.gone.includes(n));if(left.length){const g=App.games[R.game],away=!!App.cur;NET.drop();if(away)App.home();App.sheet('Online game over',`${left.join(' and ')} left the ${g.name} game, so it has ended. You can start or join a new one now.`,[['OK',null,1]]);return true}}
    if(r.state===undefined||r.state===null){R.ver=r.ver;NET.keep();if(!R.live&&R.paintLobby)R.paintLobby();NET.bar();return false}
    const j=JSON.stringify(r.state);R.ver=r.ver;if(j===R.last&&R.live){NET.keep();NET.bar();return false}R.last=j;
    if(!R.live){R.live=true;if(store.get('net:stash:'+R.game)===undefined)store.set('net:stash:'+R.game,store.get('g:'+R.game,null));store.set('g:'+R.game,r.state);NET.keep();NET.shut();App.open(R.game);return true}
    store.set('g:'+R.game,r.state);NET.keep();const g=App.games[R.game];LOG.add('redraw from server ver',r.ver,r.state&&r.state.rid!==undefined?'roll#'+r.state.rid:'',App.cur===g?'on screen':'not on screen');
    if(App.cur===g){App.stop();NET.quiet=true;try{g.mount(g.ui.play)}finally{NET.quiet=false}NET.bar();buzz(15)}
    else if(App.cur!==null||document.querySelector('.home'))App.toast(`${NET.who()} moved in ${g.name}`);return true},
  who(){const R=NET.room;return R.names.filter((n,i)=>i!==R.seat).join(' and ')||'Your friend'},
  /* a game just saved itself */
  saved(g){if(!NET.is(g.id)||NET.quiet)return;LOG.add('save',g.id,'seq',JSON.stringify((g.s&&g.s.seq)||''));const st=g.g||g.s;if(!st)return;if(!st.net)st.net={names:NET.room.names};const j=JSON.stringify(st);if(j===NET.room.last)return;NET.room.pending=j;NET.keep();NET.flush()},
  async flush(){const R=NET.room;if(!R||!R.pending||NET.sending)return;NET.sending=true;const j=R.pending;
    try{const r=await NET.call('room_put',{p_code:R.code,p_device:LB.me(),p_ver:R.ver,p_state:JSON.parse(j)});if(NET.room!==R)return;
      const g=App.games[R.game];
      if(r.conflict&&g.netMerge&&r.state&&App.cur===g&&NET.is(g.id)){LOG.add('merge after conflict, server ver',r.ver);R.ver=r.ver;R.last=JSON.stringify(r.state);const m=g.netMerge(r.state);g.s=m;store.set('g:'+R.game,m);R.pending=JSON.stringify(m);if(R.pending===R.last)R.pending=null;NET.keep();NET.quiet=true;try{g.show()}finally{NET.quiet=false}setTimeout(()=>NET.flush(),0)}
      else if(r.conflict){R.pending=null;R.last=null;NET.apply(r);App.toast('Someone else moved first. Here is the latest.')}
      else{R.ver=r.ver;R.last=j;if(R.pending===j)R.pending=null;if(g.netAcked)g.netAcked(JSON.parse(j));NET.keep();NET.down=0;NET.bar()}}
    catch(e){if(e.server&&/no longer available/.test(e.message))return NET.gone();NET.down=(NET.down||0)+1;NET.bar()}
    finally{NET.sending=false}},
  async poll(){const R=NET.room;if(!R||NET.polling||document.hidden)return;if(R.pending)return NET.flush();NET.polling=true;
    try{const r=await NET.call('room_get',{p_code:R.code,p_device:LB.me(),p_since:R.live?R.ver:-1});if(NET.room!==R||R.pending)return;NET.down=0;NET.apply(r);if(NET.room!==R)return;
      if(!R.live&&R.host&&r.names.length>=R.seats&&r.state===null){R.pending=JSON.stringify(NET.fresh(R.game,r.names));NET.keep();await NET.flush();if(NET.room===R&&!R.pending){const s=JSON.parse(R.last);R.last=null;NET.apply({...r,ver:R.ver,state:s})}}}
    catch(e){if(e.server&&/no longer available/.test(e.message))NET.gone();else{NET.down=(NET.down||0)+1;NET.bar()}}
    finally{NET.polling=false}},
  gone(){const R=NET.room;if(!R)return;LOG.add('game gone from server');const away=!!App.cur;NET.drop();if(away)App.home();App.sheet('Online game ended','That game is no longer on the server. Games are cleared after 3 days without a move.',[['OK',null,1]])},

  /* ---- leaving ---- */
  leave(sure){const R=NET.room;if(!R)return;LOG.add('leave',sure?'confirmed':'asked');if(!sure)return App.sheet('Leave this online game?','The other players will see that you left. You cannot come back to it.',[['Leave',()=>NET.leave(true),1],['Stay',null]]);
    NET.call('room_leave',{p_code:R.code,p_device:LB.me()}).catch(()=>{});NET.drop();App.home();App.toast('You left the online game')},
  drop(){const R=NET.room;if(!R)return;if(R.live&&App.cur&&App.cur.id===R.game){App.stop();App.cur=null}if(R.live){const k='net:stash:'+R.game,s=store.get(k);if(s)store.set('g:'+R.game,s);else store.del('g:'+R.game);store.del(k)}NET.shut();NET.room=null;store.del('net:room');document.querySelectorAll('.netbar').forEach(e=>e.remove())},

  /* strip under the title bar during an online game */
  bar(){const R=NET.room,el=document.querySelector('.game .netbar');if(!R||!R.live||!App.cur||App.cur.id!==R.game){if(el)el.remove();return}
    const others=R.names.filter((n,i)=>i!==R.seat),gone=R.gone.filter(n=>others.includes(n));
    const t=NET.down>1?'Connection lost. Trying again…':R.pending?'Sending your move…':gone.length?`${gone.join(' and ')} left the game`:`Online with ${others.join(', ')}`;
    const b=$('div',{class:'netbar'+(NET.down>1||gone.length?' warn':'')},$('span',{},t),$('small',{class:'num'},R.code));const host=document.querySelector('.game .bar');if(!host)return;if(el)el.replaceWith(b);else host.after(b)}
};

/* hook the games: send saves up, keep the online game's menu honest, show the strip */
(()=>{for(const id in NET.GAMES){const g=App.games[id];if(!g)continue;const sv=g.save,ch=g.choose,mn=g.menu;
  g.save=function(){if(NET.is(this.id)&&NET.quiet)return;sv.call(this);NET.saved(this)};
  g.choose=function(lock){if(NET.is(this.id))return NET.leave();return ch.call(this,lock)};
  g.menu=function(){const m=mn.call(this);return NET.is(this.id)?[['Leave online game',()=>NET.leave()],...m.filter(([t])=>!/^New game|^Reset/.test(t))]:m}}
  const sd=App.saved;App.saved=id=>NET.is(id)?store.get('g:'+id,null):sd(id);
  const op=App.open;App.open=function(id){op.call(App,id);NET.bar()};
  const hm=App.home;App.home=function(){hm.call(App);if(!NET.on())return;const h=document.querySelector('.home');if(!h)return;const R=NET.room;
    const b=R?$('button',{class:'netjoin on',onclick:()=>R.live?App.open(R.game):NET.lobby()},$('b',{},R.live?`Online ${App.games[R.game].name}`:'Waiting for players'),$('span',{},R.live?`With ${NET.who()}, code ${R.code}`:`Code ${R.code}. Tap to see it`))
      :$('button',{class:'netjoin',onclick:()=>NET.join()},$('b',{},'Join a friend\'s game'),$('span',{},'Got a 4-letter code? Tap here'));
    const hs=[...h.querySelectorAll('h2')].find(x=>/For up to 4/.test(x.textContent));if(hs)hs.before(b)};
  setInterval(()=>{const R=NET.room;if(!R)return;if(!R.live||(App.cur&&App.cur.id===R.game)||document.querySelector('.home'))NET.poll()},1500);
  addEventListener('online',()=>{NET.down=0;NET.poll()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)NET.poll()});
  if(NET.room&&!NET.room.live)setTimeout(()=>NET.on()&&NET.room&&NET.lobby(),600)})();
